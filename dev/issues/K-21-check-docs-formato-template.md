# K-21 — `check-docs` reprova os próprios templates do motor

- **Status:** corrigida (aguardando release v0.5.1)
- **Severidade:** alto (falso negativo no validador publicado na v0.5.0)
- **Arquivos:** `bin/kamelon.js` (case `check-docs`)
- **Milestone:** v0.5.1

## Sintoma

Um projeto recém-criado com `kamelon init` e preenchido **exatamente no formato dos templates oficiais** é reprovado pelo `check-docs`.

## Evidência

```bash
$ printf '# S\n- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** 1\n' > docs/SESSION.md
$ printf '# P\n\n### Etapa 1: x\n- **Status:** `[ ]`\n- **Resultado Visível:** tela\n' > docs/PLAN.md
$ kamelon check-docs --motor <proj>/Kamelon
❌ SESSION.md: 'Etapa Ativa' presente (fase EXECUTION)
❌ PLAN.md: etapas com campo Status presente
```

Os templates oficiais usam exatamente esses formatos:
- `01-setup/assets/SESSION.md` → `- **Etapa Ativa:** 3` (o número vem depois do `**`).
- `03-planning/assets/PLAN.md` → `- **Status:** `[ ] Pendente`` (com backticks).

## Causa

Duas regexes não toleram a formatação markdown que o próprio motor gera:
1. `/Etapa Ativa:\s*\d+/` — sem tratar `**` entre `:` e o número.
2. `/-\s*\*\*Status:\*\*\s*\[.\]/` — sem tratar backticks ao redor de `[ ]`.

## Decisão

Tolerar `**` e backticks opcionais nos dois parsers; manter a saída e os contadores (CQ-1) iguais.
Adicionar teste de regressão em `test/` que roda `check-docs` sobre um `docs/` no formato exato dos templates.

## Critério de aceite

- Projeto com `docs/` no formato dos templates → `check-docs` 14/0.
- `docs/` vazio continua falhando (nenhum falso positivo novo).
- `validate` 45/0 · `npm test` verde com o teste novo.
