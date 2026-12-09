"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { PKG_VERSION } = require("./version");

const VERSION_FILE = ".kamelon-version";
const MANIFEST_FILE = ".agents/.manifest.json";

/**
 * @param {string} filePath
 * @returns {string} sha256 hexadecimal
 */
function fileHash(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

/**
 * Escaneia um diretório e mapeia caminhos relativos → sha256.
 * @param {string} root diretório raiz
 * @param {string} sub caminho relativo dentro de root (ex.: ".agents")
 * @returns {Record<string, string>} hashmap path→hash
 */
function scanDir(root, sub) {
  const full = path.join(root, sub);
  const map = {};
  if (!fs.existsSync(full)) return map;
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      const r = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(abs, r);
      else if (entry.isFile()) map[r] = fileHash(abs);
    }
  };
  walk(full, sub);
  return map;
}

/**
 * Constrói o objeto do manifesto com base no diretório de instalação.
 * @param {string} dest diretório de destino
 * @param {'npm'|'git'|'curl'} source
 * @returns {object}
 */
function build(dest, source = "npm") {
  const now = new Date().toISOString();
  const files = {};

  // AGENTS.md
  const agentsPath = path.join(dest, "AGENTS.md");
  if (fs.existsSync(agentsPath)) {
    files["AGENTS.md"] = fileHash(agentsPath);
  }

  // .agents/ recursivo
  Object.assign(files, scanDir(dest, ".agents"));

  // Integrações próprias
  for (const integ of [".claude-plugin", ".opencode"]) {
    Object.assign(files, scanDir(dest, integ));
  }

  // .vscode/settings.json (se existe)
  const vscodePath = path.join(dest, ".vscode/settings.json");
  if (fs.existsSync(vscodePath)) {
    files[".vscode/settings.json"] = fileHash(vscodePath);
  }

  return {
    motor: "kamelon",
    version: PKG_VERSION,
    installedAt: now,
    source,
    files,
  };
}

/**
 * Escreve o manifesto + version file no destino.
 * @param {string} dest diretório onde o motor foi instalado
 * @param {'npm'|'git'|'curl'} source
 */
function write(dest, source = "npm", workspaceRoot = null) {
  const manifest = build(dest, source);

  // .agents/.manifest.json
  const manifestPath = path.join(dest, MANIFEST_FILE);
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

  // docs/.kamelon-version - se workspaceRoot fornecido, escreve lá; senão no dest
  const versionDir = workspaceRoot ? path.join(workspaceRoot, "docs") : path.join(dest, "docs");
  fs.mkdirSync(versionDir, { recursive: true });
  fs.writeFileSync(path.join(versionDir, VERSION_FILE), PKG_VERSION + "\n");
}

/**
 * Lê e retorna o manifesto, ou null.
 * @param {string} dest
 * @returns {object|null}
 */
function read(dest) {
  const p = path.join(dest, MANIFEST_FILE);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Calcula os hashes atuais de todos os arquivos que o manifesto conhece.
 * @param {string} dest
 * @param {object} manifest
 * @returns {{ok:boolean, modified:string[], missing:string[], current:Record<string,string>}}
 */
function verify(dest, manifest) {
  const modified = [];
  const missing = [];
  const current = {};

  for (const [rel, expected] of Object.entries(manifest.files)) {
    const fullPath = path.join(dest, rel);
    if (!fs.existsSync(fullPath)) {
      missing.push(rel);
      continue;
    }
    const hash = fileHash(fullPath);
    current[rel] = hash;
    if (current[rel] !== expected) {
      modified.push(rel);
    }
  }

  return {
    ok: modified.length === 0 && missing.length === 0,
    modified,
    missing,
    current,
  };
}

/**
 * Detecta skills do usuário (pastas em .agents/skills/ fora do motor).
 * @param {string} dest
 * @param {object} manifest
 * @returns {string[]}
 */
function detectUserSkills(dest, manifest) {
  const skillsDir = path.join(dest, ".agents/skills");
  if (!fs.existsSync(skillsDir)) return [];
  const known = new Set(manifest.files ? Object.keys(manifest.files).filter((k) => k.startsWith(".agents/skills/")) : []);
  return fs
    .readdirSync(skillsDir)
    .filter((name) => !known.has(`.agents/skills/${name}`))
    .filter((name) => fs.statSync(path.join(skillsDir, name)).isDirectory());
}

module.exports = { build, write, read, verify, detectUserSkills, fileHash };