#!/usr/bin/env node
"use strict";

const { init } = require("../lib/install");
const { validate } = require("../lib/validate");
const { PKG_VERSION } = require("../lib/version");

const HELP = `
🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

Uso:
  kamelon init [dir] [--force]   Instala o motor em [dir] (default: pasta atual)
  kamelon validate [dir]         Health-check do motor instalado em [dir] (default: pasta atual)
  kamelon help                   Mostra esta ajuda
  kamelon --version | -v         Mostra a versão

Exemplos:
  kamelon init
  kamelon init meu-app --force
  kamelon validate
`;

function firstPositional(args) {
  return args.find((a) => !a.startsWith("-"));
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || "help";

  switch (command) {
    case "init": {
      const rest = args.slice(1);
      const force = rest.includes("--force");
      const dir = firstPositional(rest) || process.cwd();
      const r = await init(dir, { force });

      console.log(`🦎 Kamelon instalado em: ${r.dest}`);
      if (r.inProgress) {
        console.log("  ⚠ Projeto em andamento — seu código NÃO foi alterado.");
        console.log("    Apenas o motor foi adicionado. Conflitos são pulados com aviso.");
      }
      const printGroup = (title, items) => {
        if (!items.length) return;
        console.log(`  ${title}:`);
        for (const it of items) {
          if (it.kind === "installed") console.log(`    + ${it.label}`);
          else if (it.kind === "conflict") console.log(`    !! conflito (não sobrescrito): ${it.label} — use --force`);
          else if (it.kind === "skipped") console.log(`    = já presente (idêntico): ${it.label}`);
        }
      };
      printGroup("Núcleo (obrigatório)", r.core);
      printGroup("Integrações (OpenCode + Claude Code)", r.integrations);
      if (r.sensitive) {
        if (r.sensitive.kind === "installed" || r.sensitive.kind === "conflict" || r.sensitive.kind === "skipped") {
          printGroup("GitHub Copilot (.vscode)", [r.sensitive]);
        } else {
          console.log("  GitHub Copilot (.vscode): pulada —", r.sensitive.reason);
          console.log("    Para mesclar manualmente, veja 'Integração GitHub Copilot' no README.");
        }
      }

      const missingSource = [...r.core, ...r.integrations, r.sensitive].some(
        (it) => it && it.label && it.label.includes("fonte ausente")
      );
      if (!missingSource) {
        console.log("\nPróximo passo: abra o OpenCode / Claude Code / Copilot nesta pasta e diga:");
        console.log('  "Inicie o Kamelon"');
      } else {
        console.log("\n⚠ Pacote incompleto — alguns arquivos do motor não vieram no pacote.");
      }
      process.exitCode = missingSource ? 1 : 0;
      break;
    }

    case "validate": {
      const dir = firstPositional(args.slice(1)) || process.cwd();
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
      console.log(HELP);
      break;

    case "--version":
    case "-v":
      console.log(`kamelon ${PKG_VERSION}`);
      break;

    default:
      console.error(`❌ Comando desconhecido: ${command}`);
      console.log(HELP);
      process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Erro:", err.message);
  process.exitCode = 1;
});