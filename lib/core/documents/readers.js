// @ts-check
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const scanner = require("./scanner");

/**
 * Readers — funções que combinam I/O (ler arquivo) com o scanner puro.
 *
 * Cada função recebe um caminho absoluto (docsDir) e devolve a
 * estrutura que o comando precisa, nunca escreve em disco.
 *
 * K-19/E30 — extração da Camada Documental.
 */

/**
 * @typedef {{present: boolean, lines: number|null, chars: number|null}} DocMeta
 */

/**
 * Lê metadados de cada arquivo de docs/ (presente, linhas, caracteres).
 * @param {string} docsDir
 * @returns {Record<string, DocMeta>}
 */
function readDocsMeta(docsDir) {
  const names = ["BRD.md", "TRD.md", "PLAN.md", "SESSION.md", "CONTEXT.md"];
  /** @type {Record<string, DocMeta>} */
  const docs = {};
  for (const name of names) {
    const p = path.join(docsDir, name);
    if (!fs.existsSync(p)) {
      docs[name] = { present: false, lines: null, chars: null };
      continue;
    }
    const content = fs.readFileSync(p, "utf8");
    docs[name] = {
      present: true,
      lines: scanner.countLines(content),
      chars: content.length,
    };
  }
  return docs;
}

/**
 * Lê conteúdo de um documento se existir.
 * @param {string} docsDir
 * @param {string} name
 * @returns {string|null}
 */
function readDoc(docsDir, name) {
  const p = path.join(docsDir, name);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
}

/**
 * @typedef {{meta: import("./scanner").SessionMeta, log: import("./scanner").LogSection, fullContent: string|null}} SessionInfo
 */

/**
 * Lê e parseia SESSION.md.
 * @param {string} docsDir
 * @returns {SessionInfo}
 */
function readSession(docsDir) {
  const content = readDoc(docsDir, "SESSION.md");
  if (content === null) {
    return {
      meta: { phase: null, activeStep: null, lastAction: null, lastProof: null },
      log: { present: false, entries: [], rawDates: [], startLine: -1, endLine: -1 },
      fullContent: null,
    };
  }
  return {
    meta: scanner.scanSession(content),
    log: scanner.scanLog(content),
    fullContent: content,
  };
}

/**
 * @typedef {{stages: import("./scanner").Stage[], counts: ReturnType<typeof scanner.countStages>, fullContent: string|null}} PlanInfo
 */

/**
 * Lê e parseia PLAN.md.
 * @param {string} docsDir
 * @returns {PlanInfo}
 */
function readPlan(docsDir) {
  const content = readDoc(docsDir, "PLAN.md");
  if (content === null) {
    return { stages: [], counts: scanner.countStages([]), fullContent: null };
  }
  const stages = scanner.scanStages(content);
  return { stages, counts: scanner.countStages(stages), fullContent: content };
}

/**
 * @typedef {{rfs: import("./scanner").scanRequirements, cross: import("./scanner").crossReference}} BrdInfo
 */

/**
 * Lê BRD.md e cruza com as etapas do PLAN.
 * @param {string} docsDir
 * @param {import("./scanner").Stage[]} stages
 * @returns {BrdInfo}
 */
function readBrd(docsDir, stages) {
  const content = readDoc(docsDir, "BRD.md");
  if (content === null) {
    return { rfs: { all: [], count: 0 }, cross: { cited: 0, missing: [], pairs: 0 } };
  }
  const rfs = scanner.scanRequirements(content);
  const cross = scanner.crossReference(rfs.all, stages);
  return { rfs, cross };
}

/**
 * Lê CONTEXT.md e conta linhas e ADRs.
 * @param {string} docsDir
 * @returns {{lines: number|null, adrCount: number}}
 */
function readContext(docsDir) {
  const content = readDoc(docsDir, "CONTEXT.md");
  if (content === null) {
    return { lines: null, adrCount: 0 };
  }
  const adrDir = path.join(docsDir, "adr");
  const adrCount = fs.existsSync(adrDir)
    ? fs.readdirSync(adrDir).filter((f) => f.endsWith(".md")).length
    : 0;
  return { lines: scanner.countLines(content), adrCount };
}

/**
 * Lê TRD.md apenas para metadados (linhas, existência).
 * @param {string} docsDir
 * @returns {DocMeta}
 */
function readTrd(docsDir) {
  const meta = readDocsMeta(docsDir);
  return meta["TRD.md"] ?? { present: false, lines: null, chars: null };
}

// --------------------------------------------------------------- Exports

module.exports = {
  readDocsMeta,
  readDoc,
  readSession,
  readPlan,
  readBrd,
  readContext,
  readTrd,
};