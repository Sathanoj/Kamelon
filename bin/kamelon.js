#!/usr/bin/env node
"use strict";

const { init } = require("../lib/install");
const { validate } = require("../lib/validate");
const { PKG_VERSION } = require("../lib/version");

const HELP = `
🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

Uso:
  kamelon init [dir] [--force] [--dry-run]   Instala o motor em [dir] (default: pasta atual)
  kamelon validate [dir]                     Health-check do motor instalado em [dir] (default: pasta atual)
  kamelon help                               Mostra esta ajuda
  kamelon --version | -v                     Mostra a versão

Exemplos:
  kamelon init
  kamelon init meu-app --force
  kamelon init --dry-run
  kamelon validate
`;

const INIT_HELP = `
Uso: kamelon init [dir] [--force] [--dry-run]

  dir        destino da instalação (default: pasta atual)
  --force    atualiza arquivos do motor que você já modificou
             (nunca remove arquivos seus: skills em .agents/skills/ são preservadas,
             e .vscode/ existente nunca é tocado)
  --dry-run  mostra o que seria feito, sem escrever nada
`;

const VALIDATE_HELP = `
Uso: kamelon validate [dir]

  dir        projeto a validar (default: pasta atual)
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

  switch (command) {
    case "init": {
      const { flags, positional, unknown } = parseArgs(args.slice(1), ["--force", "--dry-run", "--help"]);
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
      const dir = positional[0] || process.cwd();
      const r = await init(dir, { force, dryRun });

      console.log(`🦎 Kamelon ${dryRun ? "(dry-run) " : ""}em: ${r.dest}`);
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
        console.log('\nPróximo passo: abra o OpenCode / Claude Code / Copilot nesta pasta e diga:');
        console.log('  "Inicie o Kamelon"');
      }
      break;
    }

    case "validate": {
      const { positional, unknown, flags } = parseArgs(args.slice(1), ["--help"]);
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
      const dir = positional[0] || process.cwd();
      const r = validate(dir);
      console.log(r.summary);
      for (const e of r.errors) console.log(e);
      console.log(r.ok ? "✅ Motor íntegro para distribuição." : "❌ Problemas encontrados.");
      process.exitCode = r.ok ? 0 : 1;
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
