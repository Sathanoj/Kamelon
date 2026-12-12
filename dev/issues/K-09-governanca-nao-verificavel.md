# K-09 — Governança ainda parcialmente em prosa (escopo reduzido)

- **Status:** aberta (escopo reduzido em 2026-12-12)
- **Severidade:** alto
- **Arquivos:** `bin/kamelon.js` (`check-docs`), `lib/validate.js`, `AGENTS.md` §5, `.agents/protocols/03-planning/SKILL.md`, `.agents/protocols/04-execution/SKILL.md`
- **Origem:** análise do projeto (2026-12-07) · reduzida após entregas da v0.5.x

## O que já é verificável por máquina (v0.6.1)

`kamelon check-docs` (em `bin/kamelon.js`) reprova o projeto quando:

| Item | Situação |
|---|---|
| `docs/{SESSION,CONTEXT,PLAN}.md` presentes | ✅ cobre |
| `Estado Atual` ∈ {ANALYSIS, PLANNING, EXECUTION, DONE, DEV} | ✅ cobre |
| `Etapa Ativa` presente na fase EXECUTION | ✅ cobre |
| `PLAN.md` com etapas e campo `Status` | ✅ cobre |
| CQ-4 — placeholder `<!-- ... -->` em SESSION/PLAN | ✅ cobre |
| CQ-5 — "quando suportado / se necessário / ou similar" no PLAN | ✅ cobre |
| CQ-6 — contagem de `Resultado Visível` por etapa | ✅ cobre |

## O que continua só em prosa

1. **`RFxx` do BRD coberto por etapa do PLAN** — nenhum comando cruza BRD × PLAN; `check-docs` nem exige `BRD.md`/`TRD.md`.
2. **`[x]` sem `Prova`** — `check-docs` conta `[x]` e apenas imprime ("CQ-1: N concluída(s)"); não olha o campo Prova da etapa.
3. **`[x]` sem validação humana** — não há campo obrigatório `Validação Humana` no `SESSION.md` nem checagem correspondente.
4. **CQ-6 por etapa** — hoje é contagem agregada (`visivel >= steps.length`), não "cada etapa tem o campo".

## Critério de aceite (observável)

1. Etapa marcada `[x]` sem **Prova** preenchida → `check-docs` falha apontando a etapa.
2. `RF01` do BRD removido da cobertura do PLAN → `check-docs` falha.
3. `BRD.md` e `TRD.md` ausentes → `check-docs` falha.
4. Projeto conforme (`pingpong`) → `check-docs` 0 falha; projeto viciado de propósito → falha nos 3 pontos acima.

## Perguntas abertas

1. `RFxx` na cobertura: exigir citação literal (`RF01`) ou aceitar lista declarada no PLAN?
2. A checagem deve ser bloqueante no protocolo 04 (passo 3.5) ou só diagnóstico?
3. CQ-6 por etapa exige mudar o template de `PLAN.md` (campo obrigatório em toda etapa) — mudança de contrato para projetos existentes?
