"use strict";

// Versão do pacote — fonte única para a CLI (evita ler package.json a cada execução).
// Mantida em sincronia com package.json (campo "version").
const PKG_VERSION = "0.0.1-alpha";

module.exports = { PKG_VERSION };