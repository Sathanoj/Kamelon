#!/usr/bin/env node
"use strict";

/**
 * dev-health — varredura da oficina do Motor Kamelon (MOTOR_DEV).
 *
 * Espelha a skill `dev:health` (dev/skills/dev/health/SKILL.md):
 *   1. manifesto × disco: skills vivas, mortas e órfãs
 *   2. gate: resultado do release-check (só com --gate)
 *   3. issues abertas: severidade e dias sem movimento
 *   4. última ação registrada em dev/SESSION.md
 *
 * Somente leitura: nunca escreve, nunca corrige. Exit 0 mesmo com oportunidades.
 *
 * Uso:
 *   node scripts/dev-health.js                # raiz do repositório
 *   node scripts/dev-health.js --root <dir>   # outra árvore (testes, outro projeto)
 *   node scripts/dev-health.js --gate         # executa o release-check e reporta
 *   node scripts/dev-health.js --json         # saída estável em JSON
 */

const fs = require("node:fs");
const path = require("node:path");
const cp = require("node:child_process");

const argValue = (flag) => {
  const i = process.argv.indexOf(flag);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : null;
};

const ROOT = path.resolve(argValue("--root") || path.resolve(__dirname, ".."));
const RUN_GATE = process.argv.includes("--gate");
const AS_JSON = process.argv.includes("--json");
const DEV = path.join(ROOT, "dev");
const DAY = 86400000;

const skillsDir = path.join(DEV, "skills");
const issuesDir = path.join(DEV, "issues");
const archiveDir = path.join(issuesDir, "_arquivo");

/** @returns {any} */
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
}

function frontmatter(text) {
  const m = text.match(/^---\s*\n(.*?)\n---/s);
  if (!m) return null;
  return {
    name: (m[1].match(/^name:\s*(.+)$/m) || [])[1]?.trim() || null,
    description: (m[1].match(/^description:\s*(.+)$/m) || [])[1]?.trim() || null,
  };
}

// ------------------------------------------------------------ 1. Skills
const opportunities = [];
/** @type {{name: string, status: string, criada?: string, path?: string}[]} */
const skills = [];
let manifestPresent = false;

if (fs.existsSync(path.join(DEV, "manifest.json"))) {
  manifestPresent = true;
  const manifest = readJson(path.join(DEV, "manifest.json"));
  for (const skill of manifest.skills || []) {
    const file = path.join(DEV, skill.path || "");
    const live = Boolean(skill.path) && fs.existsSync(file);
    skills.push({
      name: skill.name,
      status: live ? "viva" : "morta",
      criada: skill.criada,
      path: skill.path,
    });
    if (!live) opportunities.push(`skill morta: ${skill.name} (dev/${skill.path} ausente)`);
  }
} else {
  opportunities.push("dev/manifest.json ausente");
}

const diskSkills = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) walk(rel);
    else if (e.name === "SKILL.md") diskSkills.push(rel);
  }
})(skillsDir);

const manifestSkills = manifestPresent
  ? (readJson(path.join(DEV, "manifest.json")).skills || [])
  : [];
for (const file of diskSkills) {
  const relFromDev = path.relative(DEV, file);
  const relFromSkills = path.relative(skillsDir, path.dirname(file)).replace(/\\/g, "/");
  const known = manifestSkills.some(
    (s) => s.path === relFromDev || s.path?.replace(/^dev\//, "") === relFromDev || s.name === relFromSkills
  );
  if (!known) {
    skills.push({ name: relFromSkills, status: "órfã", path: relFromDev });
    opportunities.push(`skill órfã: ${relFromSkills} (dev/${relFromDev} não está no manifesto)`);
  }
}

// ------------------------------------------------------------ 2. Gate
let gate = { ran: false, failures: null };
if (RUN_GATE) {
  const check = path.join(ROOT, "scripts", "release-check.js");
  if (fs.existsSync(check)) {
    const r = cp.spawnSync(process.execPath, [check], { cwd: ROOT, encoding: "utf8", timeout: 180000 });
    const out = `${r.stdout || ""}${r.stderr || ""}`;
    const m = out.match(/(\d+)\s+falha\(s\)/);
    const failures = m ? Number(m[1]) : r.status === 0 ? 0 : 1;
    gate = { ran: true, failures };
    if (failures > 0) {
      opportunities.push(`gate com ${failures} falha(s)`);
      gate.detail = out.split("\n").filter((l) => /falha|❌/.test(l)).slice(0, 5);
    }
  } else {
    gate = { ran: true, failures: null };
    opportunities.push("scripts/release-check.js ausente");
  }
}

// ------------------------------------------------------------ 3. Issues
const activeIssues = [];
/**
 * @param {string} dir
 * @returns {string[]}
 */
function listIssueFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^K-\d+-.*\.md$/.test(f))
    .sort();
}

for (const file of listIssueFiles(issuesDir)) {
  const full = path.join(issuesDir, file);
  const text = readText(full);
  const id = (file.match(/^(K-\d+)/) || [])[1];
  const title = (text.match(/^#\s+(.*)$/m) || [])[1] || "";
  const severity = (text.match(/\*\*Severidade:\*\*\s*([^\n]+)/) || [])[1]?.trim() || "—";
  const status = (text.match(/\*\*Status:\*\*\s*([^\n]+)/) || [])[1]?.trim() || "—";
  const ageDays = Math.max(0, Math.floor((Date.now() - fs.statSync(full).mtimeMs) / DAY));
  const stale = ageDays > 30;
  activeIssues.push({ id, title, severity, status, ageDays, stale });
  if (stale) {
    opportunities.push(`issue ${id} aberta há ${ageDays} dias sem movimento (>30)`);
  }
}

// ------------------------------------------------------------ 4. Última ação
const session = readText(path.join(DEV, "SESSION.md"));
const lastAction = (session.match(/\*\*Última Ação:\*\*\s*([^\n]+)/) || [])[1]?.trim() || "—";

// ------------------------------------------------------------ Saída
if (AS_JSON) {
  console.log(
    JSON.stringify(
      {
        root: ROOT,
        skills: {
          total: skills.length,
          live: skills.filter((s) => s.status === "viva").length,
          list: skills,
        },
        gate,
        issues: activeIssues,
        lastAction,
        opportunities,
      },
      null,
      2
    )
  );
  process.exit(0);
}

const lines = [];
lines.push("🦎 Motor-Dev Health Check", "");
const liveCount = skills.filter((s) => s.status === "viva").length;
lines.push(`=== Skills (${liveCount} vivas / ${skills.length} total) ===`);
if (skills.length === 0) lines.push("(nenhuma skill encontrada)");
for (const s of skills) {
  const mark = s.status === "viva" ? "✅" : "⚠️";
  const extra = s.criada ? `   (criada ${s.criada})` : "";
  lines.push(`${mark} ${String(s.name).padEnd(15)} ${s.status}${extra}`);
}

lines.push("", "=== Gate ===");
if (!gate.ran) lines.push("⏭  não verificado (use --gate)");
else if (gate.failures === null) lines.push("⚠️ não foi possível executar o release-check");
else if (gate.failures === 0) lines.push("✅ Último release-check: 0 falha(s)");
else {
  lines.push(`❌ Último release-check: ${gate.failures} falha(s)`);
  for (const d of gate.detail || []) lines.push(`   ${d.trim()}`);
}

lines.push("", `=== Issues abertas (${activeIssues.length}) ===`);
if (activeIssues.length === 0) lines.push("(nenhuma)");
for (const it of activeIssues) {
  const mark = it.stale ? "⚠" : "ℹ";
  lines.push(
    `${mark} ${it.id} — ${it.title.replace(/^K-\d+\s+—\s+/, "")} (${it.severity}, ${it.ageDays} dias)`
  );
}

lines.push("", "=== Última ação ===");
lines.push(lastAction, "");
lines.push(`ℹ ${opportunities.length} oportunidade(s) encontrada(s)`);
for (const o of opportunities) lines.push(`   ⚠ ${o}`);

console.log(lines.join("\n"));
process.exit(0);
