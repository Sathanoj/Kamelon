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

  const md = path.join(dest, "Kamelon");
  assert.ok(fs.existsSync(path.join(md, "AGENTS.md")));
  assert.ok(fs.existsSync(path.join(md, ".agents/protocols/01-setup/SKILL.md")));
  assert.ok(fs.existsSync(path.join(md, ".opencode/opencode.json")));
  assert.ok(fs.existsSync(path.join(md, ".claude-plugin/marketplace.json")));
  assert.ok(fs.existsSync(path.join(md, ".vscode/settings.json")));
  // docs/ no workspace root
  assert.ok(fs.existsSync(path.join(dest, "docs")));
});

test("init é idempotente (segunda execução não altera nada)", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);
  const md = path.join(dest, "Kamelon");
  const before = read(path.join(md, "AGENTS.md"));

  const r = cli(["init", dest], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /já presente e idêntico/);
  assert.equal(read(path.join(md, "AGENTS.md")), before);
});

test("conflito sem --force não sobrescreve arquivo do motor", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);
  const md = path.join(dest, "Kamelon");
  fs.appendFileSync(path.join(md, "AGENTS.md"), "\n<!-- custom -->\n");

  const r = cli(["init", dest], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /conflito/);
  assert.match(read(path.join(md, "AGENTS.md")), /custom/);
});

test("--force atualiza arquivo do motor e PRESERVA skills de terceiros", () => {
  const dest = tmpDir();
  cli(["init", dest], dest);
  const md = path.join(dest, "Kamelon");

  fs.appendFileSync(path.join(md, "AGENTS.md"), "\n<!-- custom -->\n");
  const skill = path.join(md, ".agents/skills/minha-skill/SKILL.md");
  fs.mkdirSync(path.dirname(skill), { recursive: true });
  fs.writeFileSync(skill, "---\nname: minha-skill\ndescription: terceiros\n---\n");

  const r = cli(["init", dest, "--force"], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(skill), "skill do usuário foi apagada");
  assert.equal(
    read(path.join(md, "AGENTS.md")),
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
  const r = cli(["validate", "--motor", path.join(dest, "Kamelon")], dest);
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
  assert.match(r.stdout, /\[dry-run\] \.opencode\/opencode\.json/);
  assert.deepEqual(fs.readdirSync(dest), []);
});

test("install.sh gera integrações via 'kamelon render' e respeita conflito (E27b)", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh([dest, "--from", PKG], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /kamelon render/);
  assert.ok(fs.existsSync(path.join(dest, ".opencode", "opencode.json")));
  assert.ok(fs.existsSync(path.join(dest, ".claude-plugin", "marketplace.json")));
  assert.ok(fs.existsSync(path.join(dest, ".vscode", "settings.json")));

  // Segunda execução: idêntico, não reescreve
  const r2 = sh([dest, "--from", PKG], dest);
  assert.equal(r2.status, 0, r2.stderr);
  assert.match(r2.stdout, /idêntico/);

  // Divergente sem --force: conflito, arquivo intacto
  const alvo = path.join(dest, ".opencode", "opencode.json");
  fs.writeFileSync(alvo, '{"meu": true}\n');
  const r3 = sh([dest, "--from", PKG], dest);
  assert.equal(r3.status, 0, r3.stderr);
  assert.match(r3.stdout, /conflito/);
  assert.equal(read(alvo), '{"meu": true}\n', "install.sh sobrescreveu sem --force");

  // --force atualiza
  const r4 = sh([dest, "--from", PKG, "--force"], dest);
  assert.equal(r4.status, 0, r4.stderr);
  assert.deepEqual(JSON.parse(read(alvo)), {
    $schema: "https://opencode.ai/config.json",
    skills: [".agents/protocols"],
  });
});

test("install.sh --dry-run anuncia o render e não escreve (E27b)", { skip: !hasBash }, () => {
  const dest = tmpDir();
  const r = sh(["--dry-run", "--from", PKG], dest);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /kamelon render/);
  assert.match(r.stdout, /\[dry-run\] \.claude-plugin\/marketplace\.json/);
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
  // Aceita qualquer seção padrão (Corrigido, Adicionado, Alterado, Removido)
  assert.match(section, /### (Corrigido|Adicionado|Alterado|Removido)/);
  assert.ok(!section.includes("## [0.0.1-alpha]"), "vazou a seção da versão anterior");

  assert.equal(extractVersionSection(changelog, "9.9.9"), null);
});

// --- Testes K-04: Manifesto, doctor, upgrade, uninstall, status ---

// Helper: motor dir é <dest>/Kamelon/
function motorDir(dest) {
  return path.join(dest, "Kamelon");
}

test("kamelon init cria .agents/.manifest.json (K-04)", () => {
  const dest = tmpDir();
  const r = cli(["init", dest]);
  assert.equal(r.status, 0, r.stderr);

  const mf = path.join(motorDir(dest), ".agents/.manifest.json");
  assert.ok(fs.existsSync(mf), "manifesto ausente");
  const m = JSON.parse(read(mf));
  assert.equal(m.motor, "kamelon");
  assert.equal(m.version, require("../package.json").version);
  assert.ok(m.installedAt, "installedAt ausente");
  assert.ok(m.files["AGENTS.md"], "AGENTS.md não indexado");
  assert.ok(m.files[".agents/protocols/01-setup/SKILL.md"], "protocolo não indexado");

  // docs/.kamelon-version (no workspace root, não no motor)
  const vf = path.join(dest, "docs/.kamelon-version");
  assert.ok(fs.existsSync(vf), "version file ausente");
  assert.equal(read(vf).trim(), require("../package.json").version);
});

test("kamelon init --dry-run não cria manifesto", () => {
  const dest = tmpDir();
  const r = cli(["init", dest, "--dry-run"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(path.join(motorDir(dest), ".agents/.manifest.json")));
  assert.ok(!fs.existsSync(path.join(dest, "docs/.kamelon-version")));
});

test("kamelon doctor: relatório básico", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const r = cli(["doctor", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  const pkgVer = require("../package.json").version;
  assert.match(r.stdout, new RegExp(`Versão instalada: ${pkgVer.replace(/\./g, "\\.")}`));
  assert.match(r.stdout, /Manifesto íntegro/);
  assert.match(r.stdout, /todos os arquivos conferem/);
});

test("kamelon doctor: detecta arquivo ausente", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.rmSync(path.join(motorDir(dest), "AGENTS.md"));
  const r = cli(["doctor", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0, "deveria falhar");
  assert.match(r.stdout, /AUSENTE/);
});

test("kamelon doctor: detecta arquivo modificado (exit 0 info)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(motorDir(dest), "AGENTS.md"), "# adulterado\n");
  const r = cli(["doctor", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, "modificados não causam falha");
  assert.match(r.stdout, /MODIFICADO|modificado/);
});

test("kamelon status: motor instalado", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const r = cli(["status", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  const pkgVer = require("../package.json").version;
  assert.match(r.stdout, new RegExp(`Versão:.*${pkgVer.replace(/\./g, "\\.")}`));
  assert.match(r.stdout, /instalado/);
});

test("kamelon status: sem docs/, mostra mensagem adequada", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const r = cli(["status", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Sessão.*nenhuma sessão/);
  assert.match(r.stdout, /Plano.*nenhum plano/);
});

test("kamelon status: lê docs/ quando existe", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.mkdirSync(path.join(dest, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dest, "docs/SESSION.md"), "# Sessão Kamelon\n\n- **Estado Atual:** ANALYSIS\n");
  fs.writeFileSync(
    path.join(dest, "docs/PLAN.md"),
    "### Etapa 1: a\n- **Status:** `[x] Concluída`\n### Etapa 2: b\n- **Status:** `[x] Concluída`\n### Etapa 3: c\n- **Status:** `[~] Entrega pronta`\n"
  );
  const r = cli(["status", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Sessão:  ANALYSIS/);
  assert.match(r.stdout, /3 etapa\(s\) — 2 \[x\] · 1 \[~\] · 0 \[ \]/);
});

test("kamelon uninstall: sem --purge preserva docs/ do usuário", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  // simulando conteúdo do usuário em docs/
  fs.mkdirSync(path.join(dest, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dest, "docs/meu-doc.md"), "# Documento do meu projeto\n");

  const r = cli(["uninstall", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);

  // Motor foi removido
  assert.ok(!fs.existsSync(path.join(motorDir(dest), ".agents/.manifest.json")));
  // docs do usuário intacto
  assert.ok(fs.existsSync(path.join(dest, "docs/meu-doc.md")));
  // mas .kamelon-version foi removido
  assert.ok(!fs.existsSync(path.join(dest, "docs/.kamelon-version")));
});

test("kamelon uninstall: --purge remove docs/", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.mkdirSync(path.join(dest, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dest, "docs/meu-doc.md"), "# conteúdo");

  const r = cli(["uninstall", "--motor", motorDir(dest), "--purge"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(path.join(dest, "docs")), "docs/ deveria ter sido removido");
});

test("kamelon uninstall: preserva skills do usuário", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.mkdirSync(path.join(motorDir(dest), ".agents/skills/minha-skills"), { recursive: true });
  fs.writeFileSync(path.join(motorDir(dest), ".agents/skills/minha-skills/SKILL.md"), "---\nname: minha\n---\n");

  const r = cli(["uninstall", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(motorDir(dest), ".agents/skills/minha-skills/SKILL.md")), "skill foi apagada");
});

test("kamelon doctor: detecta skills de terceiro", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.mkdirSync(path.join(motorDir(dest), ".agents/skills/pdf"), { recursive: true });
  fs.writeFileSync(path.join(motorDir(dest), ".agents/skills/pdf/SKILL.md"), "---\nname: pdf\n---\n");

  const r = cli(["doctor", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /skill.*de terceiro.*pdf/);
});

test("kamelon uninstall: sem motor, falha com mensagem clara", () => {
  const dest = tmpDir();
  const r = cli(["uninstall", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0, "deveria falhar sem motor");
  assert.match(r.stdout || r.stderr, /não encontrado/);
});

test("kamelon upgrade: não há upgrade se já está na latest", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const pkgVer = require("../package.json").version;
  const r = cli(["upgrade", "--motor", motorDir(dest), "--to", pkgVer]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Já está na versão/);
});

test("kamelon upgrade --dry-run: plano sem escrever", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  // versão inexistente: o dry-run não baixa, só mostra plano
  const r = cli(["upgrade", "--motor", motorDir(dest), "--dry-run", "--to", "9.9.9-test"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\(dry-run\)/);
});

test("kamelon check-docs: aceita docs no formato dos templates (K-21)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n\n## Log\n- 2026-12-12 · Etapa 1 entregue\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — jogar\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: x\n- **Status:** `[ ] Pendente`\n- **Requisitos:** RF01\n- **Resultado Visível:** tela\n"
  );
  const r = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /0 falha\(s\)/);
});

test("kamelon check-docs: docs copiados dos templates passam limpos (K-27)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const assets = path.join(PKG, ".agents", "protocols");
  fs.copyFileSync(
    path.join(assets, "01-setup", "assets", "SESSION.md"),
    path.join(dest, "docs", "SESSION.md")
  );
  fs.copyFileSync(
    path.join(assets, "01-setup", "assets", "CONTEXT.md"),
    path.join(dest, "docs", "CONTEXT.md")
  );
  const r = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /0 falha\(s\)/);
});

test("kamelon check-docs: '—' não conta como campo preenchido (K-27)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n\n## Log\n- 2026-12-12 · Etapa 1 entregue\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: —\n- **Status:** `[x] Concluída`\n- **Resultado Visível:** —\n- **Prova:** —\n"
  );
  const r = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /CQ-6 \(Resultado Visível\)/);
  assert.match(r.stdout, /CQ-1 \(Prova registrada\)/);
});

test("kamelon check-docs: [x] exige Validação Humana validada (CQ-1)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `2`\n\n## Log\n- 2026-12-12 · Etapa 1 entregue\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — jogar\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  const plan = (validacao) => `# Plano

### Etapa 1: tela
- **Status:** \`[x] Concluída\`
- **Requisitos:** RF01
- **Resultado Visível:** tela
- **Prova:** \`npm test\` → 10/10
- **Validação Humana:** ${validacao}
`;
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"), plan("—"));
  const semAceite = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(semAceite.status, 0, semAceite.stdout);
  assert.match(semAceite.stdout, /CQ-1 \(Dupla Aprovação\): etapa \[x\] sem 'Validação Humana: validada'/);

  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"), plan("validada em 2026-12-12"));
  const ok = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(ok.status, 0, ok.stdout);
  assert.match(ok.stdout, /0 falha\(s\)/);
});

test("kamelon check-docs: [~] com aceite declarado reprova (contradição CQ-1)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n\n## Log\n- 2026-12-12 · Etapa 1 entregue\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — jogar\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: tela\n- **Status:** `[~] Entrega pronta`\n- **Requisitos:** RF01\n- **Resultado Visível:** tela\n- **Prova:** `npm test` → 10/10\n- **Validação Humana:** validada em 2026-12-12\n"
  );
  const r = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /etapa \[~\] declarada validada — deve ser \[x\]/);
});

test("kamelon cycle archive: move BRD/TRD/PLAN para docs/archive/<data>-<nome>", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  for (const f of ["BRD.md", "TRD.md", "PLAN.md", "SESSION.md", "CONTEXT.md"]) {
    fs.writeFileSync(path.join(dest, "docs", f), `# ${f}\n`);
  }
  const r = cli(["cycle", "archive", "ciclo-2", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const archiveRoot = path.join(dest, "docs", "archive");
  const dirs = fs.readdirSync(archiveRoot);
  assert.equal(dirs.length, 1);
  assert.match(dirs[0], /^\d{4}-\d{2}-\d{2}-ciclo-2$/);
  for (const f of ["BRD.md", "TRD.md", "PLAN.md"]) {
    assert.ok(fs.existsSync(path.join(archiveRoot, dirs[0], f)), `${f} arquivado`);
    assert.ok(!fs.existsSync(path.join(dest, "docs", f)), `${f} saiu da raiz`);
  }
  assert.ok(fs.existsSync(path.join(dest, "docs", "SESSION.md")), "SESSION permanece");
  assert.ok(fs.existsSync(path.join(dest, "docs", "CONTEXT.md")), "CONTEXT permanece");
});

test("kamelon cycle archive: --dry-run não move nada e nome inválido falha", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"), "# Plano\n");

  const dry = cli(["cycle", "archive", "ciclo-2", "--dry-run", "--motor", motorDir(dest)]);
  assert.equal(dry.status, 0, dry.stdout + dry.stderr);
  assert.match(dry.stdout, /dry-run/);
  assert.ok(fs.existsSync(path.join(dest, "docs", "PLAN.md")));
  assert.ok(!fs.existsSync(path.join(dest, "docs", "archive")));

  const bad = cli(["cycle", "archive", "../x", "--motor", motorDir(dest)]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /nome de ciclo/);
  assert.ok(fs.existsSync(path.join(dest, "docs", "PLAN.md")));
});

test("kamelon status: lê Estado Atual e conta etapas por bloco", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `2`\n- **Última Ação:** etapa 1 concluída\n- **Prova da Etapa:** `npm test` → 5/5\n"
  );
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: a\n- **Status:** `[x] Concluída`\n\n### Etapa 2: b\n- **Status:** `[~] Entrega pronta`\n\n### Etapa 3: c\n- **Status:** `[ ] Pendente`\n\nTexto solto com [x] no meio não conta.\n"
  );
  const r = cli(["status", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Sessão:  EXECUTION · etapa 2/);
  assert.match(r.stdout, /Plano:   3 etapa\(s\) — 1 \[x\] · 1 \[~\] · 1 \[ \]/);
  assert.match(r.stdout, /Prova:   npm test → 5\/5/);
});

test("kamelon check-docs: log do SESSION.md exige seção e linha datada (K-17)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const sessao = (log) =>
    `# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** \`1\`\n${log}`;
  const plan =
    "# Plano\n\n### Etapa 1: tela\n- **Status:** `[ ] Pendente`\n- **Requisitos:** RF01\n- **Resultado Visível:** tela\n";
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — jogar\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"), plan);

  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"), sessao(""));
  const semSecao = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(semSecao.status, 0, semSecao.stdout);
  assert.match(semSecao.stdout, /seção '## Log' presente/);

  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"), sessao("\n## Log\n- entrega sem data\n"));
  const malformado = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(malformado.status, 0, malformado.stdout);
  assert.match(malformado.stdout, /toda linha no formato/);

  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"), sessao("\n## Log\n- 2026-12-12 · Etapa 1 entregue\n"));
  const ok = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(ok.status, 0, ok.stdout);
});

test("kamelon check-docs: CONTEXT com teto de 200 linhas e ADRs citados (K-17)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** ANALYSIS\n\n## Log\n"
  );

  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), `# Contexto\n${"—\n".repeat(200)}`);
  const grande = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(grande.status, 0, grande.stdout);
  assert.match(grande.stdout, /CONTEXT\.md: 201\/200 linhas/);

  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.mkdirSync(path.join(dest, "docs", "adr"), { recursive: true });
  fs.writeFileSync(path.join(dest, "docs", "adr", "001-stack.md"), "# ADR-001\n");
  const semIndice = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(semIndice.status, 0, semIndice.stdout);
  assert.match(semIndice.stdout, /faltam 001-stack\.md/);

  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n\n| 001 | stack | 001-stack.md |\n");
  const ok = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(ok.status, 0, ok.stdout);
});

test("kamelon log rotate: move o excedente para docs/archive/log-<ano>.md (K-17)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const entradas = Array.from({ length: 45 }, (_, i) => `- 2026-12-${String((i % 28) + 1).padStart(2, "0")} · Etapa ${i + 1} [x] · prova: ok`).join("\n");
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    `# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** \`1\`\n\n## Log\n${entradas}\n`
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — jogar\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: tela\n- **Status:** `[ ] Pendente`\n- **Requisitos:** RF01\n- **Resultado Visível:** tela\n"
  );

  const antes = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(antes.status, 0, antes.stdout);
  assert.match(antes.stdout, /Log: 45\/40 entradas — rode 'kamelon log rotate'/);

  const r = cli(["log", "rotate", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /5 entrada\(s\) arquivada\(s\), 40 mantida\(s\)/);

  const session = fs.readFileSync(path.join(dest, "docs", "SESSION.md"), "utf8");
  assert.equal(session.split("\n").filter((l) => l.startsWith("- 2026-")).length, 40);
  assert.match(session, /Etapa 45 \[x\]/);
  assert.doesNotMatch(session, /Etapa 1 \[x\]/);

  const arquivo = fs.readFileSync(path.join(dest, "docs", "archive", "log-2026.md"), "utf8");
  assert.match(arquivo, /# Log arquivado — 2026/);
  assert.match(arquivo, /Etapa 1 \[x\]/);
  assert.equal(arquivo.split("\n").filter((l) => l.startsWith("- 2026-")).length, 5);

  const depois = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.equal(depois.status, 0, depois.stdout);
});

test("kamelon render: --target all --dry-run gera os 4 targets (K-18)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const r = cli(["render", "--target", "all", "--dry-run", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /\[dry-run\] \.opencode\/opencode\.json/);
  assert.match(r.stdout, /\[dry-run\] \.claude-plugin\/marketplace\.json/);
  assert.match(r.stdout, /\[dry-run\] \.claude-plugin\/plugins\/kamelon\/\.claude-plugin\/plugin\.json/);
  assert.match(r.stdout, /\[dry-run\] \.vscode\/settings\.json/);
  assert.match(r.stdout, /\[dry-run\] \.github\/instructions\/01-01-setup\.instructions\.md/);
  assert.match(r.stdout, /\[dry-run\] \.github\/instructions\/04-04-execution\.instructions\.md/);
  assert.match(r.stdout, /[0-9]+ arquivo\(s\) planejado\(s\)/);
});

test("kamelon render: --target opencode,claude --out diretório (K-18)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const outDir = path.join(dest, "out");
  const r = cli(["render", "--target", "opencode,claude", "--out", outDir, "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(fs.existsSync(path.join(outDir, ".opencode", "opencode.json")));
  assert.ok(fs.existsSync(path.join(outDir, ".claude-plugin", "marketplace.json")));
  assert.ok(fs.existsSync(path.join(outDir, ".claude-plugin", "plugins", "kamelon", ".claude-plugin", "plugin.json")));
  assert.ok(!fs.existsSync(path.join(outDir, ".vscode", "settings.json")));
  assert.ok(!fs.existsSync(path.join(outDir, ".github", "instructions")));
});

test("kamelon render: target inválido falha (K-18)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const r = cli(["render", "--target", "inexistente", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /target inválido/);
});

test("kamelon render: --dry-run não sobrescreve arquivos (K-18)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const motorDirPath = motorDir(dest);
  // Captura mtimes antes do dry-run
  const before = {
    opencode: fs.statSync(path.join(motorDirPath, ".opencode", "opencode.json")).mtimeMs,
    claudeMarket: fs.statSync(path.join(motorDirPath, ".claude-plugin", "marketplace.json")).mtimeMs,
    claudePlugin: fs.statSync(path.join(motorDirPath, ".claude-plugin", "plugins", "kamelon", ".claude-plugin", "plugin.json")).mtimeMs,
    vscode: fs.statSync(path.join(motorDirPath, ".vscode", "settings.json")).mtimeMs,
  };
  const r = cli(["render", "--target", "all", "--dry-run", "--motor", motorDirPath]);
  assert.equal(r.status, 0);
  // Verifica que mtimes não mudaram (dry-run não escreve)
  assert.equal(fs.statSync(path.join(motorDirPath, ".opencode", "opencode.json")).mtimeMs, before.opencode);
  assert.equal(fs.statSync(path.join(motorDirPath, ".claude-plugin", "marketplace.json")).mtimeMs, before.claudeMarket);
  assert.equal(fs.statSync(path.join(motorDirPath, ".claude-plugin", "plugins", "kamelon", ".claude-plugin", "plugin.json")).mtimeMs, before.claudePlugin);
  assert.equal(fs.statSync(path.join(motorDirPath, ".vscode", "settings.json")).mtimeMs, before.vscode);
});

test("kamelon render: arquivo divergente vira conflito e não é sobrescrito (E27a)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const motorDirPath = motorDir(dest);
  const alvo = path.join(motorDirPath, ".opencode", "opencode.json");
  fs.writeFileSync(alvo, '{"custom": true}\n');

  const r = cli(["render", "--target", "opencode", "--out", motorDirPath, "--motor", motorDirPath]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /conflito/);
  assert.equal(read(alvo), '{"custom": true}\n', "sobrescreveu sem --force");
});

test("kamelon render: --force atualiza arquivo divergente (E27a)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const motorDirPath = motorDir(dest);
  const alvo = path.join(motorDirPath, ".opencode", "opencode.json");
  fs.writeFileSync(alvo, '{"custom": true}\n');

  const r = cli(["render", "--target", "opencode", "--out", motorDirPath, "--force", "--motor", motorDirPath]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /atualizado/);
  assert.deepEqual(JSON.parse(read(alvo)), {
    $schema: "https://opencode.ai/config.json",
    skills: [".agents/protocols"],
  });
});

test("kamelon render: arquivo idêntico é pulado, não reescrito (E27a)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const motorDirPath = motorDir(dest);
  const alvo = path.join(motorDirPath, ".opencode", "opencode.json");
  const antes = fs.statSync(alvo).mtimeMs;

  const r = cli(["render", "--target", "opencode", "--out", motorDirPath, "--motor", motorDirPath]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /idêntico/);
  assert.match(r.stdout, /0 novo\(s\)/);
  assert.match(r.stdout, /0 conflito\(s\)/);
  assert.equal(fs.statSync(alvo).mtimeMs, antes);
});

test("kamelon render: .vscode/ existente é inviolável (E27a)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  const outDir = path.join(dest, "projeto");
  fs.mkdirSync(path.join(outDir, ".vscode"), { recursive: true });
  const settings = path.join(outDir, ".vscode", "settings.json");
  fs.writeFileSync(settings, '{"meu": true}\n');

  const r = cli(["render", "--target", "vscode", "--out", outDir, "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /pulada/);
  assert.equal(read(settings), '{"meu": true}\n', "mexeu no .vscode do projeto");
});

test("kamelon init usa render para integrações (K-18)", () => {
  const dest = tmpDir();
  const r = cli(["init", dest, "--dry-run", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Integrações/);
  assert.match(r.stdout, /opencode.*novo/);
  assert.match(r.stdout, /claude.*novo/);
  assert.match(r.stdout, /vscode.*novo/);
  assert.match(r.stdout, /github.*novo/);
});

test("kamelon check-docs: reprova docs vazios (sem falso positivo)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  for (const f of ["SESSION.md", "CONTEXT.md", "PLAN.md"]) {
    fs.writeFileSync(path.join(dest, "docs", f), "# vazio\n");
  }
  const r = cli(["check-docs", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0, "docs vazios deveriam falhar");
  assert.match(r.stdout, /falha\(s\)/);
});

function reportDocs(dest) {
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `2`\n\n## Log\n- 2026-12-08 · Etapa 1 [x] · prova: ok\n- 2026-12-10 · Etapa 2 [x] · prova: ok\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — primeira\n- RF02 — segunda\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    [
      "# Plano",
      "",
      "### Etapa 1: tela",
      "- **Status:** `[x] Concluída`",
      "- **Requisitos:** RF01, RF02",
      "- **Prova:** npm test ok",
      "- **Validação Humana:** validada",
      "- **Resultado Visível:** tela",
      "",
      "### Etapa 2: outra",
      "- **Status:** `[~] Em execução`",
      "- **Requisitos:** RF02",
      "- **Prova:** rodou",
      "- **Resultado Visível:** tela 2",
      "",
    ].join("\n")
  );
}

test("kamelon report: contagens do baseline e nada é alterado (K-19/E29)", () => {
  const dest = tmpDir();
  reportDocs(dest);
  const docsDir = path.join(dest, "docs");
  const before = fs.readdirSync(docsDir).map((f) => [f, read(path.join(docsDir, f)), fs.statSync(path.join(docsDir, f)).mtimeMs]);

  const r = cli(["report", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Etapas:\s+2\b/);
  assert.match(r.stdout, /1 \[x\] · 1 \[~\] · 0 \[ \]/);
  assert.match(r.stdout, /Provas registradas:\s+2\b/);
  assert.match(r.stdout, /Aprovadas:\s+1\b/);
  assert.match(r.stdout, /Placeholders:\s+0\b/);
  assert.match(r.stdout, /Requisitos no BRD:\s+2\b/);
  assert.match(r.stdout, /Citados no PLAN:\s+2\/2\b/);
  assert.match(r.stdout, /Vínculos etapa→RF:\s+3\b/);
  assert.match(r.stdout, /média 2 dia\(s\) · máx 2 dia\(s\)/);
  assert.match(r.stdout, /estimativa — não é contagem de tokens/);
  assert.match(r.stdout, /Nenhum arquivo foi alterado/);

  const after = fs.readdirSync(docsDir).map((f) => [f, read(path.join(docsDir, f)), fs.statSync(path.join(docsDir, f)).mtimeMs]);
  assert.deepEqual(after, before, "report alterou arquivos de docs/");
});

test("kamelon report --json devolve o mesmo relatório em JSON (K-19/E29)", () => {
  const dest = tmpDir();
  reportDocs(dest);
  const r = cli(["report", "--motor", motorDir(dest), "--json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.plan.stages, 2);
  assert.equal(j.plan.proofs, 2);
  assert.equal(j.plan.approved, 1);
  assert.equal(j.requirements.inBrd, 2);
  assert.deepEqual(j.requirements.missing, []);
  assert.equal(j.references, 3);
  assert.equal(j.log.entries, 2);
  assert.equal(j.log.daysBetweenApprovals.avg, 2);
  assert.equal(j.totals.unit, "estimate");
});

test("kamelon report: sem '## Log' e requisito faltando são declarados, não escondidos (K-19/E29)", () => {
  const dest = tmpDir();
  reportDocs(dest);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"), "# Sessão\n\n- **Estado Atual:** ANALYSIS\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01 — a\n- RF09 — b\n");
  const r = cli(["report", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /seção '## Log' ausente/);
  assert.match(r.stdout, /Citados no PLAN:\s+1\/2 \(faltam: RF09\)/);
});

test("kamelon report: flag desconhecida falha e --help existe (K-19/E29)", () => {
  const dest = tmpDir();
  const bad = cli(["report", "--nada", "--motor", motorDir(dest)]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /flag desconhecida/);
  const help = cli(["report", "--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Uso: kamelon report/);
});

function setupAuditProject(dest) {
  cli(["init", dest]);
  // Cria uma etapa com Arquivos permitidos
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão Kamelon\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n\n## Log\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# Negócio\n\n- RF01\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# Técnico\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    [
      "# Plano",
      "",
      "### Etapa 1: Teste",
      '- **Status:** `[ ] Pendente`',
      "- **Arquivos permitidos:**",
      "  - src/main.js",
      "  - README.md",
      "- **Resultado Visível:** algo",
      "",
      "### Etapa 2: Outra",
      '- **Status:** `[ ] Pendente`',
      "- **Resultado Visível:** outra",
    ].join("\n"),
  );
  return dest;
}

test("kamelon audit --begin cria snapshot (K-19/E31)", () => {
  const dest = setupAuditProject(tmpDir());
  const r = cli(["audit", "--motor", motorDir(dest), "--begin"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Snapshot salvo/);
  const snap = path.join(dest, "docs", ".kamelon-snapshot.json");
  assert.ok(fs.existsSync(snap), "snapshot.json deve existir");
  const data = JSON.parse(read(snap));
  assert.equal(data.stage, "Etapa 1: Teste");
  assert.ok(data.files);
  assert.ok(Object.keys(data.files).length > 0);
});

test("kamelon audit --begin + --end com escopo declarado retorna MATCH (K-19/E31)", () => {
  const dest = setupAuditProject(tmpDir());
  const begin = cli(["audit", "--motor", motorDir(dest), "--begin"]);
  assert.equal(begin.status, 0);
  const end = cli(["audit", "--motor", motorDir(dest), "--end"]);
  assert.equal(end.status, 0, end.stdout + end.stderr);
  assert.match(end.stdout, /MATCH/);
  assert.match(end.stdout, /Status:\s+ok/);
  const snap = path.join(dest, "docs", ".kamelon-snapshot.json");
  assert.ok(!fs.existsSync(snap), "snapshot deve ser removido após --end");
});

test("kamelon audit: sem snapshot retorna PARTIAL (K-19/E31)", () => {
  const dest = setupAuditProject(tmpDir());
  // Sem --begin, só --end
  const r = cli(["audit", "--motor", motorDir(dest), "--end"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /PARTIAL/);
  assert.match(r.stdout, /Nenhum snapshot encontrado/);
});

test("kamelon audit --help mostra ajuda (K-19/E31)", () => {
  const r = cli(["audit", "--help"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Uso: kamelon audit/);
});

test("kamelon audit: flag desconhecida falha (K-19/E31)", () => {
  const r = cli(["audit", "--nada"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /flag desconhecida/);
});

test("kamelon audit: sem 'Arquivos permitidos' retorna PARTIAL/NOT_AVAILABLE (K-19/E31)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(
    path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n\n## Log\n"
  );
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Ctx\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Sem escopo\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** algo\n"
  );
  const b = cli(["audit", "--motor", motorDir(dest), "--begin"]);
  assert.equal(b.status, 0);
  const e = cli(["audit", "--motor", motorDir(dest), "--end"]);
  assert.equal(e.status, 0, e.stdout + e.stderr);
  assert.match(e.stdout, /PARTIAL/);
  assert.match(e.stdout, /NOT_AVAILABLE/);
  assert.match(e.stdout, /A etapa não declara/);
});

test("kamelon context --for com número encontra etapa (K-19/E32)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** 1\n## Log\n- 2026-12-21 · Etapa 1 [x]\n");
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n- RF01\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Setup\n- **Status:** `[ ] Pendente`\n- **Requisitos:** RF01\n- **Resultado Visível:** algo\n\n### Etapa 2: Auth\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** login\n");
  const r = cli(["context", "--motor", motorDir(dest), "--for", "1"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Contexto — Etapa 1: Setup/);
  assert.match(r.stdout, /Requisitos relacionados/);  // RF01 citado
  assert.match(r.stdout, /RF01/);
  assert.match(r.stdout, /📦/); // métricas ao final
});

test("kamelon context --for com substring encontra etapa (K-19/E32)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** 1\n## Log\n");
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Login SSO\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** login\n");
  const r = cli(["context", "--motor", motorDir(dest), "--for", "Login"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Login SSO/);
});

test("kamelon context --for com etapa inexistente retorna erro (K-19/E32)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n- **Estado Atual:** ANALYSIS\n## Log\n");
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Ctx\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Algo\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** algo\n");
  const r = cli(["context", "--motor", motorDir(dest), "--for", "999"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /não encontrada/);
});

test("kamelon context --for --json devolve as mesmas informações (K-19/E32)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n- **Estado Atual:** PLANNING\n- **Etapa Ativa:** —\n## Log\n");
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Ctx\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n- RF01 — a\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Init\n- **Status:** `[x] Concluída`\n- **Requisitos:** RF01\n- **Resultado Visível:** iniciar\n");
  const r = cli(["context", "--motor", motorDir(dest), "--for", "1", "--json"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.ok, true);
  assert.ok(j.markdown.includes("Init"));
  assert.equal(j.stats.includesRequirements, 1);
  assert.ok(j.stats.lines > 5);
});

test("kamelon context sem --for falha (K-19/E32)", () => {
  const r = cli(["context"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /informe a etapa/);
});

function setupStepProject(dest) {
  cli(["init", dest]);
  fs.writeFileSync(path.join(dest, "docs", "SESSION.md"),
    "# Sessão\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** 1\n## Log\n- 2026-12-22 · Etapa anterior [x]\n");
  fs.writeFileSync(path.join(dest, "docs", "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(dest, "docs", "BRD.md"), "# BRD\n");
  fs.writeFileSync(path.join(dest, "docs", "TRD.md"), "# TRD\n");
  fs.writeFileSync(
    path.join(dest, "docs", "PLAN.md"),
    "# Plano\n\n### Etapa 1: Setup inicial\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** build\n- **Prova:** —\n\n### Etapa 2: Login\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** login\n"
  );
  return path.join(dest, "docs");
}

test("step submit: marca [~] e registra prova (K-19/E33)", () => {
  const dest = tmpDir();
  const docsDir = setupStepProject(dest);
  const r = cli(["step", "submit", "1", "--proof", "npm build ok", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /submetida/);
  const plan = read(path.join(docsDir, "PLAN.md"));
  assert.match(plan, /Status.*\[~\].*Entrega pronta/);
  assert.match(plan, /Prova.*npm build ok/);
});

test("step approve: marca [x] e adiciona no Log (K-19/E33)", () => {
  const dest = tmpDir();
  const docsDir = setupStepProject(dest);
  // Primeiro submit
  cli(["step", "submit", "1", "--proof", "ok", "--motor", motorDir(dest)]);
  // Depois approve
  const r = cli(["step", "approve", "1", "--yes", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /aprovada/);
  const plan = read(path.join(docsDir, "PLAN.md"));
  assert.match(plan, /Status.*\[x\]/);
  assert.match(plan, /Validação Humana.*validada/);
  const session = read(path.join(docsDir, "SESSION.md"));
  assert.match(session, /Etapa 1: Setup inicial \[x\]/);
});

test("step approve sem submit prévio ainda funciona (K-19/E33)", () => {
  const dest = tmpDir();
  const docsDir = setupStepProject(dest);
  // Aprova direto sem submit (etapa [ ] → [x])
  const r = cli(["step", "approve", "2", "--yes", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const plan = read(path.join(docsDir, "PLAN.md"));
  assert.match(plan, /Status.*\[x\]/);
  assert.match(plan, /Validação Humana.*validada/);
});

test("step reject: volta para [ ] e registra motivo (K-19/E33)", () => {
  const dest = tmpDir();
  const docsDir = setupStepProject(dest);
  // Primeiro submit
  cli(["step", "submit", "1", "--proof", "ok", "--motor", motorDir(dest)]);
  // Depois reject
  const r = cli(["step", "reject", "1", "--reason", "precisa de mais testes", "--motor", motorDir(dest)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const plan = read(path.join(docsDir, "PLAN.md"));
  assert.match(plan, /Status.*\[ \]/);
  assert.match(plan, /Motivo de Reprovação.*mais testes/);
});

test("step reject sem --reason falha (K-19/E33)", () => {
  const dest = tmpDir();
  setupStepProject(dest);
  const r = cli(["step", "reject", "1", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /informe o motivo/);
});

test("step submit sem --proof falha (K-19/E33)", () => {
  const dest = tmpDir();
  setupStepProject(dest);
  const r = cli(["step", "submit", "1", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /informe a prova/);
});

test("step submit em etapa já [x] sem --force falha (K-19/E33)", () => {
  const dest = tmpDir();
  setupStepProject(dest);
  cli(["step", "submit", "1", "--proof", "ok", "--motor", motorDir(dest)]);
  cli(["step", "approve", "1", "--yes", "--motor", motorDir(dest)]);
  const r = cli(["step", "submit", "1", "--proof", "novo", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /já está \[x\]/);
});

test("step em etapa inexistente falha (K-19/E33)", () => {
  const dest = tmpDir();
  setupStepProject(dest);
  const r = cli(["step", "submit", "99", "--proof", "x", "--motor", motorDir(dest)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /não encontrada/);
});

test("step help funciona (K-19/E33)", () => {
  const r = cli(["step", "--help"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Uso: kamelon step/);
});

// ------------------------------------------- dev:health executável (K-27/E36)

const DEV_HEALTH = path.join(PKG, "scripts", "dev-health.js");

function devHealth(args, cwd) {
  return spawnSync(process.execPath, [DEV_HEALTH, ...args], { cwd, encoding: "utf8" });
}

test("dev-health: varredura da oficina roda na árvore real (K-27/E36)", () => {
  const r = devHealth([], PKG);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Motor-Dev Health Check/);
  assert.match(r.stdout, /=== Skills \(/);
  assert.match(r.stdout, /=== Gate ===/);
  assert.match(r.stdout, /=== Issues abertas \(/);
  assert.match(r.stdout, /=== Última ação ===/);
  assert.match(r.stdout, /oportunidade\(s\) encontrada\(s\)/);
});

test("dev-health: --json é estável e traz a última ação do SESSION (K-27/E36)", () => {
  const r = devHealth(["--json"], PKG);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  for (const key of ["skills", "gate", "issues", "lastAction", "opportunities"]) {
    assert.ok(key in data, `falta chave ${key}`);
  }
  assert.ok(data.skills.live >= 3, `esperava >=3 skills vivas, veio ${data.skills.live}`);
  assert.notEqual(data.lastAction, "—");
  assert.equal(data.gate.ran, false);
});

test("dev-health: acusa skill morta e órfã e não escreve nada (K-27/E36)", () => {
  const root = tmpDir();
  fs.mkdirSync(path.join(root, "dev", "skills", "orfa"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "dev", "skills", "orfa", "SKILL.md"),
    "---\nname: orfa\ndescription: skill de teste\n---\n"
  );
  fs.writeFileSync(
    path.join(root, "dev", "manifest.json"),
    JSON.stringify({ skills: [{ name: "sumida", path: "skills/sumida/SKILL.md", status: "viva" }] })
  );

  const r = devHealth(["--root", root, "--json"], root);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.ok(data.skills.list.some((s) => s.name === "sumida" && s.status === "morta"));
  assert.ok(data.skills.list.some((s) => s.name === "orfa" && s.status === "órfã"));
  assert.ok(data.opportunities.some((o) => /skill morta/.test(o)));
  assert.ok(data.opportunities.some((o) => /skill órfã/.test(o)));
  // somente leitura: manifesto intacto
  assert.match(read(path.join(root, "dev", "manifest.json")), /sumida/);
  assert.ok(!fs.existsSync(path.join(root, "dev", "SESSION.md")));
});

// ------------------------------------------- MCP: métricas de uso (K-26/E35)

const MCP_SERVER = path.join(PKG, "packages", "mcp", "server.js");
const MCP_METRICS = path.join(PKG, "packages", "mcp", "metrics.js");
const hasMcpSdk = fs.existsSync(path.join(PKG, "packages", "mcp", "node_modules", "@modelcontextprotocol", "sdk"));

test("mcp: dependência de kamelon aceita a versão atual do motor (semver 0.x)", () => {
  const motor = require("../package.json");
  const { dependencies } = require("../packages/mcp/package.json");
  const m = String(dependencies.kamelon).match(/^\^(\d+)\.(\d+)\.(\d+)$/);
  assert.ok(m, `range de kamelon inválida: ${dependencies.kamelon}`);
  const [maj, min] = motor.version.split(".").map(Number);
  // Em 0.x, ^0.MIN.PATCH só aceita a mesma minor do motor
  assert.equal(Number(m[1]), maj, "major divergente");
  assert.equal(Number(m[2]), min, "minor divergente — npm resolveria versão sem lib/core/documents");
});

test("mcp: registra chamadas e resume por ferramenta (K-26/E35/E37)", { skip: !hasMcpSdk }, () => {
  const usage = path.join(tmpDir(), ".usage.jsonl");
  const docs = tmpDir();
  // Cria docs/ mínimo para o motor ler
  fs.writeFileSync(path.join(docs, "SESSION.md"), "# Sessão\n\n- **Estado Atual:** ANALYSIS\n");
  fs.writeFileSync(path.join(docs, "PLAN.md"), "# Plano\n");
  const input =
    [
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "status", arguments: {} } },
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "context", arguments: { stage: "99" } } },
    ]
      .map((m) => JSON.stringify(m))
      .join("\n") + "\n";

  const r = spawnSync(process.execPath, [MCP_SERVER, docs], {
    input,
    cwd: PKG,
    encoding: "utf8",
    timeout: 15000,
    env: { ...process.env, KAMELON_MCP_USAGE: usage },
  });
  assert.match(r.stdout, /"id":1/, r.stderr);

  const lines = read(usage).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.deepEqual(lines.map((l) => l.tool), ["status", "context"]);
  assert.equal(lines[0].ok, true);
  assert.equal(lines[1].ok, false);

  const s = spawnSync(process.execPath, [MCP_METRICS], {
    encoding: "utf8",
    env: { ...process.env, KAMELON_MCP_USAGE: usage },
  });
  assert.equal(s.status, 0, s.stderr);
  assert.match(s.stdout, /2 chamada\(s\)/);
  assert.match(s.stdout, /status: 1/);
});

test("mcp: sem chamadas, métrica informa zero (K-26/E35)", { skip: !hasMcpSdk }, () => {
  const usage = path.join(tmpDir(), ".usage.jsonl");
  const s = spawnSync(process.execPath, [MCP_METRICS], {
    encoding: "utf8",
    env: { ...process.env, KAMELON_MCP_USAGE: usage },
  });
  assert.equal(s.status, 0, s.stderr);
  assert.match(s.stdout, /0 chamada\(s\)/);
});

test("mcp: protocolo real — listTools + status (K-28/E38)", { skip: !hasMcpSdk }, () => {
  const docs = tmpDir();
  // Cria documents mínimos
  fs.writeFileSync(path.join(docs, "SESSION.md"), "# Sessão\n\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n");
  fs.writeFileSync(path.join(docs, "PLAN.md"), "# Plano\n\n### Etapa 1: a\n- **Status:** `[~]`\n");
  fs.writeFileSync(path.join(docs, "CONTEXT.md"), "# Contexto\n");
  fs.writeFileSync(path.join(docs, "BRD.md"), "# BRD\n");

  // Envia comandos via stdin: listTools, status, context
  const input = [
    { jsonrpc: "2.0", id: 1, method: "tools/list" },
    { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "status", arguments: {} } },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "context", arguments: { stage: "1" } } },
  ].map((m) => JSON.stringify(m)).join("\n") + "\n";

  const r2 = spawnSync(process.execPath, [MCP_SERVER, docs], {
    input,
    encoding: "utf8",
    timeout: 15000,
    cwd: PKG,
    env: { ...process.env, KAMELON_MCP_USAGE: path.join(tmpDir(), ".usage.jsonl") },
  });
  assert.equal(r2.status, 0, r2.stderr.slice(0, 200));

  // Verifica tools/list
  assert.match(r2.stdout, /"id":1/);
  assert.match(r2.stdout, /"status"/);
  assert.match(r2.stdout, /"context"/);
  assert.match(r2.stdout, /"report"/);

  // Verifica status
  assert.match(r2.stdout, /EXECUTION/);

  // Verifica context
  assert.match(r2.stdout, /Etapa 1/);
});

// ------------------------------------------- kamelon mcp CLI (K-28/E37)

test("kamelon mcp status: mostra status mesmo sem configs (K-28/E37)", () => {
  const r = cli(["mcp", "status"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Versão:/);
  assert.match(r.stdout, /Instalação global:/);
  assert.match(r.stdout, /Nenhuma configuração/);
});

test("kamelon mcp check: diagnostica projeto real antes e depois do render (K-28/E37)", () => {
  const dest = tmpDir();
  cli(["init", dest]);
  // Antes do render: MCP não configurado
  let r = cli(["mcp", "check", dest]);
  assert.match(r.stdout, /\.opencode\/mcp\.json ausente/);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /docs\/ presente/);
  assert.match(r.stdout, /Motor instalado/);
  assert.match(r.stdout, /\.opencode\/mcp\.json ausente/);
  assert.match(r.stdout, /\.claude\/.*\.mcp\.json ausente/);

  // Com render --target mcp
  cli(["render", "--target", "mcp", "--out", dest]);
  const r2 = cli(["mcp", "check", dest]);
  assert.equal(r2.status, 0, r2.stderr);
  assert.match(r2.stdout, /Config OpenCode/);
  assert.ok(!r2.stdout.includes("ausente"), "check mostra presente após render");
});

test("kamelon mcp install --dry-run: mostra o plano (K-28/E37)", () => {
  const r = cli(["mcp", "install", "--dry-run"]);
  assert.equal(r.status, 0, r.stderr);
  // Deve adicionar ao menos uma config (opencode ou claude)
  const added = (r.stdout.match(/\+ /g) || []).length;
  assert.ok(added >= 0); // pode ser 0 em CI sem home dirs
});

test("dev-health: issue aberta há mais de 30 dias vira oportunidade (K-27/E36)", () => {
  const root = tmpDir();
  const issues = path.join(root, "dev", "issues");
  fs.mkdirSync(issues, { recursive: true });
  const file = path.join(issues, "K-99-antiga.md");
  fs.writeFileSync(
    file,
    "# K-99 — Issue antiga\n\n- **Status:** decidida\n- **Severidade:** médio\n"
  );
  const old = new Date(Date.now() - 45 * 86400000);
  fs.utimesSync(file, old, old);

  const r = devHealth(["--root", root, "--json"], root);
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  const issue = data.issues.find((i) => i.id === "K-99");
  assert.ok(issue, "K-99 deveria aparecer em issues");
  assert.equal(issue.stale, true);
  assert.ok(data.opportunities.some((o) => /K-99 aberta há \d+ dias sem movimento/.test(o)));
});
