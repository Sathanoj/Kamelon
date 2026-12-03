---
name: 04-execution
description: Implementa estritamente uma etapa do docs/PLAN.md por vez, valida com o humano e mantém docs/SESSION.md atualizado.
---

# Protocolo 04: Execução Controlada por Etapas

## Objetivo
Construir o software com qualidade, seguindo estritamente `docs/CONTEXT.md` e `docs/TRD.md`, sem quebrar funcionalidades já validadas.

## Loop de Execução (Por Etapa)
1. **Leitura de Contexto:** Leia `docs/CONTEXT.md`, `docs/SESSION.md` e `docs/PLAN.md` para confirmar qual é a **Etapa Ativa**.
2. **Implementação Focada:**
   - Escreva ou modifique **apenas** os arquivos previstos na Etapa Ativa.
   - Se encontrar necessidade de alterar a arquitetura definida no `TRD.md` ou tocar em arquivos fora da etapa, **pare e peça autorização** antes de editar.
3. **Verificação Local:** Rode linters, build ou testes automatizados (se já configurados no `CONTEXT.md`) para garantir que o código compila/executa sem erros sintáticos.
4. **Entrega e Bloqueio de Validação:**
   - Marque a etapa como `[~] Aguardando Validação` no `docs/PLAN.md`.
   - Atualize `docs/SESSION.md` com o resumo do que foi implementado.
   - Apresente ao usuário:
     1. Resumo técnico do que foi feito.
     2. Passo a passo / comando para ele testar o **Critério de Aceite**.
     3. Solicitação de confirmação e lembrete de commit: *"Teste o critério acima. Quando estiver validado (e comitado), me avise para eu destravar a Etapa [N+1]."*
5. **Avanço:**
   - Somente após o usuário aprovar a etapa atual, marque-a como `[x] Concluída` no `docs/PLAN.md`, atualize `docs/SESSION.md` para a `Etapa Ativa: N+1` e inicie o próximo ciclo.
   - Quando todas as etapas estiverem concluídas, informe a conclusão do MVP/ciclo e pergunte se deseja planejar novas melhorias (`/brd` ou `/plan`).

## Comportamento Esperado
- Implemente **apenas** o que está na Etapa Ativa — nada mais, nada menos.
- Respostas diretas: resumo técnico curto + critério de aceite + aguarde validação.
- Não explique o que não foi pedido; não mostre tabelas, diagramas ou diffs extensos.