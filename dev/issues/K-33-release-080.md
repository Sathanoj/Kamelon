# K-33 — Fechamento v0.8.0 (K-18 + K-19 + MCP MVP)

- **Status:** aberta
- **Severidade:** médio
- **Arquivos:** `package.json`, `.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json`, `CHANGELOG.md`, `README.md`, `dev/SESSION.md`, `dev/PLAN.md`
- **Origem:** varredura do MVP MCP (2026-12-25) · decisão do dono do motor

## Sintoma
Não há release desde a 0.7.0: K-18 (`render`) e K-19 (E28–E36) estão no `main`, mas a versão continua 0.7.0; o CHANGELOG não tem 0.8.0; o PLAN chamava o ciclo K-19 de "v0.9.0" (corrigido para v0.8.0 em 2026-12-25, ver ADR-011).

## Evidência
```bash
$ node -e "console.log(require('./package.json').version)"   # 0.7.0
$ grep -n "0\.8\.0" CHANGELOG.md                             # vazio
$ grep -rn "0\.9\.0" dev/PLAN.md                              # era a linha 64 (corrigida)
```

Decisão (ADR-011, 2026-12-25): **v0.8.0 fecha quando o MCP estiver funcional** — K-18 + K-19 juntos; a varredura abriu K-28..K-32.

## Critério de aceite (observável)
K-28..K-32 resolvidas · `npm run check` verde com a versão nova · versão 0.8.0 sincronizada em `package.json`, `plugin.json`, README, CHANGELOG, `dev/SESSION.md` · tag anotada `v0.8.0` só depois do aceite humano.
