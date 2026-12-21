// @ts-check
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { scanner, readers } = require("../documents");

/**
 * Context Engine — monta pacote de contexto fatiado para uma etapa.
 *
 * K-19/E32 — `kamelon context --for <etapa>`.
 *
 * Formato: markdown pronto para colar no agente (ou JSON com `--json`).
 * Sem meta rígida de tamanho (D9): suficiência e tamanho são medidos juntos.
 */

/**
 * @param {string} docsDir
 * @param {string|number} stageQuery — nome (substring) ou número da etapa
 * @returns {{ok: boolean, markdown: string, stats: {stage: string, lines: number, chars: number, includesRequirements: number, includesAdrs: number, baselinePct: number|null}}}
 */
function buildContext(docsDir, stageQuery) {
  const planContent = readers.readDoc(docsDir, "PLAN.md");
  const sesInfo = readers.readSession(docsDir);
  const brdContent = readers.readDoc(docsDir, "BRD.md");
  const ctxContent = readers.readDoc(docsDir, "CONTEXT.md");
  const adrDir = path.join(docsDir, "adr");

  // 1. Localizar a etapa
  const stages = planContent ? scanner.scanStages(planContent) : [];
  const queryStr = String(stageQuery);
  let stage;
  if (/^\d+$/.test(queryStr)) {
    // Por número: "3" → "Etapa 3:"
    const num = Number(queryStr);
    stage = stages.find((s) => {
      const m = s.title.match(/^Etapa\s+(\d+)/i);
      return m && Number(m[1]) === num;
    });
  }
  if (!stage) {
    // Por substring
    stage = stages.find((s) => s.title.toLowerCase().includes(queryStr.toLowerCase()));
  }

  if (!stage) {
    return {
      ok: false,
      markdown: `❌ Etapa "${stageQuery}" não encontrada. Etapas disponíveis:\n${stages.map((s) => `  - ${s.title}`).join("\n")}`,
      stats: { stage: queryStr, lines: 0, chars: 0, includesRequirements: 0, includesAdrs: 0, baselinePct: null },
    };
  }

  /** @type {string[]} */
  const parts = [];

  // 2. Cabeçalho
  const fase = sesInfo.meta.phase || "desconhecida";
  parts.push(
    `# Contexto — ${stage.title}`,
    ``,
    `**Fase:** ${fase} · **Etapa Ativa:** ${sesInfo.meta.activeStep || "—"}`,
    ``,
    `---`,
    ``,
  );

  // 3. A etapa completa (corpo original)
  parts.push(`## ${stage.title}`);
  parts.push(stage.body.trim());
  parts.push(``, `---`, ``);

  // 4. Requisitos relacionados do BRD
  if (brdContent && stage.requirements.length > 0) {
    const brdLines = brdContent.split("\n");
    // Extrair linhas dos RFs citados
    const rfNum = (s) => Number(String(s).replace(/\D/g, ""));
const rfSet = new Set(stage.requirements.map(rfNum));
    const relevantLines = brdLines.filter((l) => {
      const m = l.match(/RF(\d+)/);
      return m && rfSet.has(Number(m[1]));
    });
    if (relevantLines.length > 0) {
      parts.push(`## Requisitos relacionados`);
      for (const l of relevantLines) parts.push(l);
      parts.push(``, `---`, ``);
    }
  }

  // 5. ADRs referenciados
  if (ctxContent && fs.existsSync(adrDir)) {
    // Buscar no corpo da etapa menções a arquivos ADR
    const adrFiles = fs.readdirSync(adrDir).filter((f) => f.endsWith(".md"));
    /** @type {string[]} */
    const relevantAdrs = [];
    for (const adr of adrFiles) {
      if (stage.body.includes(adr) || stage.body.includes(adr.replace(".md", ""))) {
        const adrContent = fs.readFileSync(path.join(adrDir, adr), "utf8");
        // Apenas as primeiras ~10 linhas (título + status + decisão)
        const adrLines = adrContent.split("\n").slice(0, 12).join("\n");
        relevantAdrs.push(`### ${adr}\n\n${adrLines}\n`);
      }
    }
    // Também buscar ADRs citados no CONTEXT por nome
    if (ctxContent) {
      for (const adr of adrFiles) {
        const adrName = adr.replace(".md", "");
        if (!relevantAdrs.some((r) => r.includes(adr)) &&
            (ctxContent.includes(adr) || ctxContent.includes(adrName))) {
          // ADR mencionado no CONTEXT mas não diretamente na etapa — incluir só o título
          relevantAdrs.push(`> ADR relacionado: ${adr} (mencionado no CONTEXT.md)\n`);
        }
      }
    }
    if (relevantAdrs.length > 0) {
      parts.push(`## Decisões de Arquitetura (ADRs)`);
      for (const a of relevantAdrs) parts.push(a);
      parts.push(``, `---`, ``);
    }
  }

  // 6. Estado atual da sessão (compacto)
  parts.push(`## Estado da Sessão`);
  parts.push(`- **Fase:** ${fase}`);
  parts.push(`- **Última Ação:** ${sesInfo.meta.lastAction || "—"}`);
  if (sesInfo.log.present) {
    const metrics = scanner.logMetrics(sesInfo.log);
    parts.push(`- **Log:** ${metrics.entries} entrada(s) · ${metrics.firstDate ?? "—"} → ${metrics.lastDate ?? "—"}`);
  }
  parts.push(``, `---`, ``);

  // 7. Métricas do pacote
  const markdown = parts.join("\n");
  const lines = markdown.split("\n").length;
  const chars = markdown.length;

  // Baseline da E29: usamos o report para comparar
  const baselinePct = null; // Será populado externamente se quisermos

  return {
    ok: true,
    markdown,
    stats: {
      stage: stage.title,
      lines,
      chars,
      includesRequirements: stage.requirements.length,
      includesAdrs: parts.filter((p) => p.startsWith("### ")).length,
      baselinePct,
    },
  };
}

module.exports = { buildContext };