# K-20 — `kamelon report` v0: a fotografia antes de qualquer mudança

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** médio
- **Arquivos:** `bin/kamelon.js` (novo `case "report"`), `test/kamelon.test.js`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E29`

## Sintoma
Não existe uma fotografia do estado atual dos documentos. Toda afirmação de melhoria ("o contexto diminuiu", "a rastreabilidade aumentou") é fé, não medição — e a próxima etapa do ciclo é justamente uma refatoração que promete melhorar números que ninguém registrou.

## Evidência
```bash
$ rg -n "report" bin/kamelon.js
# nenhuma ocorrência: o comando não existe
$ node bin/kamelon.js help | grep -c report
0
$ grep -c "^### " dev/PLAN.md
36          # etapas que hoje ninguém conta de forma padronizada
```

## Causa (hipótese)
Cada comando nasceu para responder uma pergunta operacional (validar, mostrar estado, rotacionar). Medição agregada nunca foi uma pergunta operacional até agora.

## Impacto
- Sem baseline, a E30 (extração) e a E32 (contexto) não podem provar ganho.
- Contradiz a prática do ADR-008, que decidiu markdown × SQLite **medindo** gzip.

## Opções de correção
- **A.** Comando `kamelon report` só leitura, contagens sobre os documentos existentes. *(recomendada)*
- **B.** Embutir as contagens no `kamelon status` (mistura estado da sessão com diagnóstico histórico).
- **C.** Planilha manual por projeto (não versionada, não reproduzível).

## Critério de aceite (observável)
`kamelon report` roda em `pingpong` e `kamelon-page`, imprime contagens (etapas, provas, aprovadas, placeholders, requisitos, referências, linhas por documento, dias entre aprovações lidas do `## Log`) e **não altera nenhum arquivo**. Linhas/caracteres aparecem rotulados como estimativa, nunca como tokens.

## Perguntas abertas
1. Saída só texto, ou `--json` para comparação entre execuções?
2. "Dias entre aprovações" deriva das datas do `## Log` — e quando o projeto não tem Log (anterior à K-17)?
3. O relatório entra no gate (`npm run check`) ou é só sob demanda?

## Decisão
**D8** — baseline antes da refatoração. Etapa `E29` do `dev/PLAN.md`; roadmap em `dev/evolucao-MCP/DECISOES.md` §2. Medição é pré-requisito da `E30`, não opcional.
