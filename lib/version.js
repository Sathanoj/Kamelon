"use strict";

// Versão do motor — FONTE ÚNICA: package.json (ver issues/K-12).
// Não duplique o número aqui: `npm version` passa a refletir na CLI na hora.
const { version } = require("../package.json");

module.exports = { PKG_VERSION: version };
