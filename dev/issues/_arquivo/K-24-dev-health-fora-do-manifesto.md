# K-24 — `dev:health` fora do manifesto e invisível ao gate

- **Status:** corrigida
- **Severidade:** médio (buraco na entrega da K-23)
- **Arquivos:** `dev/manifest.json`, `scripts/release-check.js`
- **Milestone:** v0.6.1

## Síntese
- A skill que valida o manifesto (`dev:health`) não estava listada nele. Para o gate não acusar a própria inconsistência, `release-check.js` carregava uma exceção hardcoded: `dir !== "dev/skills/dev/health"`.
- Efeito: a única skill fora do inventário era justamente a de varredura — e qualquer skill futura em `dev/skills/dev/` herdaria o mesmo ponto cego se a exceção virasse padrão.

## Decisão
- `dev:health` entra no `dev/manifest.json` como as demais (nome, path, descrição, status `viva`).
- A exceção hardcoded é removida: o gate passa a exigir que **toda** skill em `dev/skills/` esteja no manifesto, sem allowlist.

## Critério de aceite
- `dev/manifest.json` lista 3 skills: `find-issues`, `release-verify`, `dev:health`.
- `release-check.js` não contém mais a string `dev/skills/dev/health`.
- Gate: skill órfã em disco reprova; sem órfã, 118 checks / 0 falha.
