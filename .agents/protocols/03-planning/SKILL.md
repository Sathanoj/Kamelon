---
name: 03-planning
description: Quebra os requisitos técnicos e de negócio em etapas atômicas no docs/PLAN.md com critérios de aceite claros.
---

# Protocolo 03: Planejamento em Micro-Etapas

## Objetivo
Transformar `docs/BRD.md` e `docs/TRD.md` (ou o pedido de alteração em legado) em um checklist executável e testável em `docs/PLAN.md`.

## Passos de Execução
1. **Leitura de Base:** Leia `docs/CONTEXT.md`, `docs/BRD.md` e `docs/TRD.md`.
2. **Análise de Impacto (Obrigatória se for Projeto em Andamento):**
   - Liste no topo do plano quais arquivos existentes serão tocados e quais módulos dependentes correm risco de regressão.
3. **Criação de `docs/PLAN.md`:** Copie o template `assets/PLAN.md` e divida o trabalho em **Etapas Pequenas e Sequenciais** (ex.: Etapa 1: Estrutura base e dependências; Etapa 2: Modelos e persistência; Etapa 3: Regras de negócio...).
   - Cada etapa deve conter obrigatoriamente:
     - **Status:** `[ ] Pendente`
     - **Objetivo:** O que será entregue nesta fatia.
     - **Arquivos:** Lista exata de arquivos a criar ou modificar.
     - **Critério de Aceite:** Comando exato ou ação prática para o humano testar e validar.
4. **Portão de Autorização (Bloqueio):**
   - Apresente o resumo das etapas ao usuário e peça aprovação:
     > "Plano gerado em `docs/PLAN.md` com [N] etapas. Autoriza eu iniciar a execução da **Etapa 1**?"
5. **Transição de Estado:**
   - Somente após aprovação, atualize `docs/SESSION.md` para `Estado Atual: EXECUTION | Etapa Ativa: 1` e acione `.agents/protocols/04-execution/SKILL.md`.