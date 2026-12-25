// @ts-check
/**
 * Métricas locais de uso do adaptador MCP (K-26/E35/E37).
 *
 * Cada chamada de ferramenta é registrada em JSON Lines num arquivo
 * definido por KAMELON_MCP_USAGE ou ~/.kamelon/mcp-usage.jsonl.
 * Append-only; falha de escrita nunca interrompe a ferramenta.
 *
 * Uso:
 *   node packages/mcp/metrics.js     # resumo das chamadas registradas
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

/** @returns {string} */
export function usageFile() {
  if (process.env.KAMELON_MCP_USAGE) return process.env.KAMELON_MCP_USAGE;
  const dir = path.join(os.homedir(), ".kamelon");
  try { fs.mkdirSync(dir, { recursive: true }); } catch { /* fallback */ }
  return path.join(dir, "mcp-usage.jsonl");
}

/**
 * @param {string} tool
 * @param {boolean} [ok]
 */
export function record(tool, ok = true) {
  try {
    fs.appendFileSync(usageFile(), JSON.stringify({ tool, ok, at: new Date().toISOString() }) + "\n");
  } catch {
    // métrica nunca derruba a ferramenta
  }
}

export function summary() {
  const file = usageFile();
  /** @type {Record<string, number>} */
  const byTool = {};
  if (!fs.existsSync(file)) return { total: 0, byTool, file };
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (entry && entry.tool) byTool[entry.tool] = (byTool[entry.tool] || 0) + 1;
    } catch {
      // linha corrompida é ignorada
    }
  }
  return { total: lines.length, byTool, file };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = summary();
  console.log(`Uso do MCP — ${s.total} chamada(s) · ${s.file}`);
  for (const [tool, count] of Object.entries(s.byTool)) console.log(`  ${tool}: ${count}`);
}