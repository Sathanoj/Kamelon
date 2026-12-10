"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const JSON_FILES = [
  ".vscode/settings.json",
  ".claude-plugin/marketplace.json",
  ".opencode/opencode.json",
];

const MARKETPLACE_REQUIRED = ["name", "owner", "plugins"];
const PLUGIN_REQUIRED = ["name", "source"];

function collectFiles(dir, name) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      out.push(...collectFiles(p, name));
    } else if (f === name) {
      out.push(p);
    }
  }
  return out;
}

function findMarkdownLinks(text, pattern) {
  const out = [];
  const re = new RegExp(pattern, "g");
  let m;
  while ((m = re.exec(text)) !== null) out.push(m[0]);
  return out;
}

/**
 * Health-check do motor Kamelon instalado em `dir`.
 * 1. AGENTS.md presente.
 * 1b. JSONs de integração existem e parseiam (obrigatórios).
 * 1c. Marketplace Claude válido (schema + plugins existentes).
 * 2. Sequência de protocolos (01 a 04) sem buraco.
 * 3. Marcadores CQ-1..CQ-6 no AGENTS.md.
 * 3b. Checkpoint de versão (K-11): protocolo 04 define, protocolo 02 referencia.
 * 4. Todos os SKILL.md possuem frontmatter (name + description).
 * 5. Referências cruzadas entre protocolos resolvem para arquivos existentes.
 * 6. Referências a templates assets/ resolvem.
 */
function validate(dir) {
  const root = path.resolve(dir);
  const errors = [];
  let checks = 0;
  const check = (ok, label) => {
    checks++;
    if (!ok) errors.push(`[FAIL] ${label}`);
  };

  const agentsDir = path.join(root, ".agents");
  if (!fs.existsSync(agentsDir)) {
    const msg =
      `[FAIL] Motor Kamelon não encontrado em ${root} (sem .agents/).\n` +
      "  Rode 'kamelon init' primeiro, ou passe o diretório correto.";
    return {
      ok: false,
      checks: 1,
      errors: [msg],
      summary: `Health-check Kamelon: 1 verificação, 1 falha.`,
    };
  }

  // 1. AGENTS.md obrigatório
  const agentsMDPath = path.join(root, "AGENTS.md");
  check(fs.existsSync(agentsMDPath), "AGENTS.md presente");

  // 1b. JSONs de integração — OBRIGATÓRIOS
  for (const jf of JSON_FILES) {
    const p = path.join(root, jf);
    check(fs.existsSync(p), `JSON presente: ${jf}`);
    if (fs.existsSync(p)) {
      try {
        JSON.parse(fs.readFileSync(p, "utf8"));
        check(true, `JSON válido: ${jf}`);
      } catch (e) {
        check(false, `JSON inválido: ${jf} (${e.message})`);
      }
    }
  }

  // 1e. Marketplace schema + plugins (se .claude-plugin/marketplace.json existe)
  const mpPath = path.join(root, ".claude-plugin/marketplace.json");
  if (fs.existsSync(mpPath)) {
    try {
      const mp = JSON.parse(fs.readFileSync(mpPath, "utf8"));
      const mpDir = path.dirname(mpPath);
      // Campos obrigatórios
      for (const field of MARKETPLACE_REQUIRED) {
        check(field in mp, `Marketplace: campo obrigatório "${field}" presente`);
      }
      if (mp.owner && !mp.owner.name) {
        check(false, 'Marketplace: owner.name obrigatório');
      }
      if (Array.isArray(mp.plugins)) {
        for (let i = 0; i < mp.plugins.length; i++) {
          const pl = mp.plugins[i];
          for (const field of PLUGIN_REQUIRED) {
            check(field in pl, `Plugin[${i}]: campo obrigatório "${field}" presente`);
          }
          if (pl.source) {
            // pl.source é relativo ao marketplace.json
            const pluginDir = path.resolve(mpDir, pl.source);
            check(fs.existsSync(pluginDir), `Plugin "${pl.name}": source "${pl.source}" existe`);
            const pluginJson = path.join(pluginDir, ".claude-plugin/plugin.json");
            check(fs.existsSync(pluginJson), `Plugin "${pl.name}": ${pluginJson} existe`);
            if (fs.existsSync(pluginJson)) {
              try {
                JSON.parse(fs.readFileSync(pluginJson, "utf8"));
                check(true, `Plugin "${pl.name}": plugin.json válido`);
              } catch {
                check(false, `Plugin "${pl.name}": plugin.json inválido`);
              }
            }
          }
        }
      } else {
        check(false, "Marketplace: plugins deve ser array");
      }
    } catch (e) {
      check(false, `Marketplace: JSON inválido (${e.message})`);
    }
  }

  // 2. Sequência de protocolos (01 a 04) sem buraco
  const protoDirs = fs.readdirSync(path.join(agentsDir, "protocols"))
    .filter(d => /^\d{2}-/.test(d))
    .sort();
  const expected = ["01-", "02-", "03-", "04-"];
  for (const pref of expected) {
    check(protoDirs.some(d => d.startsWith(pref)), `Protocolo ${pref}xx presente`);
  }

  // 3. Marcadores CQ no AGENTS.md
  if (fs.existsSync(agentsMDPath)) {
    const agentsText = fs.readFileSync(agentsMDPath, "utf8");
    for (let i = 1; i <= 6; i++) {
      check(agentsText.includes(`CQ-${i} — `), `CQ-${i} presente no AGENTS.md`);
    }
  }

  // 3.5. Checkpoint de versão (K-11): protocolo 04 define, protocolo 02 referencia
  const p04Path = path.join(agentsDir, "protocols", "04-execution", "SKILL.md");
  if (fs.existsSync(p04Path)) {
    const p04 = fs.readFileSync(p04Path, "utf8");
    check(p04.includes("git rev-parse --is-inside-work-tree"), "Protocolo 04: detecção de repositório git");
    check(p04.includes("git switch -c kamelon/ciclo-"), "Protocolo 04: branch única do ciclo (kamelon/ciclo-*)");
    check(p04.includes("Checkpoint de Versão"), "Protocolo 04: seção de checkpoint por etapa");
    check(p04.includes("autorização explícita"), "Protocolo 04: reversão só com autorização explícita");
    check(p04.includes("feat: etapa N"), "Protocolo 04: commit assistido ao validar a etapa");
  }
  const p02Path = path.join(agentsDir, "protocols", "02-analysis", "SKILL.md");
  if (fs.existsSync(p02Path)) {
    const p02 = fs.readFileSync(p02Path, "utf8");
    check(/checkpoint/i.test(p02) && p02.includes("04-execution"), "Protocolo 02: regra curta de checkpoint (K-11)");
  }

  // 4. Frontmatter dos SKILL.md + 5/6. referências
  const skillFiles = collectFiles(agentsDir, "SKILL.md");
  if (!skillFiles.length) {
    check(false, "Nenhum SKILL.md encontrado em .agents/");
  }
  for (const sf of skillFiles) {
    const rel = path.relative(root, sf);
    const text = fs.readFileSync(sf, "utf8");

    const fm = text.match(/^---\s*\n(.*?)\n---/s);
    if (!fm) {
      check(false, `Sem frontmatter: ${rel}`);
      continue;
    }
    const body = fm[1];
    const hasName = /^name:\s*\S.*$/m.test(body);
    const hasDesc = /^description:\s*\S.*$/m.test(body);
    check(hasName && hasDesc, `Frontmatter ${hasName && hasDesc ? "ok" : "incompleto (name/description)"}: ${rel}`);

    // 3. Referências cruzadas entre protocolos
    for (const full of findMarkdownLinks(text, "\\.agents/protocols/[0-9a-z\\-]+(?:/SKILL\\.md)?")) {
      const target = full.endsWith(".md") ? path.join(root, full) : path.join(root, full, "SKILL.md");
      check(fs.existsSync(target), `Referência quebrada em ${rel}: ${full}`);
    }

    // 4. Referências a templates assets/ (relativas ao diretório do SKILL.md)
    for (const raw of findMarkdownLinks(text, "`?assets/[A-Za-z0-9\\-]+\\.md`?")) {
      const asset = raw.replace(/`/g, "");
      const target = path.join(path.dirname(sf), asset);
      check(fs.existsSync(target), `Template ausente em ${rel}: ${asset}`);
    }
  }

  // 5. claude plugin validate (se disponível e marketplace existe)
  const claudePath = spawnSync("which", ["claude"], { encoding: "utf8" }).stdout.trim();
  if (claudePath && fs.existsSync(mpPath)) {
    try {
      const validateResult = spawnSync(claudePath, ["plugin", "validate", "."], {
        cwd: root,
        encoding: "utf8",
        timeout: 15000,
      });
      check(validateResult.status === 0, `claude plugin validate: ${validateResult.status === 0 ? "ok" : "falhou"}`);
      if (validateResult.status !== 0) {
        errors.push(`[INFO] claude plugin validate stderr: ${validateResult.stderr.trim()}`);
      }
    } catch {
      // Ignora erros de execução
    }
  }

  const ok = errors.length === 0;
  return {
    ok,
    checks,
    errors,
    summary: `Health-check Kamelon: ${checks} verificações, ${errors.length} falha(s).`,
  };
}

module.exports = { validate };