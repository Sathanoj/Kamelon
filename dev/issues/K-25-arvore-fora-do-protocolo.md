# K-25 — Reorganização da árvore feita fora do protocolo

- **Status:** corrigida (registro retroativo)
- **Severidade:** médio (processo, não código)
- **Arquivos:** `dev/CONTEXT.md` (ADR-007), `dev/PLAN.md` (E14), `dev/SESSION.md`
- **Milestone:** v0.6.1

## Síntese
- A mudança de layout (`~/Documentos/MyProjects/{Kamelon,kamelon-projects,kamelon-page,pingpong}` → `~/Documentos/MyProjects/Kamelon/*`) foi executada durante a sessão **sem** issue, sem ADR e sem etapa no `dev/PLAN.md`.
- O sintoma que a expôs: `dev:health` mostra "última ação E12" enquanto o disco já estava em outro layout — a oficina não sabia do que aconteceu.

## Decisão
- Registrar retroativamente com ADR-007, etapa E14 e prova (árvore, symlink, `kprojects status`, `validate`, `release-check`, sync do `kamelon-page`).
- Não reverter: a mudança está correta e verificada; o que faltava era o registro.

## Critério de aceite
- ADR-007 descreve a árvore e as consequências aceitas.
- E14 no `dev/PLAN.md` com prova executada.
- `dev/SESSION.md` com a ação e o próximo passo corretos.
