# K-26 — MCP escrita (`submit`): só depois de medir o uso real da leitura

- **Status:** descartada — avaliada em 2026-12-23 (opção C)
- **Severidade:** baixo
- **Arquivos:** `packages/mcp/` (novo pacote), `lib/core/documents/` (writer), `dev/PLAN.md` (contrato da etapa)
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E35`

## Sintoma
Depois da E34 o agente consegue **ler** o estado por protocolo, mas continua **escrevendo** à mão em `SESSION.md` e `PLAN.md`. A escrita via MCP é a última peça — e a mais arriscada: é a única que pode marcar uma etapa como concluída.

## Evidência
```bash
$ rg -n "step submit|submit" bin/kamelon.js
# ausente antes da E33: a escrita de estado é instrução textual ao agente

$ rg -n "approved" lib/ bin/
# nenhuma ocorrência: aprovação não tem representação verificável hoje
```

## Causa (hipótese)
A ordem natural de quem projeta MCP é "expor tudo". Expor escrita antes de saber se as ferramentas de leitura são usadas produz superfície de risco sem evidência de valor.

## Impacto
- Se a escrita for exposta sem trilha, `approved: true` vindo de um agente vira prova falsa (CQ-1).
- Escrita concorrente humano × agente corrompe o estado sem aviso.
- Um Tool mal desenhado hoje vira contrato difícil de retirar depois (D10: quebra em PLAN/SESSION = major).

## Opções de correção
- **A.** Tool `submit` que **só** registra a entrega (prova + resumo), delega ao writer da E33 e devolve `NEEDS_APPROVAL`; aprovação continua exclusiva da CLI. *(recomendada — D6)*
- **B.** Tool de escrita completa, incluindo aprovação (contradiz D6 — descartada na decisão).
- **C.** Não expor escrita por MCP: o agente chama `kamelon step submit` pelo terminal (funciona hoje, zero superfície nova).

## Critério de aceite (observável)
`submit` via MCP grava exatamente o mesmo que `kamelon step submit` na CLI (mesmo hash, mesma linha no `## Log`), retorna `NEEDS_APPROVAL` e **não** consegue produzir `[x]`. Conflito de escrita devolve `DOCUMENT_WRITE_CONFLICT`. A decisão de manter ou remover a Tool é tomada com **número de uso real** das ferramentas de leitura da E34, registrado no `dev/PLAN.md`.

## Perguntas abertas
1. Qual métrica decide manter a Tool: número de chamadas, projetos que a usam, ou nenhuma regressão na E34?
2. `reject` também vira Tool, ou continua só na CLI (é decisão humana)?
3. O Tool precisa recusar quando `audit` acusou arquivos fora do escopo, ou só avisar?
4. Se a métrica desaprovar a Tool, a etapa `E35` fica `[x]` como "avaliada e não implementada"? (proposta: sim, com a decisão registrada — não é pendência perpétua)
5. Identidade do aprovador nunca chega pelo MCP — como o adaptador explica isso ao agente sem parecer bug?

## Decisão
**D3** + **D6** + **D7** + **D8** — escrita por MCP é a última entrega e não inclui aprovação. Etapa `E35`; depende da `E34`. Se a medição não justificar, a etapa se encerra com a decisão registrada (opção C).

## Resultado (E35 — 2026-12-23)
Medição: `node packages/mcp/metrics.js` → **0 chamada(s)** reais (arquivo `packages/mcp/.usage.jsonl` ausente desde a E34; só houve chamadas sintéticas de teste via stdin). A instrumentação passa a registrar cada chamada (`KAMELON_MCP_USAGE` / `.usage.jsonl`, gitignored) para futura reavaliação.
**Opção C aplicada:** `kamelon_submit` **não** é exposta como Tool MCP. O agente chama `kamelon step submit` pelo terminal — mesmo caso de uso, zero superfície nova. Aprovação continua exclusiva da CLI com confirmação interativa (D6). Etapa `E35` encerrada como "avaliada e não implementada".
