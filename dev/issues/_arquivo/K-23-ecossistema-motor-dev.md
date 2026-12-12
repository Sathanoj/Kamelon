# K-23 — Ecossistema motor-dev: auto-diagnóstico e skills vivas

- **Status:** corrigida
- **Severidade:** alto (fundação para o motor se manter sozinho)
- **Arquivos:** `dev/manifest.json`, `dev/MOTOR_DEV.md`, `dev/SESSION.md`, `scripts/release-check.js`, `dev/skills/`
- **Milestone:** v0.6.0

## Síntese
- Motor-dev morre quando suas skills envelhecem sem ninguém perceber. A solução é **manifesto + varredura automática + health-check na abertura** — o motor se auto-diagnostica, levanta oportunidades e você agenda a correção.

## Decisão (ADR-006)
1. **Manifesto** (`dev/manifest.json`): lista skills por nome, caminho, status ('viva'/'morta'), última verificação. Validação no `release-check.js`.
2. **Skills dev não embarcam** — mesmo formato SKILL.md, moram em `dev/skills/`.
3. **Health-check na abertura**: `MOTOR_DEV.md` instrui IA a rodar varredura antes de agir. Resultado no `SESSION.md`.
4. **Gate**: verifica manifesto vs disco e adiciona `dev/manifest.json` às verificações do `release-check.js`.

## Critério de aceite
- `dev/manifest.json` existe com todas as skills atuais (find-issues, release-verify) como `viva`.
- `release-check.js` inclui verificação: "toda skill no disco está no manifesto" e "toda skill no manifesto existe em disco".
- `MOTOR_DEV.md` é atualizado: passo 1 inclui health-check auto-diagnóstico.
- `validate` 45/0 · `npm test` 35/0 · `release-check` ≥97 checks, 0 falha.