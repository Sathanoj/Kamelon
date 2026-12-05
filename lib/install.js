"use strict";

const fs = require("node:fs");
const path = require("node:path");

// Raiz do pacote instalado (lib/ -> ..)
const PKG_ROOT = path.resolve(__dirname, "..");

// Motor — núcleo obrigatório + integrações próprias do Kamelon (Modo A — embutido).
const CORE = ["AGENTS.md", ".agents"];
const OWN_INTEGRATIONS = [".claude-plugin", ".opencode"];
// Integração sensível: só é criada se o projeto NÃO tem .vscode/.
// A config do dono é inviolável — mesmo com --force.
const SENSITIVE = ".vscode/settings.json";

// Nomes que o Kamelon considera "dele" (para detectar projeto em andamento).
const OWN_NAMES = new Set([".git", "AGENTS.md", ".agents", ".claude-plugin", ".opencode", ".vscode"]);

function listAll(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      for (const sub of listAll(p)) out.push(path.join(f, sub));
    } else {
      out.push(f);
    }
  }
  return out;
}

function compare(src, dst) {
  if (!fs.existsSync(dst)) return false;
  if (fs.statSync(src).isDirectory()) {
    if (!fs.statSync(dst).isDirectory()) return false;
    const srcFiles = listAll(src);
    const dstFiles = listAll(dst);
    if (srcFiles.length !== dstFiles.length) return false;
    for (const f of srcFiles) {
      if (!dstFiles.includes(f)) return false;
      if (fs.readFileSync(path.join(src, f), "utf8") !== fs.readFileSync(path.join(dst, f), "utf8")) {
        return false;
      }
    }
    return true;
  }
  if (!fs.statSync(dst).isFile()) return false;
  return fs.readFileSync(src, "utf8") === fs.readFileSync(dst, "utf8");
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f);
    const d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function copyItem(src, dst) {
  if (fs.statSync(src).isDirectory()) {
    copyDir(src, dst);
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function hasExistingProject(dest) {
  for (const name of fs.readdirSync(dest)) {
    if (!OWN_NAMES.has(name)) return true;
  }
  return false;
}

function installOne(src, dst, { force, label }) {
  if (fs.existsSync(dst)) {
    if (compare(src, dst)) return { kind: "skipped", label };
    if (force) {
      fs.rmSync(dst, { recursive: true, force: true });
      copyItem(src, dst);
      return { kind: "installed", label: `${label} (force)` };
    }
    return { kind: "conflict", label };
  }
  copyItem(src, dst);
  return { kind: "installed", label };
}

/**
 * Instala o motor Kamelon em `dir` (Modo A — embutido).
 *
 * Regra "camuflar, não invadir":
 *   - Núcleo (AGENTS.md, .agents) e integrações próprias (.claude-plugin, .opencode)
 *     são instalação não-destrutiva: idêntico = skip, diferente = conflito (ou --force).
 *   - .vscode/settings.json só é criado se o projeto NÃO tem .vscode/. Se existir,
 *     é pulado com aviso — a config do dono é inviolável, mesmo com --force.
 */
async function init(dir, { force = false } = {}) {
  const dest = path.resolve(dir);
  fs.mkdirSync(dest, { recursive: true });

  const report = {
    dest,
    inProgress: hasExistingProject(dest),
    core: [],
    integrations: [],
    sensitive: null,
  };

  for (const item of CORE) {
    const r = installOne(path.join(PKG_ROOT, item), path.join(dest, item), {
      force,
      label: item,
    });
    report.core.push(r);
  }
  for (const item of OWN_INTEGRATIONS) {
    const r = installOne(path.join(PKG_ROOT, item), path.join(dest, item), {
      force,
      label: item,
    });
    report.integrations.push(r);
  }

  // Integração sensível (.vscode/settings.json)
  if (fs.existsSync(path.join(dest, ".vscode"))) {
    report.sensitive = {
      kind: "skipped-by-owner",
      label: SENSITIVE,
      reason: "o projeto já tem .vscode/ — respeitamos sua configuração",
    };
  } else if (fs.existsSync(path.join(PKG_ROOT, SENSITIVE))) {
    const r = installOne(path.join(PKG_ROOT, SENSITIVE), path.join(dest, SENSITIVE), {
      force,
      label: SENSITIVE,
    });
    report.sensitive = r;
  }

  return report;
}

module.exports = { init, PKG_ROOT };