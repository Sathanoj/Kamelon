"use strict";

const fs = require("node:fs");
const path = require("node:path");

// Raiz do pacote installado (lib/ -> ..)
const PKG_ROOT = path.resolve(__dirname, "..");

// O que o motor inclui em um projeto (Modo A — embutido).
const ITEMS = [
  "AGENTS.md",
  ".agents",
  ".claude-plugin",
  ".opencode",
  ".vscode/settings.json",
];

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

/**
 * Instala o motor Kamelon em `dir` (Modo A — embutido).
 * Não-destrutiva: itens existentes e idênticos são ignorados; itens existentes
 * e diferentes são reportados como conflito (não sobrescreve), exceto com --force.
 */
async function init(dir, { force = false } = {}) {
  const dest = path.resolve(dir);
  fs.mkdirSync(dest, { recursive: true });

  const report = { dest, installed: [], skipped: [], conflicts: [] };

  for (const item of ITEMS) {
    const src = path.join(PKG_ROOT, item);
    const dst = path.join(dest, item);

    if (!fs.existsSync(src)) {
      report.conflicts.push(`${item} (fonte ausente no pacote)`);
      continue;
    }

    if (fs.existsSync(dst)) {
      if (compare(src, dst)) {
        report.skipped.push(item);
        continue;
      }
      if (force) {
        fs.rmSync(dst, { recursive: true, force: true });
        copyItem(src, dst);
        report.installed.push(`${item} (force)`);
        continue;
      }
      report.conflicts.push(item);
      continue;
    }

    copyItem(src, dst);
    report.installed.push(item);
  }

  return report;
}

module.exports = { init, PKG_ROOT };