---
name: 03-planning
description: Quebra os requisitos técnicos e de negócio em etapas atômicas no docs/PLAN.md com resultados visíveis e critérios de aceite observáveis.
---

# Protocolo 03: Planejamento em Micro-Etapas

## Objetivo
Transformar `docs/BRD.md` e `docs/TRD.md` (ou o pedido de alteração em legado) em um checklist executável e testável em `docs/PLAN.md`, onde **toda etapa tem resultado visível** e critério de aceite observável pelo humano.

## Passos de Execução
1. **Leitura de Base:** Leia `docs/CONTEXT.md`, `docs/BRD.md` e `docs/TRD.md`.
2. **Análise de Impacto (Obrigatória se for Projeto em Andamento):**
   - Liste no topo do plano quais arquivos existentes serão tocados e quais módulos dependentes correm risco de regressão.
3. **Criação de `docs/PLAN.md`:** Copie o template `assets/PLAN.md` e divida o trabalho em **Etapas Pequenas e Sequenciais**. O template nasce com `—` em todos os campos: **substitua cada `—` por conteúdo real** antes de apresentar o plano (`kamelon check-docs` trata `—`, `...` e `???` como campo vazio).
   - Cada etapa deve conter obrigatoriamente:
     - **Status:** `[ ] Pendente` (estados padrão acima).
     - **Objetivo:** O que será entregue nesta fatia.
     - **Resultado Visível (obrigatório):** O que o humano vai VER ou experimentar ao final da etapa. Etapa sem resultado visível **não existe** — estrutura pura (favicons, sitemap, diretórios) vem sempre acompanhada do primeiro elemento visível.
     - **Arquivos:** Lista exata de arquivos a criar ou modificar.
      - **Critério de Aceite (observável e específico):** Ação do HUMANO para validar, **com teclas/inputs exatos**. Exemplos:
        - ✅ "Pressione ↑/↓ no menu — o item destacado muda; pressione Enter — o jogo inicia"
        - ✅ "Texto do placar tem contraste ≥4.5:1 contra o fundo (WCAG AA)"
        - ❌ "menu navegável por teclado" (vago)
        - ❌ "cores neon bonitas" (subjetivo)
        **Proibido** "quando suportado", "se necessário", "ou similar" para itens essenciais (CQ-5).
     - **Prova (verificação):** Comando automatizado (build/test/lint/validação) que a IA deve rodar e registrar o resultado. Se o ambiente não permite rodar, a etapa registra **bloqueio declarado** — não substitui a validação humana (CQ-3).
     - **Validação Humana:** `—` enquanto a etapa não tiver aceite; ao marcar `[x]`, escreva `validada em <AAAA-MM-DD>`. Esta é a segunda assinatura do CQ-1 — `[x]` sem "validada" reprova, e `[~]` com "validada" também (contradição: já é aceite, deveria ser `[x]`).
     - **Checkpoint:** `git rev-parse --short HEAD` antes de começar a etapa (vazio quando não há git).
     - **Commit:** sha curto do `feat: etapa N — <título>` gravado depois da validação humana.
     - **Dados do cliente (se houver):** Dados reais necessários (nome, domínio, URLs, mídia). Sem eles, a etapa não pode ser concluída (CQ-4).
4. **Contrato de Aceite (revisão do plano):** Ao apresentar o plano, confira que **todo RFx do BRD está coberto por pelo menos uma etapa** e que cada etapa tem critério observável e específico (CQ-5, CQ-6). Requisito sem etapa = plano incompleto.
5. **Portão de Autorização (Bloqueio):**
   - Apresente o resumo das etapas ao usuário e peça aprovação:
     > "Plano gerado em `docs/PLAN.md` com [N] etapas, todas com resultado visível. Autoriza eu iniciar a execução da **Etapa 1**?"
6. **Transição de Estado:**
   - Somente após aprovação, atualize `docs/SESSION.md` para `Estado Atual: EXECUTION | Etapa Ativa: 1` e acione `MOTOR_DIR/.agents/protocols/04-execution/SKILL.md`.