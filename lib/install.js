"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { write: writeManifest } = require("./manifest");

// Raiz do pacote instalado (lib/ -> ..)
const PKG_ROOT = path.resolve(__dirname, "..");

// Motor — núcleo obrigatório + integrações próprias do Kamelon (Modo A — embutido).
const CORE = ["AGENTS.md", ".agents"];
const OWN_INTEGRATIONS = [".claude-plugin", ".opencode"];
// Integração sensível: só é criada se o projeto NÃO tem .vscode/.
// A config do dono é inviolável — mesmo com --force.
const SENSITIVE = ".vscode/settings.json";

// Nomes que o Kamelon considera "dele" (para detectar projeto em andamento).
const OWN_NAMES = new Set([".git", "AGENTS.md", ".agents", ".claude-plugin", ".opencode", ".vscode"]);

function listFiles(root) {
  const out = [];
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      const r = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(abs, r);
      else if (entry.isFile()) out.push(r);
    }
  };
  walk(root, "");
  return out;
}

function sameFile(a, b) {
  try {
    const sa = fs.statSync(a);
    const sb = fs.statSync(b);
    if (!sb.isFile() || sa.size !== sb.size) return false;
    return fs.readFileSync(a).equals(fs.readFileSync(b));
  } catch {
    return false;
  }
}

function hasExistingProject(dest) {
  for (const name of fs.readdirSync(dest)) {
    if (!OWN_NAMES.has(name)) return true;
  }
  return false;
}

/**
 * Instala um item do motor ARQUIVO POR ARQUIVO (nunca remove o diretório inteiro).
 *
 * Regra "camuflar, não invadir":
 *   - arquivo novo        -> copiado
 *   - arquivo idêntico    -> pulado
 *   - arquivo divergente  -> conflito (ou sobrescrito com force)
 *   - arquivo extra do usuário dentro do item -> PRESERVADO (nunca apagado)
 *
 * @returns {{added:number,updated:number,skipped:number,conflicts:string[],preserved:number,missing:boolean,blocked:string|null}}
 */
function installItem(srcRoot, dstRoot, { force = false, dryRun = false } = {}) {
  const report = {
    added: 0,
    updated: 0,
    skipped: 0,
    conflicts: [],
    preserved: 0,
    missing: false,
    blocked: null,
  };

  if (!fs.existsSync(srcRoot)) {
    report.missing = true;
    return report;
  }

  const isDir = fs.statSync(srcRoot).isDirectory();
  if (!isDir && fs.existsSync(dstRoot) && fs.statSync(dstRoot).isDirectory()) {
    report.blocked = "existe um diretório no lugar do arquivo";
    return report;
  }
  if (isDir && fs.existsSync(dstRoot) && !fs.statSync(dstRoot).isDirectory()) {
    report.blocked = "existe um arquivo no lugar do diretório";
    return report;
  }

  // `""` representa o próprio arquivo quando o item não é diretório.
  const files = isDir ? listFiles(srcRoot) : [""];

  for (const rel of files) {
    const src = rel ? path.join(srcRoot, rel) : srcRoot;
    const dst = rel ? path.join(dstRoot, rel) : dstRoot;

    if (fs.existsSync(dst)) {
      if (sameFile(src, dst)) {
        report.skipped++;
      } else if (force) {
        if (!dryRun) fs.copyFileSync(src, dst);
        report.updated++;
      } else {
        report.conflicts.push(rel || path.basename(srcRoot));
      }
    } else {
      if (!dryRun) {
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.copyFileSync(src, dst);
      }
      report.added++;
    }
  }

  // Arquivos do usuário dentro do item: contados apenas, jamais tocados.
  if (isDir && fs.existsSync(dstRoot)) {
    const known = new Set(files);
    report.preserved = listFiles(dstRoot).filter((rel) => !known.has(rel)).length;
  }

  return report;
}

function kindOf(r) {
  if (r.missing) return "missing";
  if (r.blocked) return "blocked";
  if (r.conflicts.length) return "conflict";
  if (r.added) return "installed";
  if (r.updated) return "updated";
  return "skipped";
}

function installOne(src, dst, { force, dryRun, label }) {
  const r = installItem(src, dst, { force, dryRun });
  return { label, kind: kindOf(r), ...r };
}

/**
 * Instala o motor Kamelon em `dir` (Modo A — embutido).
 *
 * @param {string} dir destino
 * @param {{force?:boolean, dryRun?:boolean}} options
 */
async function init(dir, { force = false, dryRun = false } = {}) {
  const dest = path.resolve(dir);

  const report = {
    dest,
    dryRun,
    inProgress: false,
    core: [],
    integrations: [],
    sensitive: null,
  };

  if (fs.existsSync(dest)) {
    report.inProgress = hasExistingProject(dest);
  }
  if (!dryRun) {
    fs.mkdirSync(dest, { recursive: true });
  }

  for (const item of CORE) {
    report.core.push(
      installOne(path.join(PKG_ROOT, item), path.join(dest, item), { force, dryRun, label: item })
    );
  }
  for (const item of OWN_INTEGRATIONS) {
    report.integrations.push(
      installOne(path.join(PKG_ROOT, item), path.join(dest, item), { force, dryRun, label: item })
    );
  }

  // Integração sensível (.vscode/settings.json)
  if (fs.existsSync(path.join(dest, ".vscode"))) {
    report.sensitive = {
      kind: "skipped-by-owner",
      label: SENSITIVE,
      reason: "o projeto já tem .vscode/ — respeitamos sua configuração",
    };
  } else if (fs.existsSync(path.join(PKG_ROOT, SENSITIVE))) {
    report.sensitive = installOne(path.join(PKG_ROOT, SENSITIVE), path.join(dest, SENSITIVE), {
      force,
      dryRun,
      label: SENSITIVE,
    });
  } else {
    report.sensitive = { kind: "missing", label: SENSITIVE };
  }

  const all = [...report.core, ...report.integrations, report.sensitive].filter(Boolean);
  report.missing = all.filter((it) => it.kind === "missing").map((it) => it.label);
  report.blocked = all.filter((it) => it.kind === "blocked").map((it) => it.label);
  report.conflicts = all
    .filter((it) => it.kind === "conflict")
    .map((it) => ({ label: it.label, files: it.conflicts }));
  report.preserved = all.reduce((n, it) => n + (it.preserved || 0), 0);

  // Manifesto + version file
  if (!dryRun && !report.missing.length && !report.blocked.length) {
    const source = fs.existsSync(path.join(PKG_ROOT, "package.json")) ? "npm" : "curl";
    writeManifest(dest, source);
  }

  return report;
}

module.exports = { init, installItem, PKG_ROOT };
