# Triagem de Issues — Oficina do Motor Kamelon

Pasta **versionada** (`dev/issues/`). Serve para trabalharmos as pendências do motor **ponto a ponto**, com espaço para perguntas e decisões antes de qualquer código ser tocado.

> A raiz original `issues/` era gitignored e foi migrada para cá. Issues fechadas vão para `_arquivo/`.

## Convenção

- Um arquivo por issue: `K-NN-slug-curto.md` (numeração imutável — não reutilize IDs).
- Campos fixos no topo: **Status**, **Severidade**, **Arquivos**, **Milestone**.
- Status: `aberta` → `em análise` → `decidida` → `em execução` → `corrigida` (com prova) → `descartada`.
- Cada issue termina em **Decisão**, preenchida só depois da conversa.
- Nada é implementado enquanto a issue não estiver `decidida` (ou, no fluxo MOTOR_DEV, com etapa e prova definidas).

## Fluxo de trabalho (MOTOR_DEV)

1. **Candidata** — proposta pela skill `find-issues` ou por você.
2. **Aberta** — você promove candidata a issue (ou cria direto).
3. **Decisão** — registrada brevemente em `dev/CONTEXT.md` ou no próprio arquivo.
4. **Etapa** — vira item em `dev/PLAN.md` com critério e prova.
5. **Prova** — implemento, mostro comando + saída.
6. **Arquivamento** — fecha no índice e move para `_arquivo/`.

## Índice Atual

| ID | Título | Severidade | Status |
|----|--------|-----------|--------|
| K-28 | MCP: config gerada inválida e colide com o plugin do Claude | alto | corrigida (E37) |
| K-29 | MCP: adaptador não é instalável pelo usuário | alto | corrigida (E37) |
| K-30 | MCP: servidor não portável entre topologias + arestas de MVP | médio | corrigida (E37) |
| K-31 | MCP: documentação ausente (README/CHANGELOG) | médio | corrigida (E39) |
| K-32 | MCP: gate não cobre o adaptador; falta teste com cliente real | médio | corrigida (E38) |
| K-33 | Fechamento v0.8.0 (K-18 + K-19 + MCP MVP) | médio | corrigida (E40) |
| K-34 | Publicação congruente: tarball npm × tag (0.8.1) | baixo | corrigida (E41) |

### Ciclo K-19 — histórico do roadmap (E28–E36 concluídas e arquivadas)

| ID | Título | Etapa | Depende de | Status |
|----|--------|-------|-----------|--------|
| K-19 | Camada Documental e Core: centralizar o que já existe | E28 | — | arquivada |
| K-20 | `kamelon report` v0: baseline antes de mudar | E29 | — | arquivada |
| K-21 | Document Layer: extrair os parsers existentes | E30 | K-20 | arquivada |
| K-22 | `kamelon audit`: o que mudou × escopo da etapa | E31 | K-21 | arquivada |
| K-23 | `kamelon context --for <etapa>`: pacote fatiado | E32 | K-21 | arquivada |
| K-24 | `step submit\|approve\|reject`: escrita e aprovação | E33 | K-22 | arquivada |
| K-25 | `@kamelon/mcp` leitura: estado sem ler 4 arquivos | E34 | K-23, K-24 | arquivada |
| K-27 | `dev:health` executável e índice de issues verificado | E36 | — | arquivada |
| K-26 | MCP escrita (`submit`) — avaliada e não implementada (opção C) | E35 | K-25 | descartada |

> Decisões que governam a bateria: `dev/evolucao-MCP/DECISOES.md` (D1–D10). Ordem inegociável: baseline → refatoração → auditoria → contexto → escrita → MCP.

**Arquivadas (em `_arquivo/`):** K-01 a K-08, K-11, K-12, K-16, K-19, K-20, K-21 (até v0.5.1), K-22, K-23, K-24 (v0.6.x), K-10, K-13, K-14, K-15, K-26, K-09, K-25 (v0.7.0), K-17, K-27 (v0.7.0), K-18 (v0.8.0 — E27 aprovada em 2026-12-20), K-27 (E36 — dev-health executável, 2026-12-23), K-26 (E35 — avaliada e não implementada, 2026-12-23), K-19 (E28–E36 — ciclo concluído, 2026-12-25), K-28 (E37 — config 2 clientes, 2026-12-25), K-29 (E37 — pacote público, 2026-12-25), K-30 (E37 — tools renomeadas, 2026-12-25), K-31 (E39 — docs, 2026-12-25), K-32 (E38 — gate + protocolo, 2026-12-25), K-33 (E40 — release v0.8.0, 2026-12-25), K-34 (E41 — publicação congruente v0.8.2, 2026-12-25).

---

**Observação:** K-04, K-06, K-07 foram implementadas entre v0.0.3 e v0.0.4. Verificadas e arquivadas em 2026-12-09.