# K-24 — `kamelon step submit|approve|reject`: escrita segura e aprovação rastreável

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** alto
- **Arquivos:** `bin/kamelon.js`, `lib/core/documents/` (writer), `.agents/protocols/04-execution/SKILL.md`, `test/kamelon.test.js`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E33`

## Sintoma
O estado da etapa é escrito à mão pelo agente em `SESSION.md` e `PLAN.md`, e a "aprovação humana" é uma frase no documento. Se o agente escrever e o humano também, o último a salvar vence — sem aviso.

## Evidência
```bash
$ rg -n "SESSION.md" .agents/protocols/04-execution/SKILL.md
28:  - **Registre a PROVA** em `docs/PLAN.md` e `docs/SESSION.md`...
46:  - Registre a entrega no diário do `docs/SESSION.md` (`## Log`, append-only)...
48:  - Atualize `docs/SESSION.md` com o resumo do que foi implementado.
58:  3. Acrescente ao `## Log` do `docs/SESSION.md`: `- <data> · Etapa N [x] · validada`.
# 4 instruções de escrita manual, nenhuma operação semântica
```

## Causa (hipótese)
A escrita nunca foi um caso de uso do motor: era instrução para o agente. Sem operação, não há hash, não há conflito, não há origem da aprovação.

## Impacto
- CQ-1 depende de disciplina do agente para registrar a prova.
- `approved: true` vindo do agente (hoje ou via MCP amanhã) não prova nada.
- Edição concorrente humano × agente corrompe o estado silenciosamente.

## Opções de correção
- **A.** `step submit|approve|reject` na CLI, com hash otimista, escrita atômica e registro no `## Log`. *(recomendada)*
- **B.** Manter escrita manual e só validar depois (`check-docs` já faz parte).
- **C.** Expor a escrita pelo MCP primeiro (D3/D6 dizem o contrário: aprovação nunca como Tool).

## Critério de aceite (observável)
`[x]` só existe com aprovação registrada pela CLI (confirmação interativa); aprovação grava hash do bloco de prova + `git HEAD` + origem; edição externa no meio da operação produz `DOCUMENT_WRITE_CONFLICT` em vez de sobrescrita; o `## Log` recebe uma linha por operação.

## Perguntas abertas
1. O hash de prova cobre o bloco `### Etapa N` inteiro ou só os campos Prova/Critério?
2. Confirmação interativa: digitar o número da etapa, ou `--yes` explícito?
3. `reject` exige motivo? (CQ-2 diz que a reprovação é registrada — sim, mas em qual campo?)
4. `approve` deve falhar quando `audit` (K-22) retornou arquivos fora do escopo?
5. Onde o motor guarda a identidade do aprovador? (Limite honesto: é trilha local, não autenticação — D6.)

## Decisão
**D6** + **D8** (histórico reaproveita `## Log`, sem segundo log). Etapa `E33`; depende da `E31`. Aprovação **não** é exposta como Tool MCP.
