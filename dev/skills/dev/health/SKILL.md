---
name: dev:health
description: Varredura automática do ecossistema motor-dev na abertura da sessão.
---

# Skill: dev:health

Roda na abertura de toda sessão do motor-dev, antes de qualquer ação.

**Execução:** `node scripts/dev-health.js` (ou `--gate` para incluir o release-check, `--json` para saída estável). Somente leitura, exit 0 mesmo com oportunidades.

## O que varre

1. **Manifesto vs disco:** lê `dev/manifest.json`, lista cada skill, confere se o arquivo `path` existe. Se uma skill está no manifesto mas o arquivo sumiu → status `morta`. Se existe skill em disco mas não no manifesto → órfã (adicionar ou mover para `_arquivo/`).
2. **Skills vivas vs mortas:** exibe contagem e nomes.
3. **Gate `release-check.js`:** se existe falha conhecida (último CI ou último `npm run release-check` falhou), reporta.
4. **Issues abertas:** quantas, quais com prioridade `alto`, quantas com mais de 30 dias sem movimento (data da última alteração do arquivo - `stat.birthtime` aproximado).
5. **Última ação documentada:** lê de `dev/SESSION.md` o campo `Última Ação`.

## Saída

```
🦎 Motor-Dev Health Check

=== Skills (N vivas / M total) ===
✅ find-issues     viva   (criada 2026-12-09)
✅ release-verify  viva   (criada 2026-12-10)

=== Gate ===
✅ Último release-check: 0 falha(s)

=== Issues abertas (X) ===
⚠ K-17 — Histórico de docs destrutível              (médio, Y dias)
ℹ K-18 — Gerador de integrações                     (futuro, Z dias)

=== Última ação ===
<texto do campo Última Ação do SESSION.md>

ℹ N oportunidades encontradas — quer ver detalhes ou iniciar o desenvolvimento?
```

Se `N oportunidades = 0`: fluxo normal.

Se `N oportunidades > 0`: sugira uma correção ou pergunte se quer ver o detalhe.

## Notas

- Skills em `_arquivo/` são ignoradas (arquivadas propositalmente).
- Se o `manifest.json` não existir, alerte e crie um com as skills encontradas em `dev/skills/`.
- Esta skill **não escreve nada** — só lê e reporta.