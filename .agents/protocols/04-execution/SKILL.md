---
name: 04-execution
description: Implementa estritamente uma etapa do docs/PLAN.md por vez, registra prova de verificação, valida com o humano (dupla aprovação) e mantém docs/SESSION.md atualizado.
---

# Protocolo 04: Execução Controlada por Etapas

## Objetivo
Construir o software com qualidade, seguindo estritamente `docs/CONTEXT.md` e `docs/TRD.md`, sem quebrar funcionalidades já validadas. Toda etapa é concluída por **dupla aprovação** (ver CQ-1).

> Estados de etapa, contratos e validação são definidos em `AGENTS.md` §5 (CQ-1 a CQ-6). Referencie-os pelo ID.

## Loop de Execução (Por Etapa)
1. **Leitura de Contexto:** Leia `docs/CONTEXT.md`, `docs/SESSION.md` e `docs/PLAN.md` para confirmar qual é a **Etapa Ativa**. Se a etapa anterior não está `[x] Concluída`, **pare** — não avance.

1.5. **Checkpoint de Versão (rollback antes de tocar em código):**
    - **Detecção:** rode `git rev-parse --is-inside-work-tree`. Se falhar, o projeto **não tem git** → alerte que a etapa ficará **sem rollback**, ofereça `git init` (altamente recomendado) e, se o humano recusar, registre a recusa em `docs/SESSION.md` e siga com o aviso explícito. Git nunca é obrigatório; é sempre oferecido.
    - **Árvore limpa:** `git status --porcelain` deve sair vazio. Se houver mudanças fora da etapa, peça ao humano para commitar ou guardar com `git stash push -u -m "pre-etapa-N"`. **Nunca** descarte trabalho alheio.
    - **Branch do ciclo:** se estiver em `main`/`master`, crie **uma** branch para o ciclo inteiro: `git switch -c kamelon/ciclo-<nome>`. Se já existir uma branch `kamelon/ciclo-*` ativa, continue nela. Em qualquer outra branch, trabalhe na atual — **não** crie branch por etapa.
    - **Registro:** anote o SHA do checkpoint na etapa do `docs/PLAN.md`: `- **Checkpoint:** <sha curto>` (`git rev-parse --short HEAD`).

2. **Implementação Focada:**
    - Escreva ou modifique **apenas** os arquivos previstos na Etapa Ativa.
    - Se encontrar necessidade de alterar a arquitetura definida no `TRD.md` ou tocar em arquivos fora da etapa, **pare e peça autorização** antes de editar.

3. **Verificação e Prova:**
    - Rode a verificação automatizada definida no plano (build/test/lint/validação).
    - **Registre a PROVA** em `docs/PLAN.md` e `docs/SESSION.md`: comando executado + resultado (saída resumida).
    - **Ferramenta falhou por ambiente/conflito** (ex.: versões incompatíveis)? Registre como **bloqueio declarado** (CQ-3). **Não** contorne validando "manualmente" por conta própria.

3.5. **Auto-Verificação Obrigatória (Antes de chamar o humano):**
    Antes de marcar `[~] Entrega pronta`, a IA **deve** rodar esta checklist contra o `PLAN.md` da etapa ativa:
    1. **Critério de aceite coberto?** Para cada critério observável da etapa: "Eu testei X e confirmei Y" (registre o teste manual/automatizado).
    2. **Contraste/acessibilidade?** Se a etapa toca UI: conferiu tokens de cor no TRD vs. implementado?
    3. **Navegação de teclado?** Se a etapa toca menu/UI: testou todas as teclas da matriz do TRD?
    4. **Regressão?** Rodou build/lint/test do projeto inteiro (não só da etapa)?
    5. **Dados reais?** Anti-Placeholder conferido — zero placeholders em itens essenciais.
    **Se qualquer item falhar → NÃO chame o humano. Corrija e re-teste.**
    Só após passar tudo: marque `[~] Entrega pronta` e apresente ao humano.

4. **Check Anti-Placeholder (CQ-4):**
    - Confira se a etapa depende de dados reais do cliente (nome, domínio, URLs, mídia, conteúdo). Se algum dado real está faltando → a etapa fica `[~] Aguardando dados do cliente`, e você **pede os dados ao usuário** — nunca inventa placeholder e conclui.

5. **Entrega e Bloqueio de Validação:**
    - Marque a etapa como `[~] Entrega pronta` no `docs/PLAN.md` (com a prova ou o bloqueio declarado).
    - Registre a entrega no diário do `docs/SESSION.md` (`## Log`, append-only — nunca apague linha): `- <AAAA-MM-DD> · Etapa N [~] · prova: <resumo>`.
    - Se o diário passar de **40 entradas**, rode `kamelon log rotate`: o excedente vai para `docs/archive/log-<ano>.md` e o `SESSION.md` volta a ~1,3 mil tokens (`kamelon check-docs` reprova acima de 40).
    - Atualize `docs/SESSION.md` com o resumo do que foi implementado.
    - Apresente ao usuário:
      1. Resumo técnico curto do que foi feito.
      2. O **Critério de Aceite observável** — em linguagem do cliente, o que ele vai VER/testar.
      3. Solicitação de confirmação: *"Teste o critério acima. Validou? Se sim, me confirme para eu marcar como concluída. Se algo falhou, me diga o que você esperava e não aconteceu."*

6. **Validação Humana (Dupla Aprovação):**
    - **Validou (SIM):**
      1. Proponha o commit da etapa: `feat: etapa N — <título>`. Execute `git commit` **somente após o OK do humano** — commit assistido, nunca silencioso.
      2. Registre o SHA em `docs/PLAN.md` (`- **Commit:** <sha curto>`), preencha `- **Validação Humana:** validada em <AAAA-MM-DD>` e marque `[x] Concluída`.
      3. Acrescente ao `## Log` do `docs/SESSION.md`: `- <AAAA-MM-DD> · Etapa N [x] · validada`.
      3. Atualize `docs/SESSION.md` para `Etapa Ativa: N+1` e inicie o próximo ciclo.
    - **Não validou / ressalva (NÃO):** **Loop de Reprovação** —
      1. Mostre o impacto: `git diff <checkpoint>..HEAD --stat`. Sem git, compare pelo que a etapa alterou.
      2. **Só reverta com autorização explícita do humano:** `git reset --hard <checkpoint>` ou `git checkout -- <arquivos da etapa>`. Sem o OK, a etapa permanece aplicada e você corrige por cima.
      3. Registre o **motivo da reprovação** em `docs/PLAN.md` e `docs/SESSION.md` (o que o usuário esperava e não aconteceu).
      4. Relê o critério de aceite, investigue a causa e **corrija**.
      5. Re-entregue com nova prova. A etapa N+1 **fica travada** até o `[x]`.
    - Quando todas as etapas estiverem `[x] Concluída`, **ofereça o fechamento do ciclo**: `git switch <branch original> && git merge --no-ff kamelon/ciclo-<nome>` e, após o merge confirmado, `git branch -d kamelon/ciclo-<nome>` — sempre com confirmação do humano. Em seguida, informe a conclusão do MVP/ciclo e pergunte se deseja planejar novas melhorias (`/brd` ou `/plan`).

## Comportamento Esperado
- Implemente **apenas** o que está na Etapa Ativa — nada mais, nada menos.
- **Checkpoint antes de codar:** uma branch por ciclo (`kamelon/ciclo-*`) e um commit por etapa validada. Git é altamente recomendado, nunca imposto — sem repositório, o aviso de "sem rollback" fica registrado (passo 1.5).
- **Você nunca se auto-valida:** `[x]` só existe com confirmação humana (CQ-1). Sem confirmação, a entrega permanece `[~]`.
- Respostas diretas: resumo curto + critério observável + aguarde validação.
- **Anti-hedging (CQ-5):** não descreva o que foi feito com "quando suportado", "se necessário" ou "ou similar" — descreva o que existe e o que o usuário verá.
- Não explique o que não foi pedido; não mostre tabelas, diagramas ou diffs extensos.
