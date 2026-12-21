// @ts-check
"use strict";

/**
 * Barrel — Camada Documental do Kamelon.
 *
 * Uso: const { scanner, readers } = require("./lib/core/documents");
 *
 * K-19/E30.
 */

const scanner = require("./scanner");
const readers = require("./readers");

module.exports = { scanner, readers };