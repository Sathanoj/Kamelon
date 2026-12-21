// @ts-check
"use strict";

/**
 * Scanner de documentos Kamelon — funções puras sem I/O.
 *
 * Extrai seções, campos markdown, etapas do PLAN e linhas do Log
 * a partir de texto bruto. Nenhuma função escreve em disco nem
 * depende de `fs`, `path` ou qualquer módulo externo.
 *
 * K-19/E30 — extração da Camada Documental.
 */

// --------------------------------------------------------------- Helpers

/**
 * @param {string} v
 * @returns {boolean}
 */
function isEmpty(v) {
  return (
    v === "" ||
    v.startsWith("<!--") ||
    /^pendente\.?$/i.test(v) ||
    /^[—–-]+$|^\.{2,}$|^\?{2,}$/.test(v)
  );
}

/**
 * @param {string} v
 * @returns {boolean}
 */
function isApproved(v) {
  return /^\**validada/i.test(v);
}

/**
 * Extrai o número de um ID tipo "RF07" → 7.
 * @param {string} s
 * @returns {number}
 */
function rfNum(s) {
  return Number(String(s).replace(/\D/g, ""));
}

/**
 * Divide texto em linhas, removendo trailing newline.
 * @param {string} text
 * @returns {number}
 */
function countLines(text) {
  return text.replace(/\r?\n+$/, "").split(/\r?\n/).length;
}

/**
 * Converte data de uma linha do Log para dia juliano UTC.
 * @param {string} line
 * @returns {number|null}
 */
function dayOf(line) {
  const m = line.match(/^- (\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000;
}

// --------------------------------------------------------------- Seções

/**
 * Divide o texto em blocos separados por cabeçalho `###`.
 * Equivale a `split(/^### /m)` mas sem perder a linha do cabeçalho.
 * @param {string} text
 * @returns {Array<{title: string, body: string}>}
 */
function splitSections(text) {
  const blocks = text.split(/^### /m).slice(1);
  return blocks.map((block) => {
    const [titleLine, ...rest] = block.split("\n");
    return { title: titleLine.trim(), body: rest.join("\n") };
  });
}

/**
 * Extrai um campo `**Nome:** valor` de um corpo markdown.
 * @param {string} body
 * @param {string} name — nome exato do campo (ex.: "Status", "Prova")
 * @returns {string|null}
 */
function field(body, name) {
  // Pattern: `- **Nome:** valor` ou `- **Nome (qualificador):** valor`.
  // No markdown real o `:` está DENTRO dos `**` (ex.: `**Status:**`).
  // `.` não casa `\n`, então pega só a primeira linha do bullet.
  const re = new RegExp(
    String.raw`- \*\*${name}[^:]*:\*\*\s*(.+?)\n`,
  );
  const m = body.match(re);
  return m ? m[1].trim().replace(/`/g, "").trim() : null;
}

// --------------------------------------------------------------- SESSION.md

/**
 * Estrutura de retorno de {@link scanSession}.
 * @typedef {{phase: string|null, activeStep: string|null, lastAction: string|null, lastProof: string|null}} SessionMeta
 */

/**
 * Extrai metadados do cabeçalho do SESSION.md.
 * @param {string} text
 * @returns {SessionMeta}
 */
function scanSession(text) {
  // Nota: usa String.raw em vez de escapeRegex porque os nomes são literais
  const field_ = (name) => {
    const m = text.match(new RegExp(String.raw`\*\*${name}:\*\*\s*(.*)`));
    return m ? m[1].trim().replace(/`/g, "") : null;
  };
  return {
    phase: field_("Estado Atual"),
    activeStep: field_("Etapa Ativa"),
    lastAction: field_("Última Ação"),
    lastProof: field_("Prova da Etapa"),
  };
}

/**
 * @typedef {{present: boolean, entries: string[], rawDates: Array<number|null>, startLine: number, endLine: number}} LogSection
 */

/**
 * Extrai a seção `## Log` do SESSION.md.
 * @param {string} text
 * @returns {LogSection}
 */
function scanLog(text) {
  const lines = text.split(/\r?\n/);
  const logIdx = lines.findIndex((l) => /^##\s+Log\s*$/.test(l));
  if (logIdx < 0) {
    return { present: false, entries: [], rawDates: [], startLine: -1, endLine: -1 };
  }
  let end = lines.length;
  for (let i = logIdx + 1; i < lines.length; i++) {
    if (/^#{1,6}\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  const entries = lines.slice(logIdx + 1, end).filter((l) => l.trim());
  /** @type {Array<number|null>} */
  const rawDates = entries.map(dayOf);
  return { present: true, entries, rawDates, startLine: logIdx, endLine: end };
}

// --------------------------------------------------------------- PLAN.md

/**
 * @typedef {{title: string, status: string|null, proof: string|null, human: string|null, visible: string|null, body: string, requirements: string[]}} Stage
 */

/**
 * Extrai todas as etapas do PLAN.md.
 * @param {string} text
 * @returns {Stage[]}
 */
function scanStages(text) {
  const sections = splitSections(text);
  return sections.map(({ title, body }) => {
    const status = field(body, "Status");
    return {
      title,
      status: status !== null ? (status.match(/^`?\[(.)\]/)?.[1] ?? " ") : null,
      proof: field(body, "Prova"),
      human: field(body, "Validação Humana"),
      visible: field(body, "Resultado Visível"),
      body,
      requirements: [...new Set((body.match(/RF\d+/g) ?? []).map(rfNum))].sort(
        (a, b) => a - b,
      ).map((n) => `RF${n}`),
    };
  });
}

/**
 * Contagens consolidadas das etapas.
 * @param {Stage[]} stages
 * @returns {{total: number, done: number, ready: number, pending: number, withProof: number, approved: number, withVisible: number}}
 */
function countStages(stages) {
  const done = stages.filter((s) => s.status === "x").length;
  const ready = stages.filter((s) => s.status === "~").length;
  const pending = stages.filter((s) => s.status === " ").length;
  const withProof = stages.filter(
    (s) => ["x", "~"].includes(s.status /** @type {string} */) && !isEmpty(s.proof ?? ""),
  ).length;
  const approved = stages.filter((s) => isApproved(s.human ?? "")).length;
  const withVisible = stages.filter((s) => !isEmpty(s.visible ?? "")).length;
  return { total: stages.length, done, ready, pending, withProof, approved, withVisible };
}

// --------------------------------------------------------------- BRD.md

/**
 * Extrai todos os IDs de requisito (RF\d+) do texto do BRD.
 * @param {string} text
 * @returns {{all: string[], count: number}}
 */
function scanRequirements(text) {
  const all = [...new Set(text.match(/RF\d+/g) ?? [])].sort(
    (a, b) => rfNum(a) - rfNum(b),
  );
  return { all, count: all.length };
}

/**
 * Verifica quais RFs do BRD são citados em cada etapa do PLAN.
 * @param {string[]} brdRfs
 * @param {Stage[]} stages
 * @returns {{cited: number, missing: string[], pairs: number}}
 */
function crossReference(brdRfs, stages) {
  const citedNum = new Set(); // números de RF citados (para saber o que falta)
  const pairs = new Set(); // pares "titulo#id" (um vínculo = uma etapa + um RF)
  const rfVal = (s) => Number(String(s).replace(/\D/g, ""));
  for (const s of stages) {
    const ids = new Set(s.requirements.map(rfVal));
    // Faixas tipo "RF04-07"
    for (const m of s.body.matchAll(/RF(\d+)\s*[–—-]\s*(?:RF)?(\d+)/g)) {
      const [a, b] = [Number(m[1]), Number(m[2])];
      if (b > a && b - a < 100) for (let i = a; i <= b; i++) ids.add(i);
    }
    for (const id of ids) {
      citedNum.add(id);
      pairs.add(`${s.title}#${id}`);
    }
  }
  /** @type {string[]} */
  const missing = brdRfs.filter((id) => !citedNum.has(rfVal(id)));
  return { cited: brdRfs.length - missing.length, missing, pairs: pairs.size };
}

// --------------------------------------------------------------- Context

/**
 * @typedef {{header: string, body: string}[]} ContextSections
 */

// --------------------------------------------------------------- LOG metrics

/**
 * @typedef {{entries: number, datedEntries: number, malformed: number, firstDate: string|null, lastDate: string|null, spanDays: number|null, approvalEvents: number, daysBetweenApprovals: {avg: number, max: number}|null}} LogMetrics
 */

/**
 * Calcula métricas a partir do Log extraído.
 * @param {LogSection} log
 * @returns {LogMetrics}
 */
function logMetrics(log) {
  const validDays =
    /** @type {number[]} */
    (log.rawDates.filter((d) => d !== null));
  const uniqueDays = [...new Set(validDays)].sort((a, b) => a - b);
  const iso = (d) => new Date(d * 86400000).toISOString().slice(0, 10);
  const approvalDays = log.entries
    .filter((l) => /\[x\]|validada/i.test(l))
    .map(dayOf)
    .filter((d) => d !== null)
    .sort((a, b) => a - b);

  const gaps = [];
  for (let i = 1; i < approvalDays.length; i++) gaps.push(approvalDays[i] - approvalDays[i - 1]);

  return {
    entries: log.entries.length,
    datedEntries: validDays.length,
    malformed: log.entries.length - validDays.length,
    firstDate: uniqueDays.length ? iso(uniqueDays[0]) : null,
    lastDate: uniqueDays.length ? iso(uniqueDays[uniqueDays.length - 1]) : null,
    spanDays:
      uniqueDays.length >= 2
        ? uniqueDays[uniqueDays.length - 1] - uniqueDays[0]
        : null,
    approvalEvents: approvalDays.length,
    daysBetweenApprovals: gaps.length
      ? { avg: Math.round((gaps.reduce((a, b) => a + b, 0) / gaps.length) * 10) / 10, max: Math.max(...gaps) }
      : null,
  };
}

// --------------------------------------------------------------- Placeholders

/**
 * Conta placeholders HTML órfãos (`<!-- ... -->`) em um texto.
 * @param {string} text
 * @returns {number}
 */
function countPlaceholders(text) {
  return (text.match(/<!--\s*[^>]*-->/g) ?? []).length;
}

// --------------------------------------------------------------- Arquivos permitidos

/**
 * Extrai a lista de arquivos permitidos de um corpo de etapa.
 * Procura por `**Arquivos permitidos:**` ou `**Arquivos:**` com
 * bullets `- ` abaixo (tanto `- ` simples como `  - ` indentado).
 *
 * @param {string} body — corpo da etapa (após o título `###`)
 * @returns {string[]|undefined}
 */
function scanFilesPermitted(body) {
  const m = body.match(
    /\*\*(?:Arquivos permitidos|Arquivos):\*\*\s*\n((?: {0,2}- .+\n?)+)/,
  );
  if (!m) return undefined;
  const files = m[1]
    .split("\n")
    .map((l) => l.replace(/^ {0,2}- /, "").trim())
    .filter(Boolean);
  return files.length ? files : undefined;
}

// --------------------------------------------------------------- Exports

module.exports = {
  // helpers
  isEmpty,
  isApproved,
  rfNum,
  countLines,
  dayOf,
  // seção
  splitSections,
  field,
  // documentos
  scanSession,
  scanLog,
  scanStages,
  countStages,
  scanRequirements,
  crossReference,
  logMetrics,
  countPlaceholders,
  scanFilesPermitted,
};