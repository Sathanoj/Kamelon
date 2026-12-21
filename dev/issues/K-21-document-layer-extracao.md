# K-21 — Document Layer: extrair os parsers que já existem

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** alto
- **Arquivos:** `lib/core/documents/` (novo), `bin/kamelon.js`, `test/kamelon.test.js`, `test/fixtures/`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E30`

## Sintoma
Os mesmos três documentos são interpretados por cinco implementações independentes. Um formato novo de documento precisa ser ensinado a cada comando, e as regras divergem entre eles (um aceita, outro reprova).

## Evidência
```bash
$ rg -n "SESSION.md|PLAN.md|CONTEXT.md" bin/kamelon.js lib/*.js | wc -l
38

$ grep -n 'case "check-docs"\|case "cycle"\|case "log"\|case "status"' bin/kamelon.js
526:    case "check-docs":     # parseia SESSION + PLAN + CONTEXT
760:    case "cycle":          # conhece BRD/TRD/PLAN de forma fixa
810:    case "log":            # localiza "## Log" e separa o excedente
1064:    case "status":         # re-parseia SESSION e re-conta blocos do PLAN
```

## Causa (hipótese)
Cada comando cresceu lendo o documento de que precisava, sem uma camada comum. Não há maldade: só nunca houve a segunda pergunta.

## Impacto
- `audit` (K-22) e `context` (K-23) nasceriam como o 6º e o 7º parser.
- Divergência de interpretação entre comandos é invisível até alguém comparar saídas.

## Opções de correção
- **A.** Extrair `lib/core/documents/` como biblioteca interna (section scanner + leitores), sem mudar comportamento. *(recomendada)*
- **B.** Manter os parsers e criar os novos ao lado (duplicação permanente).
- **C.** Reescrever com AST Markdown (dependência e superfície maior que o problema).

## Critério de aceite (observável)
`check-docs`, `status`, `log rotate` e `cycle archive` passam a usar um único módulo; os 60 testes existentes continuam verdes **sem alteração de comportamento**; `bin/kamelon.js` encolhe; `lib/core/documents/` não importa nada de `bin/`.

## Perguntas abertas
1. O scanner devolve posições de linha? (necessário para erro localizável na K-24)
2. `## Log` é seção especial do scanner ou só "mais uma seção"?
3. Quais documentos reais de `pingpong` e `kamelon-page` viram fixtures — copiados, sem caminho pessoal e sem dado de cliente?
4. O scanner lê `### Etapa N` do formato atual e também o `## Etapa N` que a K-17 introduziu nos ciclos da oficina?

## Decisão
**D1** — extração com section scanner, sem AST e sem dependência. Etapa `E30`; roadmap em `dev/evolucao-MCP/DECISOES.md` §2. Nenhum documento é reescrito para caber no parser.
