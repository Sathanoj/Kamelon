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
| K-17 | Histórico de ciclos/docs destrutível + teto de contexto | médio | corrigida (E21–E25 aguardando aceite) |
| K-18 | Fonte única de integrações, perfis, i18n | futuro | aberta |
| K-27 | Template do `SESSION.md` nasce reprovando no CQ-4 | baixo | corrigida (E19 aguardando aceite) |

**Arquivadas (em `_arquivo/`):** K-01 a K-08, K-11, K-12, K-16, K-19, K-20, K-21 (até v0.5.1), K-22, K-23, K-24 (v0.6.x), K-10, K-13, K-14, K-15, K-26 (revisão de 2026-12-12) e K-09, K-25 (fechadas por E17/E20 e E14).

> **Histórico do índice:** a linha antiga afirmava "K-09 a K-15 arquivadas" — falso. Em 2026-12-12 as cinco foram revisadas com evidência (K-26): quatro corrigidas e arquivadas, K-09 reduzida ao que continuava sem verificação automática. A K-09 fechou de vez com E17 (prova, resultado visível, `RFxx`, BRD/TRD) e E20 (aceite humano por etapa).

---

**Observação:** K-04, K-06, K-07 foram implementadas entre v0.0.3 e v0.0.4. Verificadas e arquivadas em 2026-12-09.