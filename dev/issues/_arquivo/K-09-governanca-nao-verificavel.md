# K-09 — Governança ainda parcialmente em prosa (escopo reduzido)

- **Status:** corrigida (2026-12-12 — E17 + E20; ver editoria abaixo)
- **Severidade:** alto
- **Arquivos:** `bin/kamelon.js` (`check-docs`), `lib/validate.js`, `AGENTS.md` §5, `.agents/protocols/03-planning/SKILL.md`, `.agents/protocols/04-execution/SKILL.md`
- **Origem:** análise do projeto (2026-12-07) · reduzida após entregas da v0.5.x

## O que já é verificável por máquina (v0.6.1)

`kamelon check-docs` (em `bin/kamelon.js`) reprova o projeto quando:

| Item | Situação |
|---|---|
| `docs/{SESSION,CONTEXT,PLAN}.md` presentes | ✅ cobre |
| `BRD.md` e `TRD.md` presentes a partir da fase PLANNING | ✅ cobre (E17) |
| `Estado Atual` ∈ {ANALYSIS, PLANNING, EXECUTION, DONE, DEV} | ✅ cobre |
| `Etapa Ativa` presente na fase EXECUTION | ✅ cobre |
| Toda etapa do `PLAN.md` com campo `Status` | ✅ cobre (E17) |
| CQ-1 — `[x]`/`[~]` com `Prova` preenchida | ✅ cobre (E17) |
| CQ-6 — `Resultado Visível` preenchido **em cada etapa** | ✅ cobre (E17) |
| Cobertura `RFxx` — todo requisito do BRD citado no PLAN | ✅ cobre (E17) |
| CQ-4 — placeholder `<!-- ... -->` em SESSION/PLAN | ✅ cobre |
| CQ-5 — "quando suportado / se necessário / ou similar" no PLAN | ✅ cobre |

## O que continua só em prosa

Nada. Todos os quatro buracos levantados em 2026-12-12 foram fechados por `check-docs`:

| Item | Coberto em |
|---|---|
| `[x]`/`[~]` com `Prova` preenchida | E17 |
| `Resultado Visível` em cada etapa | E17 |
| Cobertura `RFxx` (BRD × PLAN) | E17 |
| `BRD.md`/`TRD.md` a partir de PLANNING | E17 |
| `[x]` com `Validação Humana: validada em <data>` | E20 |
| `[~]` que se declara validada (contradição) | E20 |

**O limite que resta é inerente, não é bug:** o checker lê o registro em markdown — ele prova que o campo foi preenchido, não que a pessoa realmente testou. A assinatura humana continua sendo um ato, não uma verificação; o que a máquina passa a garantir é que ninguém marca `[x]` **sem** registrar o aceite e sem prova.

## Critério de aceite (observável)

1. Etapa marcada `[x]` sem **Prova** preenchida → `check-docs` falha apontando a etapa. ✅ E17
2. `RF01` do BRD removido da cobertura do PLAN → `check-docs` falha. ✅ E17
3. `BRD.md` e `TRD.md` ausentes em EXECUTION → `check-docs` falha. ✅ E17
4. `[x]` sem aceite humano registrado por etapa → `check-docs` falha. ✅ E20

## Perguntas abertas

1. O aceite humano por etapa mora no `SESSION.md` (`Validação Humana: etapa N — validada`) ou no próprio `PLAN.md` (`- **Validação Humana:** validada`)?
2. A checagem deve ser bloqueante no protocolo 04 (passo 3.5) ou só diagnóstico?
3. Projetos existentes (pingpong, kamelon-page) já violam CQ-1/CQ-6/RFxx — corrigir os docs deles numa etapa separada? ✅ Feito na E18: ambos passam com 17/0.
