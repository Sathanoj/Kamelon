---
name: find-issues
description: Auditoria crítica do motor Kamelon — levanta problemas reais com evidência reproduzível, sem reabrir o que já foi decidido.
---

# Skill: find-issues

## Contexto obrigatório (leia antes de qualquer análise)

1. `dev/CONTEXT.md` — ADRs e decisões já tomadas.
2. `dev/issues/` (abertas) + `dev/issues/_arquivo/` (fechadas) — para não duplicar.
3. `AGENTS.md` §1–§7 — o que o motor **promete**.
4. `.agents/protocols/` — o comportamento prometido passo a passo.
5. `bin/`, `lib/`, `test/` — o que o código **faz** de fato.
6. `CHANGELOG.md`, `README.md` — o que foi entregue/prometido publicamente.
7. Execute de verdade: `npm test`, `node bin/kamelon.js validate .`, `npm pack --dry-run`, `git log --oneline -20`.
8. **Registre a versão/commit auditado** no topo de cada candidata (o problema não envelhece).

## Regras de julgamento

1. **Fato × hipótese** — issue só com evidência reproduzível (comando + saída). Sem isso, é "investigação", não issue.
2. **Sintoma × causa** — descreva o sintoma observável; a causa é hipótese até provada.
3. **Já corrigido?** — cheque `_arquivo/` e o código atual antes de reportar.
4. **Já decidido?** — se há ADR no `CONTEXT.md`, não reabrir sem fato novo.
5. **Impacto real** — quem sofre: usuário final, instalador, CI ou mantenedor? Se ninguém, não é issue.
6. **Escopo** — separe bug (contra o prometido), dívida (estrutura) e ideia (futuro). Só bug/dívida entram na fila ativa.
7. **Reproduzir primeiro** — não aceite a primeira mensagem de erro: reproduza, isole, compare com o esperado.
8. **Anti-duplicação** — busque pelo sintoma no índice antes de criar; agrupe sintomas da mesma causa.
9. **Nada encontrado é resposta válida** — reporte o que foi verificado, não preencha lista.
10. **Critério antes da solução** — "você verá X" + prova; proponha o teste de regressão que falha hoje e passa depois.

## Formato de saída (uma candidata por arquivo)

```
ID: K-NN (proposto)
Título:
Severidade:      crítico | alto | médio | baixo | futuro
Versão/commit:
Sintoma:
Evidência:       comando + saída
Impacto:
Causa provável:  (hipótese)
Correção mínima:
Critério:
Teste de regressão:
Arquivos:
Status:          candidata
```

**Limite:** no máximo 5 candidatas por rodada, ordenadas por severidade.