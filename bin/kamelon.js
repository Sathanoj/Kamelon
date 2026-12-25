#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { init, installMcp } = require("../lib/install");
const { validate } = require("../lib/validate");
const { PKG_VERSION } = require("../lib/version");
const { read: readManifest, verify, detectUserSkills, write: writeManifest } = require("../lib/manifest");
const docs = require("../lib/core/documents");
const auditLib = require("../lib/core/audit");
const contextLib = require("../lib/core/context");
const stepLib = require("../lib/core/step");

const HELP = `
🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

Uso:
  kamelon init [dir] [--force] [--dry-run]      Cria projeto em [dir] com motor em [dir]/Kamelon/
  kamelon validate [dir] [--motor <path>]       Health-check do motor (default: auto-detecta Kamelon/)
  kamelon doctor [dir] [--motor <path>]         Diagnóstico: versão, integridade, conflitos
  kamelon upgrade [dir] [--to <ver>] [--motor <path>]  Atualiza motor (default: latest)
  kamelon uninstall [dir] [--purge] [--motor <path>]   Remove motor (--purge remove docs/)
  kamelon status [dir] [--motor <path>]         Resumo da sessão atual (auto-detecta Kamelon/)
  kamelon report [dir] [--json]                 Contagens dos docs (baseline de leitura, sem escrever)
  kamelon audit [dir] [--begin|--end] [--stage <s>]  Auditoria Git: snapshot do escopo vs alterações
  kamelon context [dir] --for <etapa> [--json]   Pacote de contexto fatiado (etapa + RFs + ADRs)
  kamelon step submit <etapa> [--proof <texto>]  Registra entrega da etapa como [~]
  kamelon step approve <etapa>                   Aprova etapa como [x] (confirmação interativa)
  kamelon step reject <etapa> --reason <texto>   Reprova etapa, volta para [ ]
  kamelon check-docs [dir] [--motor <path>]     Valida conformidade dos docs/ do projeto
  kamelon cycle archive <nome> [--dry-run]      Arquiva BRD/TRD/PLAN em docs/archive/<data>-<nome>/
  kamelon log rotate [n]                        Move o diário antigo do SESSION para docs/archive/log-<ano>.md
  kamelon render [--target <t>] [--out <dir>]   Gera integrações a partir de integrations/kamelon.json
  kamelon mcp install [--force] [--dry-run]     Instala/configura MCP nos agentes (OpenCode + Claude)
  kamelon mcp status                             Mostra status do MCP (instalado, configs, versão)
  kamelon mcp check                              Diagnóstico do MCP no projeto atual
  kamelon help                                  Mostra esta ajuda
  kamelon --version | -v                        Mostra a versão

Exemplos:
  kamelon init meu-app
  kamelon init meu-app --force
  kamelon init --dry-run
  kamelon validate          # auto-detecta Kamelon/ se existir
  kamelon doctor            # auto-detecta Kamelon/ se existir
  kamelon status            # auto-detecta Kamelon/ se existir
  kamelon upgrade --to latest --motor Kamelon
  kamelon uninstall --motor Kamelon
  kamelon render --target all
  kamelon render --target opencode,claude --out ./dist
`;

const INIT_HELP = `
Uso: kamelon init [dir] [--force] [--dry-run]

  dir        workspace root do projeto (default: pasta atual).
             Cria: <dir>/Kamelon/ (motor) + <dir>/docs/ (produto)
  --force    atualiza arquivos do motor que você já modificou
             (nunca remove arquivos seus: skills em .agents/skills/ são preservadas,
             e .vscode/ existente nunca é tocado)
  --dry-run  mostra o que seria feito, sem escrever nada
`;

const VALIDATE_HELP = `
Uso: kamelon validate [dir] [--motor <path>]

  dir        projeto a validar (default: pasta atual)
  --motor    caminho para o motor (ex.: Kamelon)
`;

/** Separa flags de posicionais, recusando flags desconhecidas. */
function parseArgs(args, allowed) {
  const flags = new Set();
  const positional = [];
  const unknown = [];
  for (const a of args) {
    if (a.startsWith("-")) {
      if (allowed.includes(a)) flags.add(a);
      else unknown.push(a);
    } else {
      positional.push(a);
    }
  }
  return { flags, positional, unknown };
}

function fail(message, helpText) {
  console.error(`❌ ${message}`);
  if (helpText) console.error(helpText.trimEnd());
  process.exitCode = 1;
}

function detectMotorDir(motorPath, positional, cwd) {
  if (motorPath) return motorPath;
  const explicit = positional && positional[0];
  if (explicit) return path.resolve(explicit);
  // Fallback: se existe ./Kamelon/, usa ele como motor (Modo B)
  const sub = path.join(cwd, "Kamelon");
  if (fs.existsSync(path.join(sub, ".agents", ".manifest.json"))) return sub;
  return cwd;
}

const DETAIL_VERB = {
  installed: "+",
  updated: "↻",
  skipped: "=",
  conflict: "!!",
  missing: "✗",
  blocked: "!!",
};

function describeItem(it) {
  const parts = [];
  if (it.added) parts.push(`${it.added} novo(s)`);
  if (it.updated) parts.push(`${it.updated} atualizado(s)`);
  if (it.skipped) parts.push(`${it.skipped} idêntico(s)`);
  if (it.conflicts.length) {
    const shown = it.conflicts.slice(0, 3).join(", ");
    const rest = it.conflicts.length > 3 ? "…" : "";
    parts.push(`${it.conflicts.length} conflito(s): ${shown}${rest}`);
  }
  return parts.join(" · ");
}

function printItem(it) {
  if (it.kind === "missing") {
    console.log(`    ✗ fonte ausente no pacote: ${it.label}`);
    return;
  }
  if (it.kind === "blocked") {
    console.log(`    !! ${it.label}: ${it.blocked}`);
    return;
  }
  const verb = DETAIL_VERB[it.kind];
  if (it.kind === "skipped") {
    console.log(`    ${verb} ${it.label} (já presente e idêntico)`);
  } else if (it.kind === "conflict") {
    console.log(`    ${verb} conflito (não sobrescrito): ${it.label} — ${describeItem(it)} — use --force`);
  } else {
    const detail = describeItem(it);
    console.log(`    ${verb} ${it.label}${detail ? ` (${detail})` : ""}`);
  }
  if (it.preserved) {
    console.log(`      · ${it.preserved} arquivo(s) seu(s) preservado(s) em ${it.label}/`);
  }
}

function printGroup(title, items) {
  if (!items.length) return;
  console.log(`  ${title}:`);
  for (const it of items) printItem(it);
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || "help";

  // Parser global para --motor (flag com valor)
  let motorPath = null;
  const globalArgs = args.slice(1);
  for (let i = 0; i < globalArgs.length; i++) {
    if (globalArgs[i] === "--motor" && i + 1 < globalArgs.length) {
      motorPath = path.resolve(globalArgs[i + 1]);
      globalArgs.splice(i, 2);
      i--;
    }
  }

  switch (command) {
    case "mcp": {
      const sub = globalArgs[0] || "status";
      if (sub === "--help" || sub === "help") {
        console.log("Uso: kamelon mcp status|install|check [--force] [--dry-run]\n\n  status    Mostra status do MCP (instalado, configs, versão)\n  install   Instala/configura MCP nos agentes (OpenCode + Claude)\n  check     Diagnóstico do MCP no projeto atual\n  --force   Sobrescreve configs divergentes\n  --dry-run Mostra o plano sem escrever");
        break;
      }
      switch (sub) {
        case "install": {
          const { flags, unknown } = parseArgs(globalArgs.slice(1), ["--force", "--dry-run", "--help"]);
          if (unknown.length) { fail(`flag desconhecida: ${unknown.join(", ")}`); break; }
          if (flags.has("--help")) {
            console.log("Uso: kamelon mcp install [--force] [--dry-run]\n\n  Instala/configura o adaptador MCP nos agentes\n  (OpenCode global + Claude Code plugin).\n  --force    sobrescreve configs divergentes\n  --dry-run  mostra o plano sem escrever");
            break;
          }
          const force = flags.has("--force");
          const dryRun = flags.has("--dry-run");
          const r = installMcp({ force, dryRun });
          for (const a of r.added) console.log(`  + ${a}`);
          for (const u of r.updated) console.log(`  ↻ ${u}`);
          for (const s of r.skipped) console.log(`  = ${s}`);
          for (const e of r.errors) console.error(`  ❌ ${e}`);
          if (r.errors.length === 0) {
            console.log(`\n✅ MCP instalado. ${r.added.length + r.updated.length} config(s) gerada(s).`);
          } else {
            console.error(`\n⚠ ${r.errors.length} erro(s).`);
          }
          break;
        }
        case "status": {
          // Mostra se o MCP está instalado globalmente
          const home = process.env.HOME || "~";
          const checks = [];
          const opencodeFile = path.join(home, ".config", "opencode", "mcp.json");
          const claudeDir = path.join(home, ".claude", "plugins", "kamelon", ".mcp.json");
          const nodeModules = path.join(home, ".local", "share", "npm", "node_modules", "@kamelonorg", "mcp");
          const npmGlobal = path.join(home, "node_modules", "@kamelonorg", "mcp");
          const pkg = (() => {
            try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "packages", "mcp", "package.json"), "utf8")); } catch {}
            return null;
          })();
          const installedVer = pkg ? pkg.version : null;
          const opencodeOk = fs.existsSync(opencodeFile);
          const claudeOk = fs.existsSync(claudeDir);
          const globalOk = fs.existsSync(nodeModules) || fs.existsSync(npmGlobal);

          console.log("🦎 Kamelon MCP — Status");
          console.log(`   Versão: ${installedVer || "—"}`);
          console.log(`   Instalação global: ${globalOk ? "✅ presente" : "⛔ ausente"}`);
          console.log(`   Config OpenCode: ${opencodeOk ? "✅ " + opencodeFile : "⛔ não encontrada"}`);
          console.log(`   Config Claude: ${claudeOk ? "✅ " + claudeDir : "⛔ não encontrada"}`);
          if (!opencodeOk && !claudeOk) {
            console.log("\n   Nenhuma configuração encontrada. Rode:");
            console.log("     kamelon mcp install");
          }
          break;
        }
        case "check": {
          // Pega o diretório do argumento após "check"
          const targetDir = path.resolve(globalArgs[1] || process.cwd());
          const docsDir = path.join(targetDir, "docs");
          console.log(`🦎 MCP Check — ${targetDir}`);
          const checks = [];
          checks.push(fs.existsSync(docsDir) ? "✅ docs/ presente" : "⛔ docs/ ausente");
          checks.push(fs.existsSync(path.join(targetDir, "Kamelon")) ? "✅ Motor instalado" : "⛔ Motor ausente");
          const opencodeFile = path.join(targetDir, ".opencode", "mcp.json");
          const claudeFile = path.join(targetDir, ".claude-plugin", "plugins", "kamelon", ".mcp.json");
          checks.push(fs.existsSync(opencodeFile) ? `✅ Config OpenCode (${opencodeFile})` : "⛔ .opencode/mcp.json ausente");
          checks.push(fs.existsSync(claudeFile) ? `✅ Config Claude (${claudeFile})` : "⛔ .claude/.../.mcp.json ausente");
          for (const c of checks) console.log(`   ${c}`);
          break;
        }
        default: {
          fail(`subcomando desconhecido: ${sub} (uso: status, install, check)`);
        }
      }
      break;
    }
    case "init": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--force", "--dry-run", "--help"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`, INIT_HELP);
        break;
      }
      if (flags.has("--help")) {
        console.log(INIT_HELP.trimEnd());
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`, INIT_HELP);
        break;
      }

      const force = flags.has("--force");
      const dryRun = flags.has("--dry-run");
      const workspaceRoot = positional[0] ? path.resolve(positional[0]) : process.cwd();
      const motorDir = path.join(workspaceRoot, "Kamelon");

      // Cria docs/ no workspace root
      if (!dryRun) {
        const docsDir = path.join(workspaceRoot, "docs");
        fs.mkdirSync(docsDir, { recursive: true });
      }

      const r = await init(motorDir, { force, dryRun, workspaceRoot });

      // Escreve manifest + version file no workspace root
      if (!dryRun) {
        writeManifest(motorDir, "npm", workspaceRoot);
      }

      console.log(`🦎 Kamelon ${dryRun ? "(dry-run) " : ""}criado em: ${workspaceRoot}`);
      console.log(`   Motor: ${motorDir}`);
      console.log(`   Produto (docs/): ${workspaceRoot}/docs`);
      if (dryRun) console.log("  (dry-run) nada foi escrito no disco.");
      if (r.inProgress) {
        console.log("  ⚠ Projeto em andamento — seu código NÃO foi alterado.");
      }

      printGroup("Núcleo (obrigatório)", r.core);
      printGroup("Integrações (OpenCode + Claude Code)", r.integrations);
      if (r.sensitive) {
        if (r.sensitive.kind === "skipped-by-owner") {
          console.log("  GitHub Copilot (.vscode): pulada —", r.sensitive.reason);
          console.log("    Para mesclar manualmente, veja 'Integração GitHub Copilot' no README.");
        } else {
          printGroup("GitHub Copilot (.vscode)", [r.sensitive]);
        }
      }

      if (r.missing.length) {
        console.error("\n❌ Pacote incompleto — ausentes:", r.missing.join(", "));
        process.exitCode = 1;
      } else if (r.blocked.length) {
        console.error("\n❌ Instalação bloqueada em:", r.blocked.join(", "));
        process.exitCode = 1;
      } else if (r.conflicts.length) {
        console.log("\n⚠ Conflitos não sobrescritos (use --force para atualizar SÓ esses arquivos):");
        for (const c of r.conflicts) console.log(`    ${c.label}: ${c.files.slice(0, 3).join(", ")}`);
      } else if (r.preserved) {
        console.log(`\n✔ ${r.preserved} arquivo(s) seu(s) preservado(s) — nada foi apagado.`);
      }

      if (!dryRun && !r.missing.length && !r.blocked.length) {
        console.log('\nPróximo passo: abra o OpenCode / Claude Code / Copilot na pasta do PRODUTO e diga:');
        console.log('  "Inicie o Kamelon"');
      }
      break;
    }

    case "validate": {
      const { positional, unknown, flags } = parseArgs(globalArgs, ["--help", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`, VALIDATE_HELP);
        break;
      }
      if (flags.has("--help")) {
        console.log(VALIDATE_HELP.trimEnd());
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`, VALIDATE_HELP);
        break;
      }
      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const r = validate(dir);
      console.log(r.summary);
      for (const e of r.errors) console.log(e);
      console.log(r.ok ? "✅ Motor íntegro para distribuição." : "❌ Problemas encontrados.");
      process.exitCode = r.ok ? 0 : 1;
      break;
    }

    case "doctor": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(`Uso: kamelon doctor [dir] [--motor <path>]\n\n  --motor  caminho para o motor (ex.: Kamelon)`);
        break;
      }
      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado ou manifesto ausente em", dir);
        console.error("   Rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }

      console.log(`🦎 Kamelon doctor — ${dir}`);
      console.log(`   Versão instalada: ${manifest.version}`);
      console.log(`   Instalado em:     ${manifest.installedAt ? new Date(manifest.installedAt).toLocaleString() : "?"}`);
      console.log(`   Fonte:            ${manifest.source || "?"}`);

      const vr = verify(dir, manifest);
      if (vr.missing.length) {
        console.log(`   ❌ ${vr.missing.length} arquivo(s) do motor AUSENTE(S):`);
        for (const m of vr.missing) console.log(`       ${m}`);
      }
      if (vr.modified.length) {
        console.log(`   ⚠ ${vr.modified.length} arquivo(s) do motor MODIFICADO(S):`);
        for (const m of vr.modified) console.log(`       ${m}`);
        console.log("   Use 'kamelon upgrade --force' para sobrescrever com a versão original.");
      }

      const userSkills = detectUserSkills(dir, manifest);
      if (userSkills.length) {
        console.log(`   ✔ ${userSkills.length} skill(s) de terceiro preservada(s): ${userSkills.join(", ")}`);
      }

      if (vr.missing.length) {
        process.exitCode = 1;
        console.log("   ❌ Manifesto com arquivos AUSENTES.");
      } else if (vr.modified.length) {
        console.log("   ⚠ Manifesto com arquivos modificados (exit 0 — informativo).");
      } else {
        console.log("   ✅ Manifesto íntegro — todos os arquivos conferem.");
      }
      break;
    }

    case "upgrade": {
      const upgradeArgs = globalArgs;
      // Parser que lida com --to <val> (flag com valor)
      const upgradeFlags = new Set();
      const positional = [];
      let targetVersion = "";
      for (let i = 0; i < upgradeArgs.length; i++) {
        const a = upgradeArgs[i];
        if (a === "--to" && i + 1 < upgradeArgs.length) {
          targetVersion = upgradeArgs[i + 1];
          i++;
        } else if (a.startsWith("-")) {
          upgradeFlags.add(a);
        } else {
          positional.push(a);
        }
      }
      const unknown = [...upgradeFlags].filter((f) => !["--force", "--dry-run", "--help", "--motor"].includes(f));
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (upgradeFlags.has("--help")) {
        console.log(`Uso: kamelon upgrade [dir] [--force] [--dry-run] [--to <ver>] [--motor <path>]\n\n  --to <ver>  versão alvo (default: latest publicada no npm)\n  --force     sobrescreve arquivos modificados do motor\n  --dry-run   mostra o plano sem escrever`);
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado em", dir);
        process.exitCode = 1;
        break;
      }

      const force = upgradeFlags.has("--force");
      const dryRun = upgradeFlags.has("--dry-run");

      if (!targetVersion) {
        // latest do register npm
        const { spawnSync } = require("node:child_process");
        const npmView = spawnSync("npm", ["view", "kamelon", "version"], {
          encoding: "utf8",
          timeout: 10000,
        });
        if (npmView.status !== 0) {
          fail("não foi possível obter a versão latest do npm. Use --to <ver> explícito.");
          break;
        }
        targetVersion = npmView.stdout.trim();
      }

      const currentVersion = manifest.version;

      if (currentVersion === targetVersion) {
        console.log(`✔ Já está na versão ${currentVersion}. Nada a fazer.`);
        break;
      }

      console.log(`🦎 Kamelon upgrade: ${currentVersion} → ${targetVersion}${dryRun ? " (dry-run)" : ""}`);

      // Verificar integridade atual antes
      const vr = verify(dir, manifest);
      if (vr.modified.length && !force) {
        console.log(`   ⚠ ${vr.modified.length} arquivo(s) modificado(s) — serão preservados (use --force para sobrescrever):`);
        for (const m of vr.modified) console.log(`       ${m}`);
      }

      if (dryRun) {
        console.log("   (dry-run) upgrade simulado. Nada foi alterado.");
        break;
      }

      // Download da versão alvo via npm
      const tmpDir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "kamelon-upgrade-"));
      try {
        const npmPack = require("node:child_process").spawnSync("npm", ["pack", `kamelon@${targetVersion}`, "--pack-destination", tmpDir], {
          encoding: "utf8",
          timeout: 30000,
        });
        if (npmPack.status !== 0) {
          fail(`falha ao baixar kamelon@${targetVersion}: ${npmPack.stderr || npmPack.stdout}`);
          break;
        }
        const tgz = fs.readdirSync(tmpDir).find((f) => f.endsWith(".tgz"));
        if (!tgz) { fail("arquivo .tgz não encontrado após npm pack"); break; }

        // Extrair
        require("node:child_process").execSync(`tar -xzf ${path.join(tmpDir, tgz)} -C ${tmpDir}`, { stdio: "pipe" });
        const srcNew = path.join(tmpDir, "package");

        // Aplicar arquivo por arquivo, usando --force do usuário
        const { init: runInstall } = require("../lib/install");
        const r = await runInstall(dir, { force, dryRun });

        console.log(`\n🦎 Upgrade concluído: ${currentVersion} → ${targetVersion}`);
        printGroup("Núcleo", r.core);
        printGroup("Integrações", r.integrations);

        // Re-escrever manifest com a nova versão
        // Detectar workspace root: se motor termina em /Kamelon, pai é workspace
        const wsRoot = dir.endsWith(path.sep + "Kamelon") || dir === "Kamelon"
          ? path.dirname(dir)
          : dir;
        writeManifest(dir, "npm", wsRoot);

        // Arquivos modificados → .kamelon.new/
        if (vr.modified.length) {
          const backupDir = path.join(dir, ".kamelon.new");
          fs.mkdirSync(backupDir, { recursive: true });
          for (const rel of vr.modified) {
            const srcFile = path.join(srcNew, rel);
            const dstFile = path.join(backupDir, rel);
            if (fs.existsSync(srcFile)) {
              fs.mkdirSync(path.dirname(dstFile), { recursive: true });
              fs.copyFileSync(srcFile, dstFile);
            }
          }
          console.log(`   📦 ${vr.modified.length} arquivo(s) da nova versão copiado(s) para .kamelon.new/`);
          console.log("      Revise e mescle manualmente os que desejar.");
        }
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
      break;
    }

    case "uninstall": {
      const { positional, unknown, flags } = parseArgs(globalArgs, ["--purge", "--dry-run", "--help", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(`Uso: kamelon uninstall [dir] [--purge] [--dry-run] [--motor <path>]\n\n  --purge   remove docs/ também\n  --dry-run  mostra o que seria removido sem alterar`);
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado em", dir);
        process.exitCode = 1;
        break;
      }

      const purge = flags.has("--purge");
      const dryRun = flags.has("--dry-run");

      console.log(`🦎 Kamelon uninstall — ${dir}${dryRun ? " (dry-run)" : ""}`);

      const removed = [];
      const preserved = [];

      // Remove arquivos do manifesto (exceto .agents/skills/ do usuário)
      const userSkills = new Set(
        detectUserSkills(dir, manifest).map((s) => `.agents/skills/${s}`)
      );

      for (const rel of Object.keys(manifest.files)) {
        if (userSkills.has(rel)) {
          preserved.push(rel);
          continue;
        }
        const full = path.join(dir, rel);
        if (!fs.existsSync(full)) {
          removed.push(`${rel} (ausente — ignorado)`);
          continue;
        }
        if (dryRun) {
          removed.push(`${rel} (seria removido)`);
        } else {
          fs.rmSync(full, { recursive: true, force: true });
          removed.push(rel);
        }
      }

      // Remove diretórios vazios deixados para trás
      if (!dryRun) {
        for (const rel of Object.keys(manifest.files)) {
          let d = path.dirname(path.join(dir, rel));
          while (d !== dir) {
            try { fs.rmdirSync(d); } catch { break; }
            d = path.dirname(d);
          }
        }
      }

      // Detectar workspace root: se motor termina em /Kamelon, pai é workspace
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;

      // Remove docs/.kamelon-version se não for --purge (no workspace root)
      const versionFile = path.join(wsRoot, "docs/.kamelon-version");
      if (!dryRun && fs.existsSync(versionFile)) {
        if (purge) {
          fs.rmSync(path.join(wsRoot, "docs"), { recursive: true, force: true });
        } else {
          // remove só o version file, deixa docs/ do usuário
          fs.rmSync(versionFile);
          // tenta limpar docs/ se vazio
          try { fs.rmdirSync(path.join(wsRoot, "docs")); } catch {}
        }
      }

      // Remove o manifesto
      if (!dryRun) fs.rmSync(path.join(dir, ".agents/.manifest.json"));

      console.log(`   Removidos: ${removed.length} arquivo(s)`);
      if (preserved.length) console.log(`   Preservados: ${preserved.length} (skills do usuário)`);
      console.log(`   ✔ Motor removido.`);
      if (purge) console.log("   ✔ docs/ removido (--purge).");
      break;
    }

    case "check-docs": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(`Uso: kamelon check-docs [dir] [--motor <path>]\n\n  Valida se os docs/ do projeto seguem os contratos Kamelon (CQ-1 a CQ-6).`);
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const motorDir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(motorDir);
      if (!manifest) {
        console.error("❌ Motor não encontrado — rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }

      // Workspace root: se motor termina em /Kamelon, pai é workspace
      const wsRoot = motorDir.endsWith(path.sep + "Kamelon") ? path.dirname(motorDir) : motorDir;
      const docsDir = path.join(wsRoot, "docs");

      const errors = [];
      const passes = [];
      let checks = 0;
      const check = (ok, label) => {
        checks++;
        (ok ? passes : errors).push(label);
      };

      // 1. docs/ existe
      const docsOk = fs.existsSync(docsDir);
      check(docsOk, "docs/ presente");
      if (!docsOk) {
        console.log(`🦎 Kamelon check-docs — ${docsDir}`);
        console.log(`   ❌ docs/ não encontrado.`);
        console.log(`   Rode 'kamelon init' ou crie a pasta manualmente.`);
        process.exitCode = 1;
        break;
      }

      // 2. Arquivos base obrigatórios — PLAN só a partir do planejamento (K-27)
      const sessionPath = path.join(docsDir, "SESSION.md");
      const planPath = path.join(docsDir, "PLAN.md");
      const brdPath = path.join(docsDir, "BRD.md");
      const trdPath = path.join(docsDir, "TRD.md");
      const readIf = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
      const sessionContent = readIf(sessionPath);
      const planContent = readIf(planPath);

      check(sessionContent !== null, "docs/SESSION.md presente");
      check(fs.existsSync(path.join(docsDir, "CONTEXT.md")), "docs/CONTEXT.md presente");

      // 2b. SESSION.md: Estado Atual válido + Etapa Ativa
      let phase = "";
      if (sessionContent !== null) {
        const validStates = ["ANALYSIS", "PLANNING", "EXECUTION", "DONE", "DEV"];
        const stateMatch = sessionContent.match(/Estado Atual:\s*\*{0,2}\s*(\w+)/i);
        check(stateMatch !== null, "SESSION.md: campo 'Estado Atual' presente");
        if (stateMatch) {
          phase = stateMatch[1].toUpperCase();
          check(validStates.includes(phase), `SESSION.md: Estado Atual '${phase}' válido (${validStates.join(", ")})`);
          if (phase === "EXECUTION") {
            check(
              /Etapa Ativa:\**\s*(`?\d+|—|-)/i.test(sessionContent),
              "SESSION.md: 'Etapa Ativa' presente (fase EXECUTION)",
            );
          }
        }
      }

      // 2c. PLAN/BRD/TRD: exigidos a partir do planejamento (K-09, K-27)
      if (["PLANNING", "EXECUTION", "DONE"].includes(phase)) {
        check(fs.existsSync(planPath), `docs/PLAN.md presente (fase ${phase})`);
        check(fs.existsSync(brdPath), `docs/BRD.md presente (fase ${phase})`);
        check(fs.existsSync(trdPath), `docs/TRD.md presente (fase ${phase})`);
      }

      // 3. Etapas do PLAN.md: status, prova e resultado visível, etapa por etapa (K-09)
      // "—", "-", "..." e "???" contam como não preenchido (template não é entrega)
      const vazio = (v) =>
        v === "" || v.startsWith("<!--") || /^pendente\.?$/i.test(v) || /^[—–-]+$|^\.{2,}$|^\?{2,}$/.test(v);
      const stages = [];
      if (planContent !== null) {
        for (const block of planContent.split(/^### /m).slice(1)) {
          const [titleLine, ...rest] = block.split("\n");
          const body = rest.join("\n");
          stages.push({
            title: titleLine.trim(),
            status: body.match(/\*\*Status:\*\*\s*`?\[(.)\]/)?.[1] ?? null,
            proof: (body.match(/\*\*Prova[^*]*\*\*:?\s*(.*)/)?.[1] ?? "").trim(),
            human: (body.match(/\*\*Validação Humana[^*]*\*\*:?\s*(.*)/)?.[1] ?? "").trim(),
            visible: (body.match(/\*\*Resultado Visível[^*]*\*\*:?\s*(.*)/)?.[1] ?? "").trim(),
          });
        }

        check(stages.length > 0, `PLAN.md: ${stages.length} etapa(s) encontrada(s)`);

        const semStatus = stages.filter((s) => s.status === null);
        check(
          stages.length > 0 && semStatus.length === 0,
          `PLAN.md: toda etapa tem campo Status${semStatus.length ? ` (faltam: ${semStatus.map((s) => s.title).join(", ")})` : ""}`,
        );

        const semProva = stages.filter((s) => ["x", "~"].includes(s.status) && vazio(s.proof));
        check(
          semProva.length === 0,
          `CQ-1 (Prova registrada): etapa [x]/[~] sem Prova preenchida${semProva.length ? ` — ${semProva.map((s) => s.title).join(", ")}` : ""}`,
        );

        // CQ-1 segunda assinatura: [x] exige aceite humano; [~] não pode declarar aceite
        const aceite = (v) => /^\**validada/i.test(v);
        const semAceite = stages.filter((s) => s.status === "x" && !aceite(s.human));
        check(
          semAceite.length === 0,
          `CQ-1 (Dupla Aprovação): etapa [x] sem 'Validação Humana: validada'${semAceite.length ? ` — ${semAceite.map((s) => s.title).join(", ")}` : ""}`,
        );

        const contraditorias = stages.filter((s) => s.status === "~" && aceite(s.human));
        check(
          contraditorias.length === 0,
          `CQ-1 (Dupla Aprovação): etapa [~] declarada validada — deve ser [x]${contraditorias.length ? ` — ${contraditorias.map((s) => s.title).join(", ")}` : ""}`,
        );

        const semVisivel = stages.filter((s) => vazio(s.visible));
        check(
          semVisivel.length === 0,
          `CQ-6 (Resultado Visível): ${stages.length - semVisivel.length}/${stages.length} etapas com campo preenchido${semVisivel.length ? ` — faltam: ${semVisivel.map((s) => s.title).join(", ")}` : ""}`,
        );
      }

      // 3b. Cobertura RF: todo requisito do BRD citado em alguma etapa (K-09)
      const brdContent = readIf(brdPath);
      if (brdContent !== null && planContent !== null) {
        const rfNum = (s) => Number(String(s).replace(/\D/g, ""));
        const citados = new Set((planContent.match(/RF\d+/g) ?? []).map(rfNum));
        // faixas tipo "RF04–07" / "RF04-07" contam todos os ids do intervalo
        for (const m of planContent.matchAll(/RF(\d+)\s*[–—-]\s*(?:RF)?(\d+)/g)) {
          const [a, b] = [Number(m[1]), Number(m[2])];
          if (b > a && b - a < 100) for (let i = a; i <= b; i++) citados.add(i);
        }
        const ids = [...new Set(brdContent.match(/RF\d+/g) ?? [])].sort();
        const faltando = ids.filter((id) => !citados.has(rfNum(id)));
        check(
          faltando.length === 0,
          `Cobertura RF: ${ids.length - faltando.length}/${ids.length} requisito(s) do BRD citados no PLAN${faltando.length ? ` — faltam ${faltando.join(", ")}` : ""}`,
        );
      }

      // 3c. SESSION.md: log append-only, uma linha datada por entrega (K-17/E23)
      const sessionLines = sessionContent === null ? [] : sessionContent.split("\n");
      const logStart = sessionLines.findIndex((l) => /^##\s+Log\s*$/.test(l));
      const logLines = [];
      if (logStart >= 0) {
        for (let i = logStart + 1; i < sessionLines.length; i++) {
          if (/^#{1,6}\s/.test(sessionLines[i])) break;
          if (sessionLines[i].trim()) logLines.push(sessionLines[i].trim());
        }
      }
      if (sessionContent !== null) {
        check(logStart >= 0, "SESSION.md: seção '## Log' presente");
      }
      const logMalformado = logLines.filter((l) => !/^- \d{4}-\d{2}-\d{2}\s*·\s*\S/.test(l));
      check(
        logMalformado.length === 0,
        `Log: toda linha no formato '- AAAA-MM-DD · entrega'${logMalformado.length ? ` — ${logMalformado.length} fora do formato` : ""}`,
      );
      const algumaEntregue = stages.some((s) => ["x", "~"].includes(s.status));
      check(
        !algumaEntregue || logLines.length > 0,
        "Log: etapa entregue registrada no diário do SESSION.md",
      );
      const LIMITE_LOG = 40;
      check(
        logLines.length <= LIMITE_LOG,
        `Log: ${logLines.length}/${LIMITE_LOG} entradas${logLines.length > LIMITE_LOG ? " — rode 'kamelon log rotate'" : ""}`,
      );

      // 3d. CONTEXT.md: teto de 200 linhas (meta 120) e ADRs citados no índice (K-17/E24)
      const contextPath = path.join(docsDir, "CONTEXT.md");
      const contextContent = readIf(contextPath);
      if (contextContent !== null) {
        const linhas = contextContent.replace(/\n+$/, "").split("\n").length;
        check(linhas <= 200, `CONTEXT.md: ${linhas}/200 linhas (meta 120)`);
        const adrDir = path.join(docsDir, "adr");
        if (fs.existsSync(adrDir)) {
          const adrs = fs.readdirSync(adrDir).filter((f) => f.endsWith(".md"));
          const fora = adrs.filter((f) => !contextContent.includes(f));
          check(
            fora.length === 0,
            `ADR: todo arquivo de docs/adr/ aparece no CONTEXT${fora.length ? ` — faltam ${fora.join(", ")}` : ""}`,
          );
        }
      }

      // 4. CQ-4: Anti-Placeholder — nenhum `<!--` órfão em SESSION.md e PLAN.md
      for (const [rf, content] of [["SESSION.md", sessionContent], ["PLAN.md", planContent]]) {
        if (content === null) continue;
        const orphans = content.match(/<!--\s*[^>]*-->/g);
        check(
          !orphans,
          orphans
            ? `CQ-4 (Anti-Placeholder): ${rf} contém ${orphans.length} placeholder(s) não preenchido(s)`
            : `CQ-4 (Anti-Placeholder): ${rf} sem placeholders órfãos`,
        );
      }

      // 5. CQ-5: Anti-Hedging — varredura de padrões proibidos em PLAN.md
      if (planContent !== null) {
        const hedges = ["quando suportado", "se necessário", "ou similar"].filter((p) =>
          planContent.toLowerCase().includes(p),
        );
        check(
          hedges.length === 0,
          hedges.length
            ? `CQ-5 (Anti-Hedging): PLAN.md contém '${hedges.join("', '")}'`
            : "CQ-5 (Anti-Hedging): PLAN.md sem 'quando suportado / se necessário / ou similar'",
        );
      }

      // Resumo
      console.log(`🦎 Kamelon check-docs — ${wsRoot}/docs`);
      console.log(`   ${checks} verificações, ${errors.length} falha(s), ${passes.length} ok.`);
      for (const e of errors) console.log(`   ❌ ${e}`);
      for (const p of passes) console.log(`   ✅ ${p}`);
      if (errors.length) process.exitCode = 1;
      break;
    }

    case "cycle": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--dry-run", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help") || positional[0] !== "archive") {
        console.log(
          `Uso: kamelon cycle archive <nome> [--dry-run] [--motor <path>]\n\n  Arquiva os documentos do ciclo atual em docs/archive/<AAAA-MM-DD>-<nome>/\n  (move BRD.md, TRD.md e PLAN.md; SESSION.md e CONTEXT.md ficam onde estão).\n  Depois disso, o ciclo novo começa pelo Protocolo 02-analysis.`,
        );
        break;
      }
      const nome = positional[1];
      if (!nome || !/^[a-z0-9][a-z0-9-]*$/i.test(nome)) {
        fail("informe um nome de ciclo (letras, números e hífen), ex.: kamelon cycle archive ciclo-2");
        break;
      }

      const dir = detectMotorDir(motorPath, [], process.cwd());
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      const arquivaveis = ["BRD.md", "TRD.md", "PLAN.md"];
      const presentes = arquivaveis.filter((f) => fs.existsSync(path.join(docsDir, f)));
      if (!presentes.length) {
        fail(`nada para arquivar em ${docsDir} (sem BRD.md, TRD.md ou PLAN.md)`);
        break;
      }

      const data = new Date().toISOString().slice(0, 10);
      const destino = path.join(docsDir, "archive", `${data}-${nome}`);
      if (fs.existsSync(destino)) {
        fail(`destino já existe: ${destino}`);
        break;
      }

      if (flags.has("--dry-run")) {
        console.log(`🦎 Kamelon cycle (dry-run) — arquivaria em ${destino}`);
        for (const f of presentes) console.log(`   → ${f}`);
        break;
      }

      fs.mkdirSync(destino, { recursive: true });
      for (const f of presentes) fs.renameSync(path.join(docsDir, f), path.join(destino, f));
      console.log(`🦎 Kamelon cycle — ciclo "${nome}" arquivado`);
      console.log(`   Destino: ${destino}`);
      for (const f of presentes) console.log(`   → ${f}`);
      console.log(`   Próximo passo: Protocolo 02-analysis (novo BRD/TRD) e Protocolo 03-planning (novo PLAN).`);
      break;
    }

    case "log": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--dry-run", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help") || positional[0] !== "rotate") {
        console.log(
          `Uso: kamelon log rotate [n] [--dry-run] [--motor <path>]\n\n  Mantém as últimas n linhas (padrão 40) do "## Log" em docs/SESSION.md\n  e move as mais antigas para docs/archive/log-<ano>.md (append-only, markdown).`,
        );
        break;
      }
      const keep = positional[1] === undefined ? 40 : Number(positional[1]);
      if (!Number.isInteger(keep) || keep < 1) {
        fail("n precisa ser um inteiro >= 1");
        break;
      }

      const dir = detectMotorDir(motorPath, [], process.cwd());
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      const sessionFile = path.join(docsDir, "SESSION.md");
      if (!fs.existsSync(sessionFile)) {
        fail("docs/SESSION.md não encontrado");
        break;
      }

      const sessionInfo = docs.readers.readSession(docsDir);
      if (!sessionInfo.log.present) {
        fail("SESSION.md sem seção '## Log'");
        break;
      }
      const entradas = sessionInfo.log.entries;
      if (entradas.length <= keep) {
        console.log(`🦎 Kamelon log — nada a rotacionar (${entradas.length}/${keep} entradas)`);
        break;
      }

      const movidas = entradas.slice(0, entradas.length - keep);
      const mantidas = entradas.slice(entradas.length - keep);
      const porAno = new Map();
      for (const l of movidas) {
        const ano = l.match(/- (\d{4})-\d{2}-\d{2}/)?.[1] ?? "sem-data";
        if (!porAno.has(ano)) porAno.set(ano, []);
        porAno.get(ano).push(l);
      }

      if (flags.has("--dry-run")) {
        console.log(`🦎 Kamelon log (dry-run) — ${movidas.length} entrada(s) sairiam do SESSION (mantendo ${keep})`);
        for (const [ano, ls] of porAno) console.log(`   → docs/archive/log-${ano}.md (+${ls.length})`);
        break;
      }

      const archiveDir = path.join(wsRoot, "docs/archive");
      fs.mkdirSync(archiveDir, { recursive: true });
      for (const [ano, ls] of porAno) {
        const arquivo = path.join(archiveDir, `log-${ano}.md`);
        if (!fs.existsSync(arquivo)) fs.writeFileSync(arquivo, `# Log arquivado — ${ano}\n\n`);
        fs.appendFileSync(arquivo, `${ls.join("\n")}\n`);
      }

      // Reconstituir o SESSION.md completo (scanner devolve o Log sem edição)
      const full = sessionInfo.fullContent ?? fs.readFileSync(sessionFile, "utf8");
      const linhas = full.split("\n");
      // Usar startLine/endLine do scanner
      const novoLog = mantidas.join("\n");
      const antes = linhas.slice(0, sessionInfo.log.startLine + 1);
      const depois = linhas.slice(sessionInfo.log.endLine);
      fs.writeFileSync(sessionFile, [...antes, "", novoLog, "", ...depois].join("\n"));
      console.log(`🦎 Kamelon log — ${movidas.length} entrada(s) arquivada(s), ${keep} mantida(s) no SESSION`);
      for (const [ano, ls] of porAno) console.log(`   → docs/archive/log-${ano}.md (+${ls.length})`);
      break;
    }

    case "render": {
      // Parse flags com valor (--target, --out) + booleanas
      const renderArgs = [...globalArgs];
      let targetArg = "all";
      let outDir = null;
      for (let i = 0; i < renderArgs.length; i++) {
        if (renderArgs[i] === "--target" && i + 1 < renderArgs.length) {
          targetArg = renderArgs[i + 1];
          renderArgs.splice(i, 2);
          i--;
        } else if (renderArgs[i] === "--out" && i + 1 < renderArgs.length) {
          outDir = renderArgs[i + 1];
          renderArgs.splice(i, 2);
          i--;
        }
      }
      const { flags, positional, unknown } = parseArgs(renderArgs, ["--help", "--dry-run", "--force"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(`Uso: kamelon render [--target <t>] [--out <dir>] [--dry-run] [--force]\n\n  --target  alvo(s) separado(s) por vírgula: opencode,claude,vscode,github,mcp,all (default: all)\n  --out     diretório de saída (default: diretório atual)\n  --dry-run mostra o plano, sem escrever\n  --force   sobrescreve arquivo divergente (sem ele, divergência vira conflito)`);
        break;
      }

      const targets = targetArg.split(",").map((t) => t.trim());
      const dryRun = flags.has("--dry-run");
      const force = flags.has("--force");

      // Lê package.json do motor (onde bin/kamelon.js está)
      const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
      const motorVersion = pkg.version;

      // Carrega a configuração declarativa
      const configPath = path.join(__dirname, "..", "integrations", "kamelon.json");
      if (!fs.existsSync(configPath)) {
        fail(`integrations/kamelon.json não encontrado`);
        break;
      }
      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      config.motor.version = motorVersion;

      // Determina workspace root
      const wsRoot = outDir ? path.resolve(outDir) : process.cwd();

      const validTargets = ["opencode", "claude", "vscode", "github", "mcp", "all"];
      for (const t of targets) {
        if (!validTargets.includes(t)) {
          fail(`target inválido: ${t} (válidos: ${validTargets.join(", ")})`);
          return;
        }
      }

      const toRender = targets.includes("all") ? ["opencode", "claude", "vscode", "github", "mcp"] : targets;
      const summary = { added: 0, updated: 0, skipped: 0, conflicts: 0 };
      let planned = 0;

      // Estado por arquivo: + novo · ↻ atualizado · = idêntico · !! conflito (sem --force)
      const writeTarget = (outPath, content) => {
        const rel = path.relative(wsRoot, outPath) || outPath;
        if (dryRun) {
          planned++;
          console.log(`  [dry-run] ${rel}`);
          return;
        }
        if (fs.existsSync(outPath)) {
          if (fs.readFileSync(outPath, "utf8") === content) {
            summary.skipped++;
            console.log(`  = ${rel} (idêntico)`);
            return;
          }
          if (!force) {
            summary.conflicts++;
            console.log(`  !! conflito: ${rel} — use --force para atualizar`);
            return;
          }
          fs.writeFileSync(outPath, content);
          summary.updated++;
          console.log(`  ↻ ${rel} (atualizado)`);
          return;
        }
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, content);
        summary.added++;
        console.log(`  + ${rel}`);
      };

      for (const t of toRender) {
        const tc = config.targets[t];
        if (!tc || tc.enabled === false) continue;

        switch (t) {
          case "opencode": {
            const content = JSON.stringify(
              {
                $schema: tc.schema,
                skills: [".agents/protocols"],
              },
              null,
              2
            );
            writeTarget(path.join(wsRoot, tc.output), content);
            break;
          }
          case "claude": {
            // marketplace.json
            const marketplace = {
              name: config.motor.name,
              owner: { name: "Kamelon" },
              description: "Marketplace local do Motor Kamelon — protocolos de engenharia para desenvolvimento com IA",
              plugins: [
                {
                  name: config.motor.name,
                  source: "./plugins/kamelon",
                },
              ],
            };
            writeTarget(path.join(wsRoot, tc.marketplaceOutput), JSON.stringify(marketplace, null, 2));

            // plugin.json
            const skills = config.protocols.map((p) => ({
              name: p.name,
              description: p.description,
              source: `../../../../${p.source}`,
            }));
            const plugin = {
              name: tc.pluginName,
              version: motorVersion,
              description: config.motor.description,
              skills,
            };
            writeTarget(path.join(wsRoot, tc.pluginOutput), JSON.stringify(plugin, null, 2));
            break;
          }
          case "vscode": {
            // Sensível: .vscode/ do projeto é inviolável (pasta ou arquivo)
            if (!dryRun && fs.existsSync(path.join(wsRoot, ".vscode"))) {
              summary.skipped++;
              console.log("  = .vscode/settings.json (pulada: .vscode/ já existe — respeitamos sua config)");
              break;
            }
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
            writeTarget(path.join(wsRoot, tc.output), content);
            break;
          }
          case "github": {
            // Gera .github/instructions/*.instructions.md a partir dos protocolos
            for (const p of config.protocols) {
              const content = `# ${p.name}\n\n${p.description}\n\n---\n\nSource: ${p.source}\n`;
              const fileName = `${p.id}-${p.name}.instructions.md`;
              writeTarget(path.join(wsRoot, tc.outputDir, fileName), content);
            }
            break;
          }
          case "mcp": {
            // Gera dois arquivos NOVOS sem tocar no plugin.json do Claude:
            // 1. .mcp.json na raiz do plugin (Claude Code lê automaticamente)
            // 2. .opencode/mcp.json (OpenCode V2)
            const mcpServers = {
              [tc.opencodeMcpName || "kamelon"]: {
                command: "npx",
                args: ["-y", tc.npmPackage],
              },
            };
            writeTarget(path.join(wsRoot, tc.claudeMcpOutput), JSON.stringify(mcpServers, null, 2));

            const opencodeConfig = {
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
            writeTarget(path.join(wsRoot, tc.opencodeMcpOutput), JSON.stringify(opencodeConfig, null, 2));
            break;
          }
        }
      }

      if (dryRun) {
        console.log(`  → ${planned} arquivo(s) planejado(s) — dry-run, nada foi escrito`);
      } else {
        console.log(
          `  → ${summary.added} novo(s) · ${summary.updated} atualizado(s) · ${summary.skipped} idêntico(s) · ${summary.conflicts} conflito(s)`
        );
      }
      break;
    }

    case "report": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--motor", "--json"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(
          [
            "Uso: kamelon report [dir] [--motor <path>] [--json]",
            "",
            "  Contagem só de leitura dos documentos do projeto (K-19/E29 — baseline).",
            "  Linhas e caracteres são ESTIMATIVA, nunca contagem de tokens.",
            "",
            "  dir      projeto a medir (default: pasta atual)",
            "  --motor  caminho para o motor (ex.: Kamelon)",
            "  --json   imprime o mesmo relatório em JSON",
          ].join("\n"),
        );
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado — rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      if (!fs.existsSync(docsDir)) {
        console.error(`❌ docs/ não encontrado em ${wsRoot}`);
        process.exitCode = 1;
        break;
      }

      // Só leitura: nada aqui escreve em disco.
      const docsMeta = docs.readers.readDocsMeta(docsDir);
      const plan = docs.readers.readPlan(docsDir);
      const session = docs.readers.readSession(docsDir);
      const brdInfo = docs.readers.readBrd(docsDir, plan.stages);

      const placeholders =
        [session.fullContent, plan.fullContent].filter((c) => c !== null)
          .reduce((n, c) => n + docs.scanner.countPlaceholders(c ?? ""), 0);

      const totals = Object.values(docsMeta).reduce(
        (acc, d) => ({ lines: acc.lines + (d.lines ?? 0), chars: acc.chars + (d.chars ?? 0) }),
        { lines: 0, chars: 0 },
      );
      const logMetrics = docs.scanner.logMetrics(session.log);

      if (flags.has("--json")) {
        console.log(
          JSON.stringify(
            {
              workspace: wsRoot,
              docs: docsMeta,
              plan: { stages: plan.stages.length, status: plan.counts, proofs: plan.counts.withProof, approved: plan.counts.approved },
              placeholders,
              requirements: { inBrd: brdInfo.rfs.count, citedInPlan: brdInfo.cross.cited, missing: brdInfo.cross.missing },
              references: brdInfo.cross.pairs,
              log: logMetrics,
              totals: { lines: totals.lines, chars: totals.chars, unit: "estimate" },
            },
            null,
            2,
          ),
        );
        break;
      }

      const docNames = ["BRD.md", "TRD.md", "PLAN.md", "SESSION.md", "CONTEXT.md"];
      console.log(`🦎 Kamelon report — ${docsDir}`);
      console.log("");
      console.log("  Documentos");
      for (const name of docNames) {
        const d = docsMeta[name];
        if (d.present) console.log(`    ${name.padEnd(12)} ${String(d.lines).padStart(4)} linhas (estimativa)`);
        else console.log(`    ${name.padEnd(12)}    — (ausente)`);
      }
      console.log("");
      console.log("  Plano");
      console.log(`    Etapas:              ${plan.stages.length}`);
      console.log(`      ${plan.counts.done} [x] · ${plan.counts.ready} [~] · ${plan.counts.pending} [ ]`);
      console.log(`    Provas registradas:  ${plan.counts.withProof}`);
      console.log(`    Aprovadas:           ${plan.counts.approved}`);
      console.log(`    Placeholders:        ${placeholders}`);
      console.log("");
      console.log("  Rastreabilidade");
      console.log(`    Requisitos no BRD:   ${brdInfo.rfs.count}`);
      console.log(
        `    Citados no PLAN:     ${brdInfo.cross.cited}/${brdInfo.rfs.count}${brdInfo.cross.missing.length ? ` (faltam: ${brdInfo.cross.missing.join(", ")})` : ""}`,
      );
      console.log(`    Vínculos etapa→RF:   ${brdInfo.cross.pairs}`);
      console.log("");
      console.log("  Log do SESSION");
      if (!session.log.present) {
        console.log("    seção '## Log' ausente — intervalo entre aprovações indisponível");
      } else {
        console.log(`    Entradas:            ${logMetrics.entries}`);
        console.log(
          `    Período:             ${logMetrics.firstDate ?? "—"} → ${logMetrics.lastDate ?? "—"}${
            logMetrics.spanDays !== null ? ` (${logMetrics.spanDays} dia(s))` : ""
          }`,
        );
        console.log(
          `    Entre aprovações:    ${
            logMetrics.daysBetweenApprovals
              ? `média ${logMetrics.daysBetweenApprovals.avg} dia(s) · máx ${logMetrics.daysBetweenApprovals.max} dia(s) (${logMetrics.approvalEvents} evento(s))`
              : "indisponível (menos de 2 aprovações datadas)"
          }`,
        );
      }
      console.log("");
      console.log(`  Tamanho total: ${totals.lines} linhas · ${totals.chars} caracteres (estimativa — não é contagem de tokens)`);
      console.log("  Nenhum arquivo foi alterado.");
      break;
    }

    case "audit": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--begin", "--end", "--motor", "--stage"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(
          [
            "Uso: kamelon audit [dir] [--begin] [--end] [--stage <s>] [--motor <path>]",
            "",
            "  Auditoria Git: compara as alterações reais com o escopo da etapa.",
            "",
            "  --begin    tira a fotografia do estado atual (início da etapa)",
            "  --end      compara o estado atual com a fotografia (fim da etapa)",
            "  --stage    nome ou número da etapa (default: lê Etapa Ativa do SESSION)",
            "  dir        projeto a auditar (default: pasta atual)",
            "  --motor    caminho para o motor (ex.: Kamelon)",
            "",
            "Sem --begin nem --end: consulta o snapshot existente se houver.",
            "",
            "Código de saída:",
            "  0 — dentro do escopo (ou PARTIAL por falta de dados)",
            "  1 — arquivo(s) fora do escopo ou erro fatal",
          ].join("\n"),
        );
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado — rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      if (!fs.existsSync(docsDir)) {
        console.error(`❌ docs/ não encontrado em ${wsRoot}`);
        process.exitCode = 1;
        break;
      }

      const stage = flags.has("--stage") ? positional.slice(1).join(" ") : undefined;
      const result = auditLib.audit(wsRoot, docsDir, {
        begin: flags.has("--begin"),
        end: flags.has("--end"),
        stage,
      });

      const snap = result.snap && "files" in result.snap ? result.snap : null;
      console.log(`🦎 Kamelon audit — ${docsDir}`);
      console.log(`   Status:    ${result.status}`);
      console.log(`   Escopo:    ${result.scope_validation}`);
      if (result.reason) console.log(`   Razão:     ${result.reason}`);
      console.log(`   Antes:     ${result.before} arquivo(s) no snapshot`);
      console.log(`   Depois:    ${result.after} arquivo(s) agora`);
      if (result.changes.created.length) console.log(`   Criados:   ${result.changes.created.length} — ${result.changes.created.slice(0, 5).join(", ")}${result.changes.created.length > 5 ? "…" : ""}`);
      if (result.changes.modified.length) console.log(`   Modificados: ${result.changes.modified.length} — ${result.changes.modified.slice(0, 5).join(", ")}${result.changes.modified.length > 5 ? "…" : ""}`);
      if (result.changes.deleted.length) console.log(`   Deletados: ${result.changes.deleted.length} — ${result.changes.deleted.slice(0, 5).join(", ")}${result.changes.deleted.length > 5 ? "…" : ""}`);
      if (result.changes.outOfScope.length) {
        console.log(`   🚫 Fora do escopo: ${result.changes.outOfScope.length} arquivo(s)`);
        for (const o of result.changes.outOfScope.slice(0, 10)) {
          console.log(`      ${o.action}: ${o.file}`);
        }
        if (result.changes.outOfScope.length > 10) console.log(`      … e mais ${result.changes.outOfScope.length - 10}`);
      }

      if (result.scope_validation === "OUT_OF_SCOPE") process.exitCode = 1;
      break;
    }

    case "context": {
      // Extrair --for MANUALMENTE antes do parseArgs (porque --for leva valor)
      const ctxArgs = [...globalArgs];
      const forIdx = ctxArgs.indexOf("--for");
      const stageQuery = forIdx >= 0 && forIdx + 1 < ctxArgs.length ? ctxArgs[forIdx + 1] : "";
      if (forIdx >= 0) ctxArgs.splice(forIdx, 2);
      // --json e --motor e --help ficam
      const { flags, positional, unknown } = parseArgs(ctxArgs, ["--help", "--motor", "--json"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(
          [
            "Uso: kamelon context [dir] --for <etapa> [--json] [--motor <path>]",
            "",
            "  Monta pacote de contexto fatiado para a etapa especificada.",
            "  Inclui: corpo da etapa, requisitos relacionados (BRD), ADRs referenciados e estado da sessão.",
            "  Exclui etapas não relacionadas.",
            "",
            "  --for <etapa>  número (\"3\") ou substring do título da etapa",
            "  --json         imprime o pacote em JSON",
            "  dir            projeto (default: pasta atual)",
            "  --motor        caminho para o motor (ex.: Kamelon)",
          ].join("\n"),
        );
        break;
      }
      if (!stageQuery) {
        fail("informe a etapa com --for <etapa> (número ou parte do nome)");
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }

      const dir = detectMotorDir(motorPath, positional, process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado — rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      if (!fs.existsSync(docsDir)) {
        console.error(`❌ docs/ não encontrado em ${wsRoot}`);
        process.exitCode = 1;
        break;
      }

      const result = contextLib.buildContext(docsDir, stageQuery);
      if (!result.ok) {
        console.log(result.markdown);
        process.exitCode = 1;
        break;
      }

      if (flags.has("--json")) {
        console.log(JSON.stringify({ ok: true, markdown: result.markdown, stats: result.stats }, null, 2));
        break;
      }

      console.log(result.markdown);
      console.log(`---`);
      console.log(`📦 ${result.stats.lines} linhas · ${result.stats.chars} caracteres`);
      console.log(`   ${result.stats.includesRequirements} requisito(s) · ${result.stats.includesAdrs} ADR(s)`);
      break;
    }

    case "step": {
      // Extrair flags que levam valor ANTES do parseArgs
      const stepArgsPre = [...globalArgs];
      let proofText = "";
      const proofIdx = stepArgsPre.indexOf("--proof");
      if (proofIdx >= 0 && proofIdx + 1 < stepArgsPre.length) {
        proofText = stepArgsPre[proofIdx + 1];
        stepArgsPre.splice(proofIdx, 2);
      }
      let reasonText = "";
      const reasonIdx = stepArgsPre.indexOf("--reason");
      if (reasonIdx >= 0 && reasonIdx + 1 < stepArgsPre.length) {
        reasonText = stepArgsPre[reasonIdx + 1];
        stepArgsPre.splice(reasonIdx, 2);
      }
      const { flags, positional, unknown } = parseArgs(stepArgsPre, ["--help", "--motor", "--force", "--yes"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }

      const sub = (positional[0] || "").toLowerCase();
      if (!["submit", "approve", "reject"].includes(sub)) {
        console.log(
          [
            "Uso: kamelon step submit <etapa> [--proof <texto>]",
            "     kamelon step approve <etapa>",
            "     kamelon step reject <etapa> --reason <texto>",
            "",
            "  submit   registra a prova e marca etapa como [~] Entrega pronta",
            "  approve  aprova a etapa como [x] (confirmação interativa)",
            "  reject   reprova a etapa, registra motivo e volta para [ ]",
            "",
            "  etapa    número (\"3\") ou parte do nome da etapa",
            "  --proof  texto da prova (opcional no submit)",
            "  --reason motivo obrigatório no reject",
            "",
            "  Todas as operações detectam conflito (DOCUMENT_WRITE_CONFLICT)",
            "  se o PLAN.md foi editado externamente desde a leitura.",
          ].join("\n"),
        );
        break;
      }

      const stageQuery = positional[1] ?? "";
      if (!stageQuery) {
        fail(`informe a etapa: kamelon step ${sub} <etapa>`);
        break;
      }

      const dir = detectMotorDir(motorPath, [], process.cwd());
      const manifest = readManifest(dir);
      if (!manifest) {
        console.error("❌ Motor não encontrado — rode 'kamelon init' primeiro.");
        process.exitCode = 1;
        break;
      }
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");
      if (!fs.existsSync(docsDir)) {
        console.error(`❌ docs/ não encontrado em ${wsRoot}`);
        process.exitCode = 1;
        break;
      }

      if (sub === "submit") {
        if (!proofText) {
          fail("informe a prova com --proof <texto>");
          break;
        }
        const result = stepLib.submit(docsDir, wsRoot, stageQuery, { proof: proofText, force: flags.has("--force") });
        if (!result.ok) {
          console.error(`❌ ${result.error}`);
          process.exitCode = 1;
          break;
        }
        console.log(result.message);
        if (result.planHash) console.log(`   Hash do plano: ${result.planHash}`);
      } else if (sub === "approve") {
        // Confirmação interativa (D6)
        const interactive = !flags.has("--yes");
        if (interactive && !process.stdin.isTTY) {
          // Não-TTY: exige --yes
          fail("confirmação interativa requer terminal. Use --yes para aprovar sem confirmação.");
          process.exitCode = 1;
          break;
        }
        if (interactive) {
          const readline = require("node:readline");
          const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
          const answer = await new Promise((resolve) => {
            rl.question(`❓ Aprovar etapa "${stageQuery}" como [x]? (s/N) `, resolve);
          });
          rl.close();
          if (!answer.toLowerCase().startsWith("s")) {
            console.log("❌ Aprovação cancelada.");
            process.exitCode = 1;
            break;
          }
        }

        const result = stepLib.approve(docsDir, wsRoot, stageQuery, { interactive: false });
        if (!result.ok) {
          console.error(`❌ ${result.error}`);
          process.exitCode = 1;
          break;
        }
        console.log(result.message);
        if (result.planHash) console.log(`   Hash do plano: ${result.planHash}`);
      } else if (sub === "reject") {
        if (!reasonText) {
          fail("informe o motivo com --reason <texto>");
          break;
        }
        const result = stepLib.reject(docsDir, wsRoot, stageQuery, { reason: reasonText });
        if (!result.ok) {
          console.error(`❌ ${result.error}`);
          process.exitCode = 1;
          break;
        }
        console.log(result.message);
      }
      break;
    }

    case "status": {
      const { flags, positional, unknown } = parseArgs(globalArgs, ["--help", "--motor"]);
      if (unknown.length) {
        fail(`flag desconhecida: ${unknown.join(", ")}`);
        break;
      }
      if (flags.has("--help")) {
        console.log(`Uso: kamelon status [dir] [--motor <path>]\n\n  --motor  caminho para o motor (ex.: Kamelon)`);
        break;
      }
      if (positional.length > 1) {
        fail(`esperado no máximo 1 diretório, recebi ${positional.length}`);
        break;
      }
      const dir = detectMotorDir(motorPath, positional, process.cwd());

      const manifest = readManifest(dir);
      if (!manifest) {
        console.log("🦎 Kamelon status — motor não encontrado neste diretório.");
        process.exitCode = 1;
        break;
      }

      // Detectar workspace root: se motor termina em /Kamelon, pai é workspace
      const wsRoot = dir.endsWith(path.sep + "Kamelon") ? path.dirname(dir) : dir;
      const docsDir = path.join(wsRoot, "docs");

      console.log(`🦎 Kamelon status — ${dir}`);
      console.log(`   Versão:  ${manifest.version}`);
      console.log(`   Motor:   ${manifest.installedAt ? "instalado" : "desconhecido"}`);

      // docs/SESSION.md (no workspace root)
      const sessionFile = path.join(docsDir, "SESSION.md");
      if (fs.existsSync(sessionFile)) {
        const ses = docs.readers.readSession(docsDir);
        const corta = (v, n = 72) => (v && v.length > n ? `${v.slice(0, n - 1)}…` : v ?? "");
        const fase = ses.meta.phase || "desconhecida";
        const etapa = ses.meta.activeStep;
        console.log(`   Sessão:  ${fase}${etapa && etapa !== "—" ? ` · etapa ${etapa}` : ""}`);
        if (ses.meta.lastAction && ses.meta.lastAction !== "—") console.log(`   Última:  ${corta(ses.meta.lastAction)}`);
        if (ses.meta.lastProof && ses.meta.lastProof !== "—") console.log(`   Prova:   ${corta(ses.meta.lastProof)}`);
      } else {
        console.log("   Sessão:  nenhuma sessão ativa (docs/SESSION.md não encontrado)");
      }

      // docs/CONTEXT.md
      const ctx = docs.readers.readContext(docsDir);
      if (ctx.lines !== null) {
        console.log(`   Contexto: ${ctx.lines} linha(s)${ctx.adrCount ? ` · ${ctx.adrCount} ADR(s) em docs/adr/` : ""}`);
      }

      // docs/PLAN.md
      const docPlan = docs.readers.readPlan(docsDir);
      const planFile = path.join(docsDir, "PLAN.md");
      if (docPlan.fullContent !== null) {
        console.log(`   Plano:   ${docPlan.stages.length} etapa(s) — ${docPlan.counts.done} [x] · ${docPlan.counts.ready} [~] · ${docPlan.counts.pending} [ ]`);
      } else {
        console.log("   Plano:   nenhum plano (docs/PLAN.md não encontrado)");
      }

      // Integridade
      const vr = verify(dir, manifest);
      if (vr.modified.length) {
        console.log(`   ⚠ ${vr.modified.length} arquivo(s) do motor modificado(s)`);
      }
      if (vr.missing.length) {
        console.log(`   ❌ ${vr.missing.length} arquivo(s) do motor ausente(s)`);
      }
      break;
    }

    case "help":
    case "--help":
    case "-h":
      console.log(HELP.trimEnd());
      break;

    case "--version":
    case "-v":
      console.log(`kamelon ${PKG_VERSION}`);
      break;

    default:
      fail(`comando desconhecido: ${command}`, HELP);
  }
}

main().catch((err) => {
  console.error("Erro:", err.message);
  process.exitCode = 1;
});