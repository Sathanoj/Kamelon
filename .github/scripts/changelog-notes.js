#!/usr/bin/env node
"use strict";

// Extrai a seção de uma versão do CHANGELOG.md (para as notas do GitHub Release).
// Uso: node .github/scripts/changelog-notes.js 0.0.2

const fs = require("node:fs");
const path = require("node:path");

/**
 * @param {string} text conteúdo do CHANGELOG
 * @param {string} version versão sem "v" (ex.: "0.0.2")
 * @returns {string|null} seção markdown, ou null se a versão não existe
 */
function extractVersionSection(text, version) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start === -1) return null;

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## \[/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n").trim();
}

if (require.main === module) {
  const version = process.argv[2];
  if (!version) {
    console.error("uso: node .github/scripts/changelog-notes.js <versao>");
    process.exit(1);
  }
  const changelog = fs.readFileSync(path.resolve(__dirname, "../../CHANGELOG.md"), "utf8");
  const section = extractVersionSection(changelog, version);
  if (!section) {
    console.error(`versão ${version} não encontrada no CHANGELOG.md`);
    process.exit(1);
  }
  console.log(section);
}

module.exports = { extractVersionSection };
