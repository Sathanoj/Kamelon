// @ts-check
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { scanner, readers } = require("./documents");

/**
 * Operações de etapa — submit, approve, reject.
 *
 * K-19/E33 — escrita segura e aprovação rastreável.
 *
 * ## Contrato
 *
 * - `submit`: marca etapa como `[~] Entrega pronta`, registra a prova,
 *   grava hash otimista do bloco e atualiza SESSION.
 * - `approve`: marca `[x] Concluída`, grava hash + git HEAD + origem
 *   no campo Validação Humana, adiciona linha no `## Log`. Exige
 *   confirmação interativa no terminal.
 * - `reject`: registra motivo no campo Motivo de Reprovação, volta
 *   etapa para `[ ] Pendente`.
 * - Conflito: se o arquivo PLAN.md mudou (hash diferente do snapshot),
 *   nenhuma operação é executada — retorna DOCUMENT_WRITE_CONFLICT.
 *
 * Aprovação nunca é exposta como Tool MCP (D6).
 */

// --------------------------------------------------------------- Helpers

/**
 * Lê um arquivo e retorna conteúdo + hash SHA256 do conteúdo.
 * @param {string} filePath
 * @returns {{content: string, hash: string}|null}
 */
function readWithHash(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const hash = createHash("sha256").update(content, "utf8").digest("hex").slice(0, 12);
    return { content, hash };
  } catch {
    return null;
  }
}

/**
 * Obtém o HEAD do Git.
 * @param {string} cwd
 * @returns {string}
 */
function gitHead(cwd) {
  try {
    const { spawnSync } = require("node:child_process");
    const r = spawnSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8", timeout: 5000 });
    return r.status === 0 ? r.stdout.trim() : "(sem git)";
  } catch {
    return "(sem git)";
  }
}

/**
 * Obtém a data/hora atual no formato ISO curto.
 * @returns {string}
 */
function now() {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

/**
 * Obtém a data ISO (YYYY-MM-DD).
 * @returns {string}
 */
function today() {
  return new Date().toISOString().slice(0, 10);
}

// --------------------------------------------------------------- Localizador de etapa

/**
 * @typedef {{index: number, block: string, title: string, body: string, full: string}} LocatedStage
 */

/**
 * Localiza uma etapa no PLAN.md pelo número ou substring.
 * @param {string} planContent
 * @param {string|number} query
 * @returns {LocatedStage|null}
 */
function locateStage(planContent, query) {
  const blocks = planContent.split(/(^|\n)### /m);
  // blocks[0] = antes do primeiro ###
  // blocks[1..N] = cada bloco após "### "
  let currentIdx = 1;
  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block.trim()) continue;
    const nl = block.indexOf("\n");
    const title = (nl >= 0 ? block.slice(0, nl) : block).trim();
    const body = nl >= 0 ? block.slice(nl + 1) : "";
    const fullBlock = "### " + block;

    // Match por número
    const numMatch = title.match(/^Etapa\s+(\d+)/i);
    if (numMatch) {
      if (String(query) === numMatch[1]) {
        return { index: i, block, title, body, full: fullBlock };
      }
    }
    // Match por substring
    if (typeof query === "string" && title.toLowerCase().includes(query.toLowerCase())) {
      return { index: i, block, title, body, full: fullBlock };
    }
    currentIdx++;
  }
  return null;
}

/**
 * Substitui/redefine um campo markdown no corpo da etapa.
 * Se o campo já existe, atualiza o valor. Se não existe, adiciona.
 * @param {string} body
 * @param {string} fieldName
 * @param {string} value
 * @returns {string}
 */
function setField(body, fieldName, value) {
  const re = new RegExp(
    String.raw`(- \*\*${fieldName}[^:]*:\*\*).*`,
  );
  if (re.test(body)) {
    return body.replace(re, `$1 ${value}`);
  }
  // Campo não existe: adiciona no final
  return body.trimEnd() + `\n- **${fieldName}:** ${value}`;
}

// --------------------------------------------------------------- Operações

/**
 * @typedef {{ok: boolean, error?: string, message?: string, planHash?: string, stage?: string}} StepResult
 */

/**
 * submit — registra a entrega da etapa.
 * @param {string} docsDir
 * @param {string} wsRoot
 * @param {string|number} stageQuery
 * @param {{proof?: string, force?: boolean}} [opts]
 * @returns {StepResult}
 */
function submit(docsDir, wsRoot, stageQuery, opts) {
  const o = opts ?? {};
  const planPath = path.join(docsDir, "PLAN.md");
  const planFile = readWithHash(planPath);
  if (!planFile) return { ok: false, error: "PLAN.md não encontrado ou ilegível" };

  const stage = locateStage(planFile.content, stageQuery);
  if (!stage) return { ok: false, error: `Etapa "${stageQuery}" não encontrada no PLAN.md` };

  // Verificar se já está [x] (só permite re-submit com --force)
  const currentStatus = scanner.field(stage.body, "Status");
  if (currentStatus && currentStatus.startsWith("[x]") && !o.force) {
    return { ok: false, error: `Etapa "${stage.title}" já está [x] Concluída. Use --force para re-submeter.` };
  }

  // Montar novo bloco
  let newBody = stage.body;
  newBody = setField(newBody, "Status", "`[~] Entrega pronta`");
  if (o.proof) {
    newBody = setField(newBody, "Prova", o.proof);
  }
  if (!scanner.field(newBody, "Prova") && !scanner.field(newBody, "Prova (verificação)")) {
    // Se não tem nenhum campo de prova, adiciona um
    newBody = setField(newBody, "Prova", "(a preencher)");
  }

  // Substituir no conteúdo do PLAN
  const newPlan = planFile.content.replace(stage.full, "### " + stage.block.replace(stage.body, newBody));
  const newHash = createHash("sha256").update(newPlan, "utf8").digest("hex").slice(0, 12);

  // Escrever (com conflito detection)
  const current = readWithHash(planPath);
  if (!current || current.hash !== planFile.hash) {
    return { ok: false, error: "DOCUMENT_WRITE_CONFLICT: PLAN.md foi modificado externamente desde a leitura." };
  }
  fs.writeFileSync(planPath, newPlan);

  // Atualizar SESSION.md
  const sessionPath = path.join(docsDir, "SESSION.md");
  const sessionFile = readWithHash(sessionPath);
  if (sessionFile) {
    let newSession = sessionFile.content;
    // Atualiza Última Ação e Prova
    newSession = newSession.replace(
      /\*\*Última Ação:\*\*.*/,
      `**Última Ação:** Etapa "${stage.title}" submetida — ${(o.proof ?? "").slice(0, 60)}`,
    );
    newSession = newSession.replace(
      /\*\*Prova[^:]*:\*\*.*/,
      `**Prova da Etapa:** ${(o.proof ?? "").slice(0, 120)}`,
    );
    const currentSession = readWithHash(sessionPath);
    if (currentSession && currentSession.hash === sessionFile.hash) {
      fs.writeFileSync(sessionPath, newSession);
    }
  }

  return {
    ok: true,
    message: `✅ Etapa "${stage.title}" submetida como [~].`,
    planHash: newHash,
    stage: stage.title,
  };
}

/**
 * approve — aprova a etapa com confirmação interativa.
 * @param {string} docsDir
 * @param {string} wsRoot
 * @param {string|number} stageQuery
 * @param {{interactive?: boolean, gitHead?: string}} [opts]
 * @returns {StepResult}
 */
function approve(docsDir, wsRoot, stageQuery, opts) {
  const o = opts ?? {};
  const planPath = path.join(docsDir, "PLAN.md");
  const planFile = readWithHash(planPath);
  if (!planFile) return { ok: false, error: "PLAN.md não encontrado ou ilegível" };

  const stage = locateStage(planFile.content, stageQuery);
  if (!stage) return { ok: false, error: `Etapa "${stageQuery}" não encontrada no PLAN.md` };

  // Verificar se já está [x]
  const currentStatus = scanner.field(stage.body, "Status");
  if (currentStatus && currentStatus.startsWith("[x]")) {
    return { ok: false, error: `Etapa "${stage.title}" já está [x] Concluída.` };
  }

  // Confirmação interativa (D6)
  if (o.interactive !== false) {
    // A confirmação é tratada pelo CLI antes de chamar esta função
    // A função apenas registra
  }

  const head = o.gitHead ?? gitHead(wsRoot);
  const origin = "CLI";
  const ts = now();
  const approvalText = `validada em ${today()} · hash ${planFile.hash} · HEAD ${head} · origem ${origin}`;

  let newBody = stage.body;
  newBody = setField(newBody, "Status", "`[x] Concluída`");
  newBody = setField(newBody, "Validação Humana", approvalText);
  // Se o campo for "Validação Humana:" no formato antigo (sem verificação), também atualiza
  if (!newBody.includes("Validação Humana:")) {
    newBody = setField(newBody, "Validação Humana", approvalText);
  }

  const newPlan = planFile.content.replace(stage.full, "### " + stage.block.replace(stage.body, newBody));
  const newHash = createHash("sha256").update(newPlan, "utf8").digest("hex").slice(0, 12);

  // Conflito
  const current = readWithHash(planPath);
  if (!current || current.hash !== planFile.hash) {
    return { ok: false, error: "DOCUMENT_WRITE_CONFLICT: PLAN.md foi modificado externamente desde a leitura." };
  }
  fs.writeFileSync(planPath, newPlan);

  // Atualizar sessão
  const sessionPath = path.join(docsDir, "SESSION.md");
  const sessionFile = readWithHash(sessionPath);
  if (sessionFile) {
    let newSession = sessionFile.content;
    newSession = newSession.replace(
      /\*\*Última Ação:\*\*.*/,
      `**Última Ação:** Etapa "${stage.title}" [x] aprovada`,
    );
    newSession = newSession.replace(
      /\*\*Validação Humana:\*\*.*/,
      `**Validação Humana:** ${approvalText.slice(0, 80)}`,
    );

    // Adicionar linha no ## Log
    const logLine = `- ${today()} · ${stage.title} [x] · validada`;
    const logSection = newSession.match(/^## Log\s*$/m);
    if (logSection) {
      newSession = newSession.replace(
        /^## Log\s*$/m,
        `## Log\n${logLine}`,
      );
    } else {
      newSession += `\n\n## Log\n${logLine}\n`;
    }

    const currentSession = readWithHash(sessionPath);
    if (currentSession && currentSession.hash === sessionFile.hash) {
      fs.writeFileSync(sessionPath, newSession);
    }
  }

  return {
    ok: true,
    message: `✅ Etapa "${stage.title}" aprovada [x]. Linha adicionada ao ## Log.`,
    planHash: newHash,
    stage: stage.title,
  };
}

/**
 * reject — rejeita a etapa, registra motivo e volta para [ ].
 * @param {string} docsDir
 * @param {string} wsRoot
 * @param {string|number} stageQuery
 * @param {{reason?: string}} [opts]
 * @returns {StepResult}
 */
function reject(docsDir, wsRoot, stageQuery, opts) {
  const o = opts ?? {};
  const planPath = path.join(docsDir, "PLAN.md");
  const planFile = readWithHash(planPath);
  if (!planFile) return { ok: false, error: "PLAN.md não encontrado ou ilegível" };

  const stage = locateStage(planFile.content, stageQuery);
  if (!stage) return { ok: false, error: `Etapa "${stageQuery}" não encontrada no PLAN.md` };

  if (!o.reason) {
    return { ok: false, error: "Motivo da reprovação é obrigatório. Use --reason <texto>." };
  }

  let newBody = stage.body;
  newBody = setField(newBody, "Status", "`[ ] Pendente`");
  newBody = setField(newBody, "Motivo de Reprovação", o.reason);
  // Limpa Validação Humana se existir
  newBody = newBody.replace(/\*\*Validação Humana:\*\*.*/g, "**Validação Humana:** —");

  const newPlan = planFile.content.replace(stage.full, "### " + stage.block.replace(stage.body, newBody));

  // Conflito
  const current = readWithHash(planPath);
  if (!current || current.hash !== planFile.hash) {
    return { ok: false, error: "DOCUMENT_WRITE_CONFLICT: PLAN.md foi modificado externamente desde a leitura." };
  }
  fs.writeFileSync(planPath, newPlan);

  // Atualizar SESSION
  const sessionPath = path.join(docsDir, "SESSION.md");
  const sessionFile = readWithHash(sessionPath);
  if (sessionFile) {
    let newSession = sessionFile.content;
    newSession = newSession.replace(
      /\*\*Última Ação:\*\*.*/,
      `**Última Ação:** Etapa "${stage.title}" reprovada — ${o.reason.slice(0, 60)}`,
    );
    newSession = newSession.replace(
      /\*\*Motivo de Reprovação:\*\*.*/,
      `**Motivo de Reprovação:** ${o.reason.slice(0, 120)}`,
    );
    const currentSession = readWithHash(sessionPath);
    if (currentSession && currentSession.hash === sessionFile.hash) {
      fs.writeFileSync(sessionPath, newSession);
    }
  }

  return {
    ok: true,
    message: `✅ Etapa "${stage.title}" reprovada. Motivo registrado, etapa retornou para [ ].`,
    planHash: null,
    stage: stage.title,
  };
}

module.exports = { submit, approve, reject, locateStage, readWithHash, setField };