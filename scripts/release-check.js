#!/usr/bin/env node
"use strict";

/**
 * release-check — gate executável contra "fato duplicado que ninguém atualizou".
 *
 * Verifica, sem intervenção humana:
 *   A. versão única (package.json) refletida em plugin.json, CHANGELOG, README e SESSION
 *   B. descrições de skill no plugin.json iguais ao frontmatter do SKILL.md
 *   C. todo comando da CLI documentado no README (e nenhum comando fantasma)
 *   D. contagens (checks/verificações/pass) não hardcoded em README e skills
 *   E. contrato atual: validate, npm test, pacote sem dev//test//.github//scripts/
 *   F. higiene: whitespace no fim de linha e placeholders em docs que embarcam
 *   G. --network: passos de instalador do CI (--ref antiga, ref inexistente, --from .)
 *
 * Uso:
 *   node scripts/release-check.js             # offline (padrão)
 *   node scripts/release-check.js --network   # inclui downloads de tag
 */

const fs = require("node:fs");
const path = require("node:path");
const cp = require("node:child_process");
const os = require("node:os");

const ROOT = path.resolve(__dirname, "..");
const NETWORK = process.argv.includes("--network");
const TEXT_EXT = new Set([".md", ".js", ".yml", ".json", ".sh", ".ps1"]);

let checks = 0;
const failures = [];
const check = (ok, label, detail = "") => {
  checks++;
  if (!ok) failures.push({ label, detail });
};

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

// ---------------------------------------------------------------- A. versão
const pkg = JSON.parse(read("package.json"));
const V = pkg.version;

const pluginRel = ".claude-plugin/plugins/kamelon/.claude-plugin/plugin.json";
const plugin = JSON.parse(read(pluginRel));
check(plugin.version === V, "plugin.json com a versão do package.json", `${plugin.version} ≠ ${V}`);

const changelog = read("CHANGELOG.md");
check(changelog.includes(`## [${V}]`), "CHANGELOG com seção da versão atual", `falta '## [${V}]'`);

const readme = read("README.md");
const headerVer = readme.match(/<code>v(\d+\.\d+\.\d+)<\/code>/);
check(headerVer && headerVer[1] === V, "README header com a versão atual", headerVer ? headerVer[1] : "não encontrado");

const tars = [...readme.matchAll(/kamelon-(\d+\.\d+\.\d+)\.(?:tar\.gz|zip)/g)].map((m) => m[1]);
check(tars.length > 0, "README com exemplo de release (kamelon-X.tar.gz)");
for (const t of new Set(tars)) check(t === V, "README: exemplo de release na versão atual", t);

const refExamples = [...readme.matchAll(/--ref\s+v(\d+\.\d+\.\d+)/g)].map((m) => m[1]);
for (const r of new Set(refExamples)) check(r === V, "README: exemplo de --ref na versão atual", r);

if (exists("dev/SESSION.md")) {
  const s = read("dev/SESSION.md").match(/Vers[ãa]o do Motor \(package\.json\):\*\*\s*([\d.]+)/);
  check(s && s[1] === V, "SESSION.md da oficina na versão atual", s ? s[1] : "campo não encontrado");
}

// -------------------------------------- H. manifesto do motor-dev (ADT-006)
if (exists("dev/manifest.json")) {
  const manifest = JSON.parse(read("dev/manifest.json"));
  check(Array.isArray(manifest.skills), "dev/manifest.json: skills é array");
  if (Array.isArray(manifest.skills)) {
    for (const skill of manifest.skills) {
      check(typeof skill.name === "string", `dev/manifest.json: skill.name presente em '${skill.name || "(vazio)"}'`);
      check(typeof skill.path === "string", `dev/manifest.json: skill.path presente em '${skill.name || "(vazio)"}'`);
      if (skill.path && exists("dev/" + skill.path)) {
        const text = read("dev/" + skill.path);
        const fm = text.match(/^---\s*\n(.*?)\n---/s);
        check(fm !== null, `dev: skill '${skill.name}' tem SKILL.md com frontmatter`);
        if (fm) {
          const name = fm[1].match(/^name:\s*(.+)$/m);
          const desc = fm[1].match(/^description:\s*(.+)$/m);
          check(name && name[1].trim() === skill.name,
            `dev: manifesto.name '${skill.name}' igual ao frontmatter.name '${name?.[1]?.trim() || "(ausente)"}'`);
          check(desc !== null, `dev: skill '${skill.name}' tem description no frontmatter`);
        }
      } else {
        check(false, `dev: skill '${skill.name}' → arquivo existe em ${"dev/" + skill.path}`);
      }
    }
    // skills no disco que não estão no manifesto
    const diskSkills = [];
    const walkSkills = (dir) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        if (e.isDirectory()) walkSkills(path.join(dir, e.name));
        else if (e.name === "SKILL.md") diskSkills.push(path.join(dir, e.name));
      }
    };
    if (exists("dev/skills")) walkSkills("dev/skills");
    for (const ds of diskSkills) {
      const rel = path.relative("dev/skills", path.dirname(ds));
      check(manifest.skills.some((s) => s.name === rel || s.path === path.relative("dev", ds)),
        `dev: skill em disco '${rel}' está no manifesto`);
    }
  }
}

// ------------------------- I. índice de issues da oficina (K-27/E36)
if (exists("dev/issues/README.md")) {
  const issueIds = (dir) => {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) return [];
    return fs
      .readdirSync(full)
      .filter((f) => /^K-\d+-.*\.md$/.test(f))
      .map((f) => f.match(/^(K-\d+)/)[1]);
  };
  const openIds = [...new Set(issueIds("dev/issues"))];
  const archivedIds = [...new Set(issueIds("dev/issues/_arquivo"))];
  const idx = read("dev/issues/README.md");
  const rows = [...idx.matchAll(/^\|\s*(K-\d+)\s*\|(.*)$/gm)]
    .map((m) => ({
      id: m[1],
      status: (m[2].split("|").map((c) => c.trim()).filter(Boolean).pop() || "").trim(),
    }))
    .filter((r) => r.status.length > 0);
  const closedLike = /arquivada|corrigida|descartada/i;

  for (const r of rows) {
    if (closedLike.test(r.status)) {
      check(archivedIds.includes(r.id), `dev/issues/README: ${r.id} marcada '${r.status}' mas não está em _arquivo/`);
    } else if (!openIds.includes(r.id)) {
      check(false, `dev/issues/README: ${r.id} ativa no índice mas sem arquivo em dev/issues/`);
    }
  }
  for (const id of openIds) {
    const row = rows.find((r) => r.id === id);
    check(
      row && !closedLike.test(row.status),
      `dev/issues/README: issue aberta ${id} com status aberto no índice`,
      row ? `status '${row.status}'` : "ausente do índice"
    );
  }
}

// ------------------------------------------- B. descrições de skill no plugin
const frontmatter = (text) => {
  const m = text.match(/^---\s*\n(.*?)\n---/s);
  if (!m) return null;
  const name = m[1].match(/^name:\s*(.+)$/m);
  const description = m[1].match(/^description:\s*(.+)$/m);
  return { name: name ? name[1].trim() : null, description: description ? description[1].trim() : null };
};

const pluginDir = path.dirname(path.join(ROOT, pluginRel));
for (const skill of plugin.skills || []) {
  const target = path.resolve(pluginDir, skill.source);
  if (!fs.existsSync(target)) {
    check(false, `plugin.json → SKILL.md existente (${skill.name})`, path.relative(ROOT, target));
    continue;
  }
  const fm = frontmatter(fs.readFileSync(target, "utf8"));
  check(fm !== null, `frontmatter presente (${skill.name})`);
  if (!fm) continue;
  check(fm.name === skill.name, `plugin.json: nome igual ao frontmatter (${skill.name})`, `frontmatter: ${fm.name}`);
  check(
    fm.description === skill.description,
    `plugin.json: descrição sincronizada com o SKILL.md (${skill.name})`,
    "frontmatter e plugin.json divergem"
  );
}

// ------------------------------------------------------------- C. CLI × README
const cli = read("bin/kamelon.js");
const helpBlock = (cli.split("Uso:")[1] || "").split("Exemplos:")[0];
const cliCommands = [...new Set([...helpBlock.matchAll(/^\s{2}kamelon ([a-z][a-z-]*)/gm)].map((m) => m[1]))];
check(cliCommands.length > 0, "comandos extraídos da ajuda do CLI");
for (const cmd of cliCommands) {
  check(new RegExp("`kamelon " + cmd + "\\b").test(readme), `README documenta 'kamelon ${cmd}'`);
}
const documented = [...new Set([...readme.matchAll(/^\| `kamelon ([a-z][a-z-]*)/gm)].map((m) => m[1]))];
for (const doc of documented) {
  check(cliCommands.includes(doc), `README não documenta comando inexistente ('${doc}')`);
}

// ------------------------------------- D. nada de contagem hardcoded em prosa
const countPatterns = [
  [/\b\d+\s+verificaç(?:ão|ões)\b/gi, "número de verificações"],
  [/\b\d+\s+checks?\b/gi, "número de checks"],
];
for (const [re, what] of countPatterns) {
  const hit = readme.match(re);
  check(!hit, `README sem ${what} hardcoded`, hit ? `encontrado: "${hit[0]}"` : "");
}

const skillFiles = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) walk(rel);
    else if (e.name === "SKILL.md") skillFiles.push(rel);
  }
};
if (exists("dev/skills")) walk("dev/skills");
for (const sf of skillFiles) {
  const text = read(sf);
  for (const [re, what] of countPatterns) {
    const hit = text.match(re);
    check(!hit, `${sf} sem ${what} hardcoded`, hit ? `encontrado: "${hit[0]}"` : "");
  }
  const pass = text.match(/\b\d+\s+pass\b/gi);
  check(!pass, `${sf} sem contagem de testes hardcoded`, pass ? `encontrado: "${pass[0]}"` : "");
}

// --------------------------------------------------------- E. contrato atual
const run = (cmd, args) => cp.spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", timeout: 120000 });
const validate = run(process.execPath, ["bin/kamelon.js", "validate", "."]);
check(validate.status === 0, "validate do motor", (validate.stdout || validate.stderr || "").trim().split("\n").pop());

const tests = run("npm", ["test"]);
check(tests.status === 0, "npm test", (tests.stdout || "").split("\n").filter((l) => l.startsWith("ℹ fail")).join(""));

try {
  const packed = JSON.parse(cp.execSync("npm pack --dry-run --json", { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const entry = Array.isArray(packed) ? packed[0] : packed;
  const files = (entry.files || []).map((f) => f.path || f.filename || "");
  for (const prefix of ["dev/", "test/", ".github/", "scripts/", "packages/"]) {
    const leaked = files.filter((f) => f.startsWith(prefix));
    check(leaked.length === 0, `pacote npm sem ${prefix}`, leaked.slice(0, 3).join(", "));
  }
  check(files.includes("README.md"), "pacote npm inclui README.md");
  check(files.some((f) => f === "bin/kamelon.js"), "pacote npm inclui a CLI");
  check(
    files.includes("integrations/kamelon.json"),
    "pacote npm inclui integrations/kamelon.json (fonte do 'kamelon render')"
  );
} catch (e) {
  check(false, "npm pack --dry-run executável", e.message.split("\n")[0]);
}

if (cp.spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: ROOT }).status === 0) {
  const attr = cp.spawnSync("git", ["check-attr", "export-ignore", "--", "dev"], { cwd: ROOT, encoding: "utf8" });
  check(/export-ignore:\s*set/.test(attr.stdout || ""), "dev/ com export-ignore no git", (attr.stdout || "").trim());
}

// -------------------------------------- J. schema JSON × config declarativa (K-28/E37)
if (exists("integrations/kamelon.json") && exists("integrations/schema.json")) {
  const config = JSON.parse(read("integrations/kamelon.json"));
  const schema = JSON.parse(read("integrations/schema.json"));
  const allowed = Object.keys(schema.properties.targets.properties);
  for (const key of Object.keys(config.targets || {})) {
    check(allowed.includes(key), `integrations/kamelon.json: target '${key}' definido no schema (${allowed.join(", ")})`);
  }
}

// -------------------------------------- K. render --target all sem colisão (K-28/E37)
(() => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kamelon-gate-render-"));
  try {
    const r = run(process.execPath, ["bin/kamelon.js", "render", "--target", "all", "--out", tmp]);
    check(r.status === 0, "render --target all executa sem erro", r.stderr?.split("\n").slice(-3).join(" "));
    const hasConflict = (r.stdout || "").includes("!! conflito");
    check(!hasConflict, "render --target all sem conflitos", hasConflict ? "encontrado '!! conflito' no stdout" : "");
  } finally {
    // clean up
    try { fs.rmSync(tmp, { recursive: true }); } catch {}
  }
})();

// ------------------------------------------------------------- F. higiene
const shipped = [
  "README.md", "CHANGELOG.md", "AGENTS.md", "CONTRIBUTING.md", "SECURITY.md",
  "CODE_OF_CONDUCT.md", "LICENSE", "NOTICE", "install.sh", "install.ps1",
  "package.json", ".gitattributes",
];
const walkAll = (dir, out = []) => {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) walkAll(rel, out);
    else if (TEXT_EXT.has(path.extname(e.name))) out.push(rel);
  }
  return out;
};
for (const dir of ["bin", "lib", ".agents", ".github", ".opencode", ".claude-plugin", ".vscode"]) {
  if (exists(dir)) walkAll(dir, shipped);
}

for (const rel of shipped) {
  if (!exists(rel)) continue;
  const lines = read(rel).split("\n");
  const dirty = lines.findIndex((l) => l.length > 0 && l !== l.trimEnd());
  check(dirty === -1, `sem whitespace no fim de linha: ${rel}`, dirty === -1 ? "" : `linha ${dirty + 1}`);
}

const productDocs = ["README.md", "CHANGELOG.md", "AGENTS.md", "CONTRIBUTING.md", "SECURITY.md", "CODE_OF_CONDUCT.md"];
for (const rel of productDocs) {
  if (!exists(rel)) continue;
  const hit = read(rel).match(/<!--\s*(preencher|preencha|todo)/i);
  check(!hit, `sem placeholder pendente: ${rel}`, hit ? hit[0] : "");
}

// ------------------------------------------- G. passos de instalador do CI
if (NETWORK) {
  const bashOk = cp.spawnSync("bash", ["-c", "command -v curl"], { cwd: ROOT }).status === 0;
  check(bashOk, "--network requer bash + curl");
  if (bashOk) {
    const dest = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "kamelon-rc-"));
    const old = run("bash", ["install.sh", dest, "--ref", "v0.0.3"]);
    check(old.status === 0, "install.sh --ref v0.0.3 instala", (old.stderr || "").trim().split("\n").pop());
    check(/ref: v0\.0\.3/.test(old.stdout || ""), "install.sh reporta a ref pedida");
    check(fs.existsSync(path.join(dest, "AGENTS.md")), "install.sh --ref: AGENTS.md presente");
    check(fs.existsSync(path.join(dest, ".agents/protocols/01-setup/SKILL.md")), "install.sh --ref: protocolo 01 presente");

    const missing = run("bash", ["install.sh", fs.mkdtempSync(path.join(require("node:os").tmpdir(), "kamelon-rc-")), "--ref", "v9.9.9-inexistente"]);
    check(missing.status !== 0, "--ref inexistente falha (sem fallback para main)");

    const localDest = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "kamelon-rc-"));
    const local = run("bash", ["install.sh", localDest, "--from", "."]);
    check(local.status === 0, "install.sh --from . instala a árvore atual");
    const localValidate = run(process.execPath, ["bin/kamelon.js", "validate", "--motor", localDest]);
    check(localValidate.status === 0, "validate na árvore instalada por --from .");
  }
}

// ------------------------------------------------------------------ saída
const mark = (ok) => (ok ? "✅" : "❌");
console.log(`🦎 Release Check — v${V}${NETWORK ? " (com rede)" : ""}`);
console.log(`   ${checks} verificações, ${failures.length} falha(s).`);
for (const f of failures) console.log(`   ❌ ${f.label}${f.detail ? ` — ${f.detail}` : ""}`);
if (!failures.length) console.log("   ✅ Nenhuma divergência entre arquivos.");
process.exit(failures.length ? 1 : 0);
