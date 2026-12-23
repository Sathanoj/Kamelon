// @ts-check
/**
 * Servidor MCP do Kamelon — adaptador de leitura.
 *
 * Expõe ferramentas de consulta de estado, contexto e métricas,
 * delegando ao motor instalado no workspace.
 *
 * K-19/E34.
 *
 * Uso:
 *   node packages/mcp/server.js --motor <path>
 *   # ou com a variável KAMELON_MOTOR_DIR
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { record } from "./metrics.js";

// --------------------------------------------------------------- Helpers

/**
 * Importa o motor Kamelon a partir de um diretório.
 * @param {string} motorDir
 * @returns {Promise<{scanner: any, readers: any} | null>}
 */
async function loadMotor(motorDir) {
  try {
    const absDir = motorDir.startsWith("/") ? motorDir : process.cwd() + "/" + motorDir;
    // O motor usa require() (CommonJS). Precisamos usar createRequire.
    const { createRequire } = await import("module");
    const req = createRequire(absDir + "/index.js");
    const docs = req("./lib/core/documents");
    const auditLib = req("./lib/core/audit");
    const contextLib = req("./lib/core/context");
    const stepLib = req("./lib/core/step");
    return { docs, audit: auditLib, context: contextLib, step: stepLib };
  } catch (e) {
    console.error("❌ Erro ao carregar o motor:", e.message);
    return null;
  }
}

/**
 * Resolve o workspace root e docsDir a partir do motorDir.
 * @param {string} motorDir
 * @returns {{wsRoot: string, docsDir: string}}
 */
function resolveDirs(motorDir) {
  const wsRoot = motorDir.endsWith("/Kamelon")
    ? motorDir.replace(/\/Kamelon$/, "")
    : motorDir;
  return { wsRoot, docsDir: wsRoot + "/docs" };
}

// --------------------------------------------------------------- Argumentos

const motorDir = (() => {
  const idx = process.argv.indexOf("--motor");
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return process.env.KAMELON_MOTOR_DIR || process.cwd();
})();

const docsDir = (() => {
  const idx = process.argv.indexOf("--docs");
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return process.env.KAMELON_DOCS_DIR || motorDir + "/docs";
})();

// --------------------------------------------------------------- Servidor

const server = new Server(
  {
    name: "kamelon-mcp",
    version: "0.1.0",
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
        name: "kamelon_status",
        description: "Resumo da sessão atual do Kamelon: fase, etapa ativa, contagem do plano.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "kamelon_context",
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
        name: "kamelon_report",
        description: "Métricas e contagens dos documentos (baseline). Equivalente a `kamelon report`.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ],
  };
});

async function handleTool(request) {
  const { name, arguments: args } = request.params;

  if (!motor) {
    motor = await loadMotor(motorDir);
    if (!motor) {
      return {
        content: [{ type: "text", text: `❌ Não foi possível carregar o motor em: ${motorDir}` }],
        isError: true,
      };
    }
  }

  const { wsRoot } = resolveDirs(motorDir);
  const { docs, context: contextLib, step: stepLib } = motor;

  try {
    switch (name) {
      case "kamelon_status": {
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

      case "kamelon_context": {
        const stageQuery = args?.stage ?? "";
        if (!stageQuery) {
          return {
            content: [{ type: "text", text: "❌ Informe --stage <etapa>" }],
            isError: true,
          };
        }

        const result = contextLib.buildContext(docsDir, stageQuery);
        if (!result.ok) {
          return {
            content: [{ type: "text", text: result.markdown }],
            isError: true,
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

      case "kamelon_report": {
        const docsMeta = docs.readers.readDocsMeta(docsDir);
        const plan = docs.readers.readPlan(docsDir);
        const session = docs.readers.readSession(docsDir);
        const brdInfo = docs.readers.readBrd(docsDir, plan.stages);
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
  const result = await handleTool(request);
  record(request.params?.name || "(desconhecida)", !result?.isError);
  return result;
});

// --------------------------------------------------------------- Transport

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("🦎 Kamelon MCP — servidor iniciado (stdio)", motorDir);