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
| K-04 | Sem caminho de upgrade (manifest, uninstall, backup, merge) | alto | **verificar** (implementada v0.0.3) |
| K-06 | `.claude-plugin/marketplace.json` fora do schema | médio | **verificar** (implementada v0.0.3) |
| K-07 | Modo B (subpasta) não funcional | alto | **verificar** (implementada v0.0.3 + auto-detecção v0.0.4) |
| K-09 | Governança não verificável por máquina | alto | aberta |
| K-10 | Regras duplicadas em AGENTS.md + protocolos | médio | aberta |
| K-11 | Sem checkpoint de git por etapa (rollback) | médio | aberta |
| K-13 | Validações divergentes; CI não testa instaladores | médio | aberta |
| K-14 | `validate` aprova instalação parcial | médio | aberta |
| K-15 | Licença e arquivos de comunidade (Apache-2.0 ok, falta CONTRIBUTING etc.) | médio | aberta |
| K-17 | Histórico de ciclos/docs destrutível + teto de contexto | médio | aberta |
| K-18 | Fonte única de integrações, perfis, i18n | futuro | aberta |

**Arquivadas:** K-01, K-02, K-03, K-05, K-08, K-12, K-16, K-19 (em `_arquivo/`).

---

**Observação:** K-04, K-06, K-07 foram implementadas durante a v0.0.3/v0.0.4. Precisam de verificação (rodar teste, comitar prova e arquivar). O registro delas como "abertas" no índice original foi um erro de triagem — o código existe e os commits de implementação estão no log.