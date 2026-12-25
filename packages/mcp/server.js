// @ts-check
/**
 * Servidor MCP do Kamelon — adaptador de leitura (K-19/E34/E37).
 *
 * Expõe ferramentas de consulta de estado, contexto e métricas,
 * delegando ao motor Kamelon instalado no workspace.
 *
 * Uso (instalado — recomendado):
 *   npx @kamelonorg/mcp
 *
 * Uso (desenvolvimento):
 *   node packages/mcp/server.js <caminho/docs>
 *
 * O servidor resolve o motor Kamelon pela dependência do pacote (@kamelonorg/mcp
 * depende de `kamelon`). O docsDir é process.cwd()/docs por padrão; o
 * argumento opcional (sem flag) sobrescreve o docsDir.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { createRequire } from "module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// --------------------------------------------------------------- Helpers

/**
 * Carrega o motor Kamelon (lib/core/documents) via dependência npm.
 * @returns {any | null}
 */
function loadMotor() {
  try {
    // 1. Desenvolvimento: pacote dentro do repositório do motor (<repo>/packages/mcp -> <repo>/lib)
    const devPath = path.join(HERE, "..", "..", "lib", "core", "documents");
    if (fs.existsSync(path.join(devPath, "index.js"))) {
      const req = createRequire(devPath + "/index.js");
      return { docs: req(devPath) };
    }

    // 2. Dependência npm declarada (`kamelon`), hoisted ou aninhada — resolução do Node
    try {
      const req = createRequire(path.join(HERE, "package.json"));
      const entry = req.resolve("kamelon/lib/core/documents");
      return { docs: req(entry) };
    } catch {
      // segue para o fallback do workspace
    }

    // 3. Motor instalado no workspace atual (cwd/Kamelon ou pai/Kamelon)
    const cwdCandidates = [
      path.join(process.cwd(), "Kamelon", "lib", "core", "documents"),
      path.join(process.cwd(), "..", "Kamelon", "lib", "core", "documents"),
    ];
    for (const cwdPath of cwdCandidates) {
      if (fs.existsSync(path.join(cwdPath, "index.js"))) {
        const req = createRequire(cwdPath + "/index.js");
        return { docs: req(cwdPath) };
      }
    }

    console.error("❌ Motor Kamelon não encontrado. Procurei em:");
    console.error(`   - ${devPath}`);
    console.error(`   - resolve("kamelon/lib/core/documents") a partir de ${HERE}`);
    for (const cwdPath of cwdCandidates) console.error(`   - ${cwdPath}`);
    return null;
  } catch (e) {
    console.error("❌ Erro ao carregar o motor Kamelon:", e.message);
    return null;
  }
}

/**
 * Resolve docsDir: 1º argumento posicional opcional, ou `cwd + /docs`.
 * @returns {string}
 */
function resolveDocsDir() {
  // Último argumento sem flag que não é o próprio script
  const pos = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (pos.length > 0 && pos[0] !== path.basename(process.argv[1] || "")) {
    return path.resolve(pos[0]);
  }
  return path.join(process.cwd(), "docs");
}

// --------------------------------------------------------------- Inicialização

const docsDir = resolveDocsDir();
const HERE = path.dirname(fileURLToPath(import.meta.url));

const MCP_VERSION = createRequire(import.meta.url)("./package.json").version;

const server = new Server(
  {
    name: "kamelon-mcp",
    version: MCP_VERSION,
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

/** @type {any} */
let motor;

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "status",
        description: "Resumo da sessão atual do Kamelon: fase, etapa ativa, contagem do plano.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "context",
        description: "Pacote de contexto fatiado para uma etapa específica (inclui RFs e ADRs).",
        inputSchema: {
          type: "object",
          properties: {
            stage: {
              type: "string",
              description: 'Número ("3") ou parte do nome da etapa',
            },
            format: {
              type: "string",
              enum: ["markdown", "json"],
              description: "Formato de saída (default: markdown)",
            },
          },
          required: ["stage"],
        },
      },
      {
        name: "report",
        description: "Métricas e contagens dos documentos (baseline). Equivalente a `kamelon report`.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ],
  };
});

// --------------------------------------------------------------- Handler + Métricas

import { record } from "./metrics.js";

async function handleTool(request) {
  const { name, arguments: args } = request.params;

  if (!motor) {
    motor = loadMotor();
    if (!motor) {
      return {
        content: [{ type: "text", text: `❌ Não foi possível carregar o motor Kamelon.` }],
        isError: true,
      };
    }
  }

  const { docs } = motor;

  try {
    switch (name) {
      case "status": {
        const { meta, log } = docs.readers.readSession(docsDir);
        const plan = docs.readers.readPlan(docsDir);
        const { lines } = docs.readers.readContext(docsDir);

        return {
          content: [
            {
              type: "text",
              text: [
                `**Fase:** ${meta.phase || "desconhecida"}`,
                `**Etapa Ativa:** ${meta.activeStep || "—"}`,
                `**Última Ação:** ${meta.lastAction || "—"}`,
                `**Contexto:** ${lines ?? "—"} linhas`,
                `**Plano:** ${plan.stages.length} etapa(s) — ${plan.counts.done} [x] · ${plan.counts.ready} [~] · ${plan.counts.pending} [ ]`,
                log.present ? `**Log:** ${log.entries.length} entrada(s)` : "**Log:** ausente",
              ].join("\n"),
            },
          ],
        };
      }

      case "context": {
        const stageQuery = args?.stage ?? "";
        if (!stageQuery) {
          return {
            content: [{ type: "text", text: "❌ Informe stage (número ou parte do nome)" }],
            isError: true,
          };
        }

        const result = docs.context?.buildContext
          ? docs.context.buildContext(docsDir, stageQuery)
          : null;
        if (!result || !result.ok) {
          // Fallback: procura manual
          const plan = docs.readers.readPlan(docsDir);
          const stage = plan.stages.find(
            (s) => s.id === stageQuery || s.title?.toLowerCase().includes(stageQuery.toLowerCase()),
          );
          if (!stage) {
            const available = plan.stages.map((s) => `  ${s.id}: ${s.title || "—"}`).join("\n");
            return {
              content: [{ type: "text", text: `❌ Etapa "${stageQuery}" não encontrada. Disponíveis:\n${available}` }],
              isError: true,
            };
          }
          return {
            content: [{ type: "text", text: `# Etapa ${stage.id}: ${stage.title}\n**Status:** ${stage.status || "—"}` }],
          };
        }

        if (args?.format === "json") {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { markdown: result.markdown, stats: result.stats },
                  null,
                  2,
                ),
              },
            ],
          };
        }

        return {
          content: [{ type: "text", text: result.markdown }],
        };
      }

      case "report": {
        const docsMeta = docs.readers.readDocsMeta(docsDir);
        const plan = docs.readers.readPlan(docsDir);
        const session = docs.readers.readSession(docsDir);
        const brdInfo = docs.readers.readBrd
          ? docs.readers.readBrd(docsDir, plan.stages)
          : { rfs: { count: 0 }, cross: { cited: 0 } };
        const logMetrics = docs.scanner.logMetrics(session.log);

        const totals = Object.values(docsMeta).reduce(
          (acc, d) => ({ lines: acc.lines + (d.lines ?? 0), chars: acc.chars + (d.chars ?? 0) }),
          { lines: 0, chars: 0 },
        );

        return {
          content: [
            {
              type: "text",
              text: [
                `**Documentos:** ${Object.values(docsMeta).filter((d) => d.present).length}/5 presentes`,
                `**Plano:** ${plan.stages.length} etapa(s) — ${plan.counts.done} [x] · ${plan.counts.ready} [~] · ${plan.counts.pending} [ ]`,
                `**Provas:** ${plan.counts.withProof} · **Aprovadas:** ${plan.counts.approved}`,
                `**RFs:** ${brdInfo.rfs.count} no BRD · ${brdInfo.cross.cited}/${brdInfo.rfs.count} citados`,
                `**Log:** ${logMetrics.entries} entrada(s) · ${logMetrics.firstDate ?? "—"} → ${logMetrics.lastDate ?? "—"}`,
                `**Total:** ${totals.lines} linhas (estimativa)`,
              ].join("\n"),
            },
          ],
        };
      }

      default:
        return {
          content: [{ type: "text", text: `Ferramenta desconhecida: ${name}` }],
          isError: true,
        };
    }
  } catch (e) {
    return {
      content: [{ type: "text", text: `❌ Erro: ${e.message}` }],
      isError: true,
    };
  }
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const result = await handleTool(request);
    record(request.params?.name || "(desconhecida)", !result?.isError);
    return result;
  } catch (e) {
    record(request.params?.name || "(desconhecida)", false);
    return {
      content: [{ type: "text", text: `❌ Erro: ${e.message}` }],
      isError: true,
    };
  }
});

// --------------------------------------------------------------- Transport

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("🦎 Kamelon MCP — servidor iniciado", `docs: ${docsDir}`);