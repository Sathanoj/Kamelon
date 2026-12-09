"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const PKG = path.resolve(__dirname, "..");
const CLI = path.join(PKG, "bin", "kamelon.js");
const BASH_INSTALL = path.join(PKG, "install.sh");

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "kamelon-test-"));
}

function read(p) {
  return fs.readFileSync(p, "utf8");
}

function cli(args, cwd) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8" });
}

function sh(args, cwd) {
  return spawnSync("bash", [BASH_INSTALL, ...args], { cwd, encoding: "utf8" });
}

const hasBash = process.platform !== "win32";

test("init instala núcleo e integrações em diretório vazio", () => {
  const dest = tmpDir();
  const r = cli(["init", dest], dest);
  assert.equal(r.status, 0, r.stderr);

  assert.ok(fs.existsSync(path.join(dest, "AGENTS.md")));
  assert.ok(fs.existsSync(path.join(dest, ".agents/protocols/01-setup/SKILL.md")));
  assert.ok(fs.existsSync(path.join(dest, ".opencode/opencode.json")));
  assert.ok(fs.existsSync(path.join(dest, ".claude-plugin/marketplace.json")));
  assert.ok(fs.existsSync(path.join(dest, ".vscode/settings.json")));
});

test("init é idempotente (segunda execução não altera nada)", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);
  const before = read(path.join(dest, "AGENTS.md"));

  const r = cli(["init", dest], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /já presente e idêntico/);
  assert.equal(read(path.join(dest, "AGENTS.md")), before);
});

test("conflito sem --force não sobrescreve arquivo do motor", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);
  fs.appendFileSync(path.join(dest, "AGENTS.md"), "\n<!-- custom -->\n");

  const r = cli(["init", dest], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /conflito/);
  assert.match(read(path.join(dest, "AGENTS.md")), /custom/);
});

test("--force atualiza arquivo do motor e PRESERVA skills de terceiros", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);

  fs.appendFileSync(path.join(dest, "AGENTS.md"), "\n<!-- custom -->\n");
  const skill = path.join(dest, ".agents/skills/minha-skill/SKILL.md");
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, "---\nname: minha-skill\ndescription: terceiros\n---\n");

  const r = cli(["init", dest, "--force"], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(skill), "skill do usuário foi apagada");
  assert.equal(
    read(path.join(dest, "AGENTS.md")),
    read(path.join(PKG, "AGENTS.md")),
    "arquivo do motor não foi atualizado"
  );
  assert.match(r.stdout, /preservado/);
});

test("nunca toca um .vscode/ existente", () => {
  const dest = tmpDir();
  const settings = path.join(dest, ".vscode/settings.json");
  fs.mkdirSync(path.dirname(settings), { recursive: true });
  fs.writeFileSync(settings, '{"minha":"config"}\n');

  const r = cli(["init", dest, "--force"], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(read(settings), '{"minha":"config"}\n');
  assert.match(r.stdout, /pulada/);
});

test("--dry-run não escreve nada", () => {
  const dest = tmpDir();
  const r = cli(["init", "--dry-run"], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(dest), []);
  assert.match(r.stdout, /dry-run/);
});

test("flag desconhecida falha sem efeitos colaterais", () => {
  const dest = tmpDir();
  const r = cli(["init", "--dry-runz"], dest);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /flag desconhecida/);
  assert.deepEqual(fs.readdirSync(dest), []);
});

test("validate: falha sem motor, aprova instalação", () => {
  const dest = tmpDir();
  assert.equal(cli(["validate", dest], dest).status, 1);
  cli(["init", dest], dest);
  const r = cli(["validate", dest], dest);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /íntegro/);
});

test("install.sh --from instala e preserva skill do usuário", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh([dest, "--from", PKG], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(dest, "AGENTS.md")));

  const skill = path.join(dest, ".agents/skills/outra-skill/SKILL.md");
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, "---\nname: outra-skill\ndescription: terceiros\n---\n");
  fs.appendFileSync(path.join(dest, "AGENTS.md"), "\n<!-- custom -->\n");

  const r2 = sh([dest, "--from", PKG, "--force"], dest);
  assert.equal(r2.status, 0, r2.stderr);
  assert.ok(fs.existsSync(skill), "skill do usuário foi apagada");
  assert.equal(read(path.join(dest, "AGENTS.md")), read(path.join(PKG, "AGENTS.md")));
});

test("install.sh --force sem destino instala na pasta atual (K-02)", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["--force", "--from", PKG], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(dest, "AGENTS.md")), "não instalou na pasta atual");
  assert.ok(!fs.existsSync(path.join(dest, "--force")), "criou um diretório chamado --force");
  assert.ok(!fs.existsSync(path.join(dest, "-f")), "criou um diretório de flag");
});

test("install.sh recusa flag desconhecida sem instalar", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["destino-x", "--turbo", "--from", PKG], dest);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /flag desconhecida/);
  assert.deepEqual(fs.readdirSync(dest), []);
});

test("install.sh --dry-run não escreve", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["--dry-run", "--from", PKG], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(fs.readdirSync(dest), []);
});

test("install.sh recusa --from com --ref (semânticas exclusivas)", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["--from", PKG, "--ref", "v0.0.2"], dest);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /não os dois/);
  assert.deepEqual(fs.readdirSync(dest), []);
});

test("install.sh recusa --ref sem valor", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["--ref"], dest);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--ref exige/);
});

test(
  "install.sh --ref <tag> baixa a versão exata (rede)",
  { skip: !hasBash || process.env.KAMELON_NETWORK_TEST !== "1" },
  () => {
    const dest = tmpDir();
    const r = sh([dest, "--ref", "v0.0.2"], dest);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(dest, "AGENTS.md")));

    // o artefato da tag não tem o workflow de release (veio de .gitattributes da 0.0.2? não:
    // v0.0.2 não tinha .gitattributes) -> aqui garantimos apenas que a versão é a pedida.
    assert.match(r.stdout, /ref: v0\.0\.2/);
  }
);

test("versão: package.json é a fonte única (K-12)", () => {
  const pkg = require("../package.json");
  const { PKG_VERSION } = require("../lib/version");

  assert.equal(PKG_VERSION, pkg.version);
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/, "versão deve ser semver estável (sem sufixo)");
  assert.equal(cli(["--version"], PKG).stdout.trim(), `kamelon ${pkg.version}`);
});

test("CHANGELOG tem entrada para a versão atual", () => {
  const pkg = require("../package.json");
  const changelog = read(path.join(PKG, "CHANGELOG.md"));
  assert.match(changelog, new RegExp(`^## \\[${pkg.version.replace(/\./g, "\\.")}\\]`, "m"));
});

test("licença: Apache-2.0 declarada e LICENSE oficial presente", () => {
  const pkg = require("../package.json");
  assert.equal(pkg.license, "Apache-2.0");

  const lic = read(path.join(PKG, "LICENSE"));
  assert.match(lic, /Apache License\s+Version 2\.0/);
  assert.match(lic, /http:\/\/www\.apache\.org\/licenses\/LICENSE-2\.0/);

  assert.ok(fs.existsSync(path.join(PKG, "NOTICE")), "NOTICE ausente");
});

test("notas do release saem do CHANGELOG (K-19)", () => {
  const { extractVersionSection } = require("../.github/scripts/changelog-notes.js");
  const pkg = require("../package.json");
  const changelog = read(path.join(PKG, "CHANGELOG.md"));

  const section = extractVersionSection(changelog, pkg.version);
  assert.ok(section, "versão atual sem seção no CHANGELOG — release falharia");
  assert.match(section, new RegExp(`^## \\[${pkg.version.replace(/\./g, "\\.")}\\]`));
  assert.match(section, /### Corrigido/);
  assert.ok(!section.includes("## [0.0.1-alpha]"), "vazou a seção da versão anterior");

  assert.equal(extractVersionSection(changelog, "9.9.9"), null);
});
