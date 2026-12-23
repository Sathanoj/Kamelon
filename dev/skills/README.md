# Skills da Oficina (dev/skills/)

Skills de desenvolvimento do motor — **não embarcam** no npm nem no plugin.json.
Fazem parte do ecossistema `dev/`: manifesto `dev/manifest.json` + varredura automática na abertura da sessão.

## Índice

| Nome | Descrição | Chamada |
|---|---|---|
| `find-issues` | Auditoria crítica do motor com evidência reproduzível | `read dev/skills/find-issues/SKILL.md` |
| `release-verify` | Auditoria pré-release executável: `node scripts/release-check.js` | `read dev/skills/release-verify/SKILL.md` |
| `dev:health` | Varredura automática do ecossistema — manifesto, skills, gate, issues | `node scripts/dev-health.js` (ver MOTOR_DEV.md) |