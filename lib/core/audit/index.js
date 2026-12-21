// @ts-check
"use strict";

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { scanner } = require("../documents");

/**
 * Auditoria Git — compara o que mudou com o escopo da etapa.
 *
 * K-19/E31 — `kamelon audit`.
 *
 * ---
 *
 * ## Snapshot
 *
 * A fotografia (snapshot) é um arquivo temporário `doc/.kamelon-snapshot.json`
 * dentro do docs/ do projeto. Contém:
 *
 * ```json
 * {
 *   "stage": "Etapa 3: Login",
 *   "stageHint": "3",
 *   "gitHead": "abc123",
 *   "ts": "2026-12-21T10:00:00.000Z",
 *   "files": {
 *     "src/login.js": "sha256-abc...",
 *     "style.css": "sha256-def..."
 *   }
 * }
 * ```
 *
 * ## Sem Git
 *
 * Se o projeto não usa Git, `audit` retorna PARTIAL com
 * `version_control: "NOT_AVAILABLE"` em vez de falhar.
 *
 * ## Códigos de saída
 *
 * - 0: dentro do escopo (ou PARTIAL por falta de dados)
 * - 1: arquivo(s) fora do escopo detectado(s) (ou erro fatal)
 */

// --------------------------------------------------------------- Helpers

/**
 * Roda um comando Git e devolve stdout ou null em caso de erro.
 * @param {string[]} args
 * @param {string} cwd
 * @returns {string|null}
 */
function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 10000 });
  if (r.error || r.status !== 0) return null;
  return r.stdout;
}

/**
 * Hash SHA256 rápido de um arquivo (primeiros 12 chars para
 * fotografia, suficiente para detecção de mudança).
 * @param {string} filePath
 * @returns {string|null}
 */
function fileHash(filePath) {
  try {
    const content = fs.readFileSync(filePath);
    const { createHash } = require("node:crypto");
    return createHash("sha256").update(content).digest("hex").slice(0, 12);
  } catch {
    return null;
  }
}

// --------------------------------------------------------------- Detecção Git

/**
 * @returns {{ ok: boolean, root: string|null, head: string|null }}
 */
function detectGit(cwd) {
  const root = git(["rev-parse", "--show-toplevel"], cwd);
  if (!root) return { ok: false, root: null, head: null };
  const head = git(["rev-parse", "HEAD"], cwd);
  return { ok: true, root: root.trim(), head: head ? head.trim() : null };
}

// --------------------------------------------------------------- Snapshot

/**
 * @typedef {{ [file: string]: string }} FileSnapshot
 * @typedef {{ stage: string, stageHint: string, gitHead: string|null, ts: string, files: FileSnapshot }} Snapshot
 */

/**
 * Caminho do arquivo de snapshot (dentro de docs/).
 * @param {string} docsDir
 * @returns {string}
 */
function snapshotPath(docsDir) {
  return path.join(docsDir, ".kamelon-snapshot.json");
}

/**
 * Tira uma fotografia do estado atual dos arquivos rastreados.
 * @param {string} wsRoot
 * @param {string} stageName
 * @param {string} [stageHint]
 * @returns {Snapshot}
 */
function takeSnapshot(wsRoot, stageName, stageHint) {
  const gitInfo = detectGit(wsRoot);
  const files = {};

  if (gitInfo.ok) {
    // Lista todos os arquivos rastreados (git ls-files) + os não-rastreados
    const tracked = git(["ls-files"], gitInfo.root);
    if (tracked) {
      for (const f of tracked.trim().split("\n").filter(Boolean)) {
        const full = path.join(gitInfo.root, f);
        files[f] = fileHash(full) ?? "deleted";
      }
    }
    // Untracked que não estão no .gitignore
    const untracked = git(["ls-files", "--others", "--exclude-standard"], gitInfo.root);
    if (untracked) {
      for (const f of untracked.trim().split("\n").filter(Boolean)) {
        const full = path.join(gitInfo.root, f);
        files[f] = fileHash(full) ?? "unreadable";
      }
    }
  } else {
    // Sem Git: varre recursivamente o workspace (sem node_modules, .git, Kamelon/)
    const walk = (dir) => {
      let entries;
      try { entries = fs.readdirSync(dir); } catch { return; }
      for (const e of entries) {
        if (e === ".git" || e === "node_modules" || e === "Kamelon") continue;
        const full = path.join(dir, e);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) { walk(full); continue; }
        const rel = path.relative(wsRoot, full);
        files[rel] = fileHash(full) ?? "unreadable";
      }
    };
    walk(wsRoot);
  }

  return {
    stage: stageName,
    stageHint: stageHint ?? "",
    gitHead: gitInfo.head,
    ts: new Date().toISOString(),
    files,
  };
}

/**
 * Carrega um snapshot do disco.
 * @param {string} docsDir
 * @returns {Snapshot|null}
 */
function loadSnapshot(docsDir) {
  const sp = snapshotPath(docsDir);
  try {
    return JSON.parse(fs.readFileSync(sp, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Salva um snapshot em disco.
 * @param {string} docsDir
 * @param {Snapshot} snap
 */
function saveSnapshot(docsDir, snap) {
  fs.writeFileSync(snapshotPath(docsDir), JSON.stringify(snap, null, 2) + "\n");
}

/**
 * Remove o snapshot do disco.
 * @param {string} docsDir
 */
function removeSnapshot(docsDir) {
  const sp = snapshotPath(docsDir);
  try { fs.unlinkSync(sp); } catch { /* ok */ }
}

// --------------------------------------------------------------- Diff

/**
 * @typedef {{ status: "ok"|"PARTIAL"|"FAIL", scope_validation: "MATCH"|"NOT_AVAILABLE"|"OUT_OF_SCOPE", reason?: string, before: number, after: number, changes: Changeset }} AuditResult
 *
 * @typedef {{ created: string[], modified: string[], deleted: string[], unchanged: string[], outOfScope: Array<{file: string, action: string}> }} Changeset
 */

/**
 * Compara o estado atual com a fotografia.
 * @param {string} wsRoot
 * @param {Snapshot} snap
 * @param {string[]} [allowedFiles] — lista de `Arquivos permitidos` da etapa
 * @returns {AuditResult}
 */
function diffSnapshot(wsRoot, snap, allowedFiles) {
  const now = takeSnapshot(wsRoot, snap.stage, snap.stageHint);
  const before = Object.keys(snap.files).length;
  const after = Object.keys(now.files).length;

  /** @type {Set<string>} */
  const allowSet = allowedFiles ? new Set(allowedFiles.map((f) => f.replace(/^\.\//, ""))) : null;

  /** @type {Changeset} */
  const changes = { created: [], modified: [], deleted: [], unchanged: [], outOfScope: [] };
  const allKeys = new Set([...Object.keys(snap.files), ...Object.keys(now.files)]);

  for (const f of allKeys) {
    // Ignorar o próprio arquivo de snapshot na comparação
    if (f.endsWith(".kamelon-snapshot.json")) continue;
    const oldHash = snap.files[f] ?? null;
    const newHash = now.files[f] ?? null;

    if (oldHash === null) {
      // Criado
      changes.created.push(f);
      if (allowSet && !allowSet.has(f)) changes.outOfScope.push({ file: f, action: "created" });
    } else if (newHash === null) {
      // Deletado
      changes.deleted.push(f);
      if (allowSet && !allowSet.has(f)) changes.outOfScope.push({ file: f, action: "deleted" });
    } else if (oldHash !== newHash) {
      // Modificado
      changes.modified.push(f);
      if (allowSet && !allowSet.has(f)) changes.outOfScope.push({ file: f, action: "modified" });
    } else {
      changes.unchanged.push(f);
    }
  }

  const hasOutOfScope = changes.outOfScope.length > 0;

  if (!allowSet) {
    return {
      status: "PARTIAL",
      scope_validation: "NOT_AVAILABLE",
      reason: "A etapa não declara 'Arquivos permitidos'.",
      before,
      after,
      changes,
    };
  }

  if (hasOutOfScope) {
    return {
      status: "FAIL",
      scope_validation: "OUT_OF_SCOPE",
      reason: `${changes.outOfScope.length} arquivo(s) fora do escopo.`,
      before,
      after,
      changes,
    };
  }

  return {
    status: "ok",
    scope_validation: "MATCH",
    before,
    after,
    changes,
  };
}

// --------------------------------------------------------------- High-level API

/**
 * Executa auditoria completa a partir de um docsDir.
 * 1. Carrega snapshot se existir, senão tira um novo.
 * 2. Lê a etapa ativa via scanner para obter `Arquivos permitidos`.
 * 3. Compara e retorna resultado.
 *
 * @param {string} wsRoot
 * @param {string} docsDir
 * @param {{ begin?: boolean, end?: boolean, stage?: string, allow?: string[] }} [opts]
 * @returns {AuditResult & { snap?: Snapshot }}
 */
function audit(wsRoot, docsDir, opts) {
  const o = opts ?? {};
  const planInfo = (() => {
    try {
      const p = path.join(docsDir, "PLAN.md");
      if (!fs.existsSync(p)) return null;
      const content = fs.readFileSync(p, "utf8");
      if (o.stage) {
        // Etapa específica por nome
        const stages = scanner.scanStages(content);
        return stages.find((s) => s.title.includes(o.stage)) ?? null;
      }
      // Etapa ativa via SESSION
      const sesFile = path.join(docsDir, "SESSION.md");
      if (!fs.existsSync(sesFile)) return null;
      const sesContent = fs.readFileSync(sesFile, "utf8");
      const meta = scanner.scanSession(sesContent);
      if (!meta.activeStep || meta.activeStep === "—") return null;
      const stages = scanner.scanStages(content);
      // Tenta matching: por número (ex.: "3") ou por substring no título
      return stages.find((s) => s.title.startsWith(`Etapa ${meta.activeStep}:`)) ??
             stages.find((s) => s.title.includes(meta.activeStep)) ?? null;
    } catch { return null; }
  })();

  const stageTitle = planInfo?.title ?? o.stage ?? "(desconhecida)";
  const stageHint = planInfo?.title ?? o.stage ?? "";
  /** @type {string[]|undefined} */
  const allowedFiles = o.allow ??
    (planInfo ? scanner.scanFilesPermitted(planInfo.body) : undefined);

  if (o.begin) {
    const snap = takeSnapshot(wsRoot, stageTitle, stageHint);
    saveSnapshot(docsDir, snap);
    const count = Object.keys(snap.files).length;
    return {
      status: "ok",
      scope_validation: "NOT_AVAILABLE",
      reason: `Snapshot salvo com ${count} arquivo(s).`,
      before: count,
      after: count,
      changes: { created: [], modified: [], deleted: [], unchanged: [], outOfScope: [] },
      snap,
    };
  }

  // Fim da etapa
  if (o.end || (!o.begin && !o.end)) {
    const snap = loadSnapshot(docsDir);
    if (!snap) {
      return {
        status: "PARTIAL",
        scope_validation: "NOT_AVAILABLE",
        reason: "Nenhum snapshot encontrado. Execute 'kamelon audit --begin' no início da etapa.",
        before: 0,
        after: 0,
        changes: { created: [], modified: [], deleted: [], unchanged: [], outOfScope: [] },
      };
    }
    const result = diffSnapshot(wsRoot, snap, allowedFiles);
    // Remove snapshot após auditoria completa
    removeSnapshot(docsDir);
    return { ...result, snap };
  }

  // Só consulta (--check): carrega snapshot se existir, senão tira um check point
  const snap = loadSnapshot(docsDir);
  if (!snap) {
    const fresh = takeSnapshot(wsRoot, stageTitle, stageHint);
    return {
      status: "ok",
      scope_validation: "NOT_AVAILABLE",
      reason: "Snapshot não encontrado. Ponto de verificação criado, execute novamente no fim da etapa.",
      before: Object.keys(fresh.files).length,
      after: Object.keys(fresh.files).length,
      changes: { created: [], modified: [], deleted: [], unchanged: [], outOfScope: [] },
      snap: fresh,
    };
  }
  const result = diffSnapshot(wsRoot, snap, allowedFiles);
  return { ...result, snap };
}

// --------------------------------------------------------------- Extra: barrel de convenience (opcional)

/**
 * Extrai a lista de arquivos permitidos de um corpo de etapa.
 * Procura pelo campo `**Arquivos permitidos:**` ou `**Arquivos:**` com
 * bullets `- ` abaixo.
 * @param {string} body
 * @returns {string[]|undefined}
 */
function scanFilesPermitted(body) {
  const m = body.match(
    /\*\*(?:Arquivos permitidos|Arquivos):\*\*\s*\n((?:  - .+\n?)*)/,
  );
  if (!m) return undefined;
  const files = m[1]
    .split("\n")
    .map((l) => l.trim().replace(/^- /, "").trim())
    .filter(Boolean);
  return files.length ? files : undefined;
}

// Adiciona ao scanner export (importado de documents)
// Note: isso é um monkey-patch no módulo importado. Ideal seria
// colocar no scanner.js, mas para manter o isolamento do módulo
// documents, registramos aqui.
// Na prática, o scanner já exporta `field()` — usar `field(body, "Arquivos permitidos")`
// resolve. Deixamos scanFilesPermitted como utilitário extra.

module.exports = {
  detectGit,
  takeSnapshot,
  loadSnapshot,
  saveSnapshot,
  removeSnapshot,
  diffSnapshot,
  audit,
};