---
name: 04-execution
description: Implementa estritamente uma etapa do docs/PLAN.md por vez, registra prova de verificação, valida com o humano (dupla aprovação) e mantém docs/SESSION.md atualizado.
---

# Protocolo 04: Execução Controlada por Etapas

## Objetivo
Construir o software com qualidade, seguindo estritamente `docs/CONTEXT.md` e `docs/TRD.md`, sem quebrar funcionalidades já validadas. Toda etapa é concluída por **dupla aprovação**: prova registrada + validação humana.

## Estados de Etapa (padrão)
- `[ ] Pendente` — ainda não implementada.
- `[~] Entrega pronta` — implementada, com prova registrada (ou bloqueio declarado); aguarda o humano.
- `[x] Concluída` — prova registrada + confirmação humana.

## Loop de Execução (Por Etapa)
1. **Leitura de Contexto:** Leia `docs/CONTEXT.md`, `docs/SESSION.md` e `docs/PLAN.md` para confirmar qual é a **Etapa Ativa**. Se a etapa anterior não está `[x] Concluída`, **pare** — não avance.

2. **Implementação Focada:**
    - Escreva ou modifique **apenas** os arquivos previstos na Etapa Ativa.
    - Se encontrar necessidade de alterar a arquitetura definida no `TRD.md` ou tocar em arquivos fora da etapa, **pare e peça autorização** antes de editar.

3. **Verificação e Prova:**
    - Rode a verificação automatizada definida no plano (build/test/lint/validação).
    - **Registre a PROVA** em `docs/PLAN.md` e `docs/SESSION.md`: comando executado + resultado (saída resumida).
    - **Ferramenta falhou por ambiente/conflito** (ex.: versões incompatíveis)? Registre como **bloqueio declarado**. **Não** contorne validando "manualmente" por conta própria (Contrato de Qualidade nº 3).

3.5. **Auto-Verificação Obrigatória (Antes de chamar o humano):**
    Antes de marcar `[~] Entrega pronta`, a IA **deve** rodar esta checklist contra o `PLAN.md` da etapa ativa:
    1. **Critério de aceite coberto?** Para cada critério observável da etapa: "Eu testei X e confirmei Y" (registre o teste manual/automatizado).
    2. **Contraste/acessibilidade?** Se a etapa toca UI: conferiu tokens de cor no TRD vs. implementado?
    3. **Navegação de teclado?** Se a etapa toca menu/UI: testou todas as teclas da matriz do TRD?
    4. **Regressão?** Rodou build/lint/test do projeto inteiro (não só da etapa)?
    5. **Dados reais?** Anti-Placeholder conferido — zero placeholders em itens essenciais.
    **Se qualquer item falhar → NÃO chame o humano. Corrija e re-teste.**
    Só após passar tudo: marque `[~] Entrega pronta` e apresente ao humano.

4. **Check Anti-Placeholder:**
    - Confira se a etapa depende de dados reais do cliente (nome, domínio, URLs, mídia, conteúdo). Se algum dado real está faltando → a etapa fica `[~] Aguardando dados do cliente`, e você **pede os dados ao usuário** — nunca inventa placeholder e conclui.

5. **Entrega e Bloqueio de Validação:**
    - Marque a etapa como `[~] Entrega pronta` no `docs/PLAN.md` (com a prova ou o bloqueio declarado).
    - Atualize `docs/SESSION.md` com o resumo do que foi implementado.
    - Apresente ao usuário:
      1. Resumo técnico curto do que foi feito.
      2. O **Critério de Aceite observável** — em linguagem do cliente, o que ele vai VER/testar.
      3. Solicitação de confirmação: *"Teste o critério acima. Validou? Se sim, me confirme para eu marcar como concluída. Se algo falhou, me diga o que você esperava e não aconteceu."*

6. **Validação Humana (Dupla Aprovação):**
    - **Validou (SIM):** marque `[x] Concluída`, atualize `docs/SESSION.md` para `Etapa Ativa: N+1` e inicie o próximo ciclo.
    - **Não validou / ressalva (NÃO):** **Loop de Reprovação** —
      1. Registre o **motivo da reprovação** em `docs/PLAN.md` e `docs/SESSION.md` (o que o usuário esperava e não aconteceu).
      2. Relê o critério de aceite, investigue a causa e **corrija**.
      3. Re-entregue com nova prova. A etapa N+1 **fica travada** até o `[x]`.
    - Quando todas as etapas estiverem `[x] Concluída`, informe a conclusão do MVP/ciclo e pergunte se deseja planejar novas melhorias (`/brd` ou `/plan`).

## Comportamento Esperado
- Implemente **apenas** o que está na Etapa Ativa — nada mais, nada menos.
- **Você nunca se auto-valida:** `[x]` só existe com confirmação humana. Sem confirmação, a entrega permanece `[~]`.
- Respostas diretas: resumo curto + critério observável + aguarde validação.
- **Anti-hedging:** não descreva o que foi feito com "quando suportado", "se necessário" ou "ou similar" — descreva o que existe e o que o usuário verá.
- Não explique o que não foi pedido; não mostre tabelas, diagramas ou diffs extensos.
