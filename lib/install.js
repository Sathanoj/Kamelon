"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

// Raiz do pacote instalado (lib/ -> ..)
const PKG_ROOT = path.resolve(__dirname, "..");

// Motor — núcleo obrigatório (Modo A — embutido).
const CORE = ["AGENTS.md", ".agents"];
// Integrações são geradas via `kamelon render` a partir de integrations/kamelon.json
// Nomes que o Kamelon considera "dele" (para detectar projeto em andamento).
const OWN_NAMES = new Set([".git", "AGENTS.md", ".agents", ".claude-plugin", ".opencode", ".vscode"]);

/**
 * Gera as integrações no destino usando a config declarativa.
 * Retorna relatório por target.
 * @param {string} dest diretório do motor (ex.: /caminho/para/Kamelon)
 * @param {{force?:boolean, dryRun?:boolean, workspaceRoot?:string}} options
 */
function renderIntegrations(dest, { force = false, dryRun = false, workspaceRoot = null } = {}) {
  const configPath = path.join(PKG_ROOT, "integrations", "kamelon.json");
  if (!fs.existsSync(configPath)) return { missing: ["integrations/kamelon.json"] };

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, "package.json"), "utf8"));
  config.motor.version = pkg.version;

  const vscodeCheckDir = workspaceRoot ? path.resolve(workspaceRoot) : dest;

  const results = {
    opencode: { added: 0, updated: 0, skipped: 0, conflicts: [] },
    claude: { added: 0, updated: 0, skipped: 0, conflicts: [] },
    vscode: { added: 0, updated: 0, skipped: 0, conflicts: [] },
    github: { added: 0, updated: 0, skipped: 0, conflicts: [] },
  };

  // Helper para escrever arquivo com lógica force/skip
  function writeFile(outPath, content, label, target) {
    const r = results[target];
    if (fs.existsSync(outPath)) {
      if (fs.readFileSync(outPath, "utf8") === content) {
        r.skipped++;
        return;
      }
      if (force) {
        if (!dryRun) fs.writeFileSync(outPath, content);
        r.updated++;
        return;
      }
      r.conflicts.push(label);
      return;
    }
    if (!dryRun) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, content);
    }
    r.added++;
  }

  // 1) OpenCode
  if (config.targets?.opencode?.enabled) {
    const tc = config.targets.opencode;
    const content = JSON.stringify({ $schema: tc.schema, skills: [".agents/protocols"] }, null, 2);
    const outPath = path.join(dest, tc.output);
    writeFile(outPath, content, tc.output, "opencode");
  }

  // 2) Claude Code - marketplace.json + plugin.json
  if (config.targets?.claude?.enabled) {
    const tc = config.targets.claude;
    const marketplace = {
      name: config.motor.name,
      owner: { name: "Kamelon" },
      description: "Marketplace local do Motor Kamelon — protocolos de engenharia para desenvolvimento com IA",
      plugins: [{ name: config.motor.name, source: "./plugins/kamelon" }],
    };
    const mPath = path.join(dest, tc.marketplaceOutput);
    writeFile(mPath, JSON.stringify(marketplace, null, 2), tc.marketplaceOutput, "claude");

    const skills = config.protocols.map((p) => ({
      name: p.name,
      description: p.description,
      source: `../../../../${p.source}`,
    }));
    const plugin = {
      name: tc.pluginName,
      version: config.motor.version,
      description: config.motor.description,
      skills,
    };
    const pPath = path.join(dest, tc.pluginOutput);
    writeFile(pPath, JSON.stringify(plugin, null, 2), tc.pluginOutput, "claude");
  }

  // 3) VS Code (sensível - só se não existe .vscode/ no workspaceRoot)
  if (config.targets?.vscode?.enabled) {
    const tc = config.targets.vscode;
    if (fs.existsSync(path.join(vscodeCheckDir, ".vscode"))) {
      results.vscode.skipped++;
    } else {
      const content = JSON.stringify(
        {
          "chat.useAgentsMdFile": true,
          "chat.useNestedAgentsMdFiles": false,
          "chat.agentSkillsLocations": {
            ".agents/protocols": true,
            ".agents/skills": true,
          },
          "files.eol": "auto",
        },
        null,
        2
      );
      const outPath = path.join(dest, tc.output);
      writeFile(outPath, content, tc.output, "vscode");
    }
  }

  // 4) GitHub Instructions
  if (config.targets?.github?.enabled) {
    const tc = config.targets.github;
    const outDir = path.join(dest, tc.outputDir);
    if (!dryRun) fs.mkdirSync(outDir, { recursive: true });
    for (const p of config.protocols) {
      const content = `# ${p.name}\n\n${p.description}\n\n---\n\nSource: ${p.source}\n`;
      const fileName = `${p.id}-${p.name}.instructions.md`;
      const outPath = path.join(outDir, fileName);
      if (!dryRun) fs.writeFileSync(outPath, content);
      results.github.added++;
    }
  }

  return results;
}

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
 * @param {string} dir destino (pasta do motor)
 * @param {{force?:boolean, dryRun?:boolean, workspaceRoot?:string}} options
 */
async function init(dir, { force = false, dryRun = false, workspaceRoot = null } = {}) {
  const dest = path.resolve(dir);

  const report = {
    dest,
    dryRun,
    inProgress: false,
    core: [],
    integrations: [],
    sensitive: null,
  };

  // Para verificação de .vscode/, usa workspaceRoot se fornecido (K-07 subpasta)
  const vscodeCheckDir = workspaceRoot ? path.resolve(workspaceRoot) : dest;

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

  // Integrações geradas via render (substitui OWN_INTEGRATIONS + SENSITIVE estáticos)
  const r = renderIntegrations(dest, { force, dryRun, workspaceRoot });
  if (r.missing) {
    report.missing.push(...r.missing);
  } else {
    for (const [label, res] of Object.entries(r)) {
      const kind = res.conflicts.length ? "conflict" : res.added ? "installed" : "skipped";
      report.integrations.push({
        label,
        kind,
        added: res.added,
        updated: res.updated,
        skipped: res.skipped,
        conflicts: res.conflicts,
        preserved: 0,
      });
    }
  }

  // Sensível (.vscode) - mantém o aviso para o usuário
  if (fs.existsSync(path.join(vscodeCheckDir, ".vscode"))) {
    report.sensitive = {
      kind: "skipped-by-owner",
      label: ".vscode/settings.json",
      reason: "o projeto já tem .vscode/ — respeitamos sua configuração",
    };
  } else {
    report.sensitive = { kind: "skipped", label: ".vscode/settings.json" };
  }

  const all = [...report.core, ...report.integrations, report.sensitive].filter(Boolean);
  report.missing = all.filter((it) => it.kind === "missing").map((it) => it.label);
  report.blocked = all.filter((it) => it.kind === "blocked").map((it) => it.label);
  report.conflicts = all
    .filter((it) => it.kind === "conflict")
    .map((it) => ({ label: it.label, files: it.conflicts }));
  report.preserved = all.reduce((n, it) => n + (it.preserved || 0), 0);

  return report;
}

/**
 * Instala o adaptador MCP @kamelonorg/mcp para o usuário atual.
 *
 * Gera configs para OpenCode e Claude Code nos diretórios globais:
 *   - ~/.config/opencode/ (OpenCode global)
 *   - ~/.claude/plugins/ (Claude Code plugins)
 *
 * @param {{force?:boolean, dryRun?:boolean}} options
 * @returns {{added:string[], updated:string[], skipped:string[], errors:string[]}}
 */
function installMcp({ force = false, dryRun = false } = {}) {
  const report = { added: [], updated: [], skipped: [], errors: [] };
  const configPath = path.join(PKG_ROOT, "integrations", "kamelon.json");
  if (!fs.existsSync(configPath)) {
    report.errors.push("integrations/kamelon.json não encontrado");
    return report;
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const tc = config.targets?.mcp;
  if (!tc?.enabled) {
    report.errors.push("target mcp não está habilitado em integrations/kamelon.json");
    return report;
  }

  const home = os.homedir ? os.homedir() : process.env.HOME || "~";

  // OpenCode global (~/.config/opencode/)
  const opencodeGlobalDir = path.join(home, ".config", "opencode");
  if (fs.existsSync(opencodeGlobalDir)) {
    const opencodeFilePath = path.join(opencodeGlobalDir, "mcp.json");
    const server = {
      mcp: {
        servers: {
          [tc.opencodeMcpName || "kamelon"]: {
            type: "local",
            command: ["npx", "-y", tc.npmPackage],
            protocol: "legacy",
          },
        },
      },
    };
    writeMcpFile(opencodeFilePath, server, report, "opencode-global", force, dryRun);
  }

  // Claude Code global (~/.claude/plugins/kamelon/)
  const claudePluginsDir = path.join(home, ".claude", "plugins");
  if (fs.existsSync(claudePluginsDir) || force) {
    const claudePluginDir = path.join(claudePluginsDir, "kamelon");
    const claudeMcpPath = path.join(claudePluginDir, ".mcp.json");
    const server = {
      [tc.opencodeMcpName || "kamelon"]: {
        command: "npx",
        args: ["-y", tc.npmPackage],
      },
    };
    if (!dryRun) fs.mkdirSync(claudePluginDir, { recursive: true });
    writeMcpFile(claudeMcpPath, server, report, "claude-plugin", force, dryRun);
  }

  return report;
}

function writeMcpFile(filePath, content, report, label, force, dryRun) {
  if (fs.existsSync(filePath)) {
    const current = fs.readFileSync(filePath, "utf8");
    const newContent = JSON.stringify(content, null, 2);
    if (current === newContent) {
      report.skipped.push(label);
      return;
    }
    if (!force) {
      report.errors.push(`${label}: ${filePath} já existe e difere (use --force)`);
      return;
    }
    if (!dryRun) fs.writeFileSync(filePath, newContent);
    report.updated.push(label);
    return;
  }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2));
  }
  report.added.push(label);
}

module.exports = { init, installItem, installMcp, renderIntegrations, PKG_ROOT };
