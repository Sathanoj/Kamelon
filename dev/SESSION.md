# SESSION — Oficina do Motor Kamelon

**Estado Atual:** `DEV`
**Modo:** MOTOR_DEV
**Versão do Motor (package.json):** 0.7.0
**Último Commit Auditado:** main (HEAD)
**Última Ação:** K-18.1 (`E27a`/`E27b`/`E27c`) e K-19/E0 entregues — `kamelon render` com conflito/--force/idempotência, `install.sh`/`install.ps1` delegando ao gerador (fallback estático sem Node), `integrations/` no npm `files[]`; decisões arquiteturais em `dev/evolucao-MCP/DECISOES.md` (D1–D10), docs revisados, issue K-19 aberta, roadmap E28–E35 no PLAN.
**Prova:** `test` 56/0 (1 skip de rede) · `validate` 45/0 · `release-check` 125/0 · `install.sh --dry-run` gera 4 integrações sem escrever

**Próximo Passo:** aceite humano de E27 e E28 (marcar `[x]`) — depois `E29` (baseline `kamelon report`).

---

## Backlog aberto

| ID | Título | Severidade | Status |
|---|---|---|---|
| K-18 | Fonte única de integrações + render | futuro | entrega pronta (E27) |
| K-19 | Camada Documental e Core: centralizar o que já existe | alto | decidida (E28 entregue) |

**Corrigidas aguardando confirmação remota:** K-22 (CI × tag antiga), K-23 (ecossistema motor-dev).
**Arquivadas:** K-20, K-11, K-21 (v0.5.1).
