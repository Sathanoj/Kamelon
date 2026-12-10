# CONTEXT — Contexto da Oficina do Motor

## ADRs (Architecture Decision Records)

### ADR-001: Motivo de `dev/` em vez de `docs/`
`docs/` é a convenção do **produto** que o motor cria nos projetos. A oficina usa `dev/` para que o limite entre o que é motor (vai para o usuário) e o que é desenvolvimento do motor (não vai) seja **óbvio no nome da pasta** e verificável por CI.

### ADR-002: Skills de oficina em `dev/skills/`
Diferente de `.agents/skills/`, que embarca no npm. As skills de oficina não entram nas configs que embarcam (`.opencode/opencode.json`, `plugin.json`, `.vscode/settings.json`). O `dev/MOTOR_DEV.md` é o índice pelo qual a IA descobre as skills sob demanda.

### ADR-003: Motivo da branch `feat/dev-oficina`
A primeira entrega da oficina é uma mudança estrutural que toca `AGENTS.md` e `.gitattributes`. Fica em branch separada para revisão antes de mergear em `main`.

### ADR-004: Três comportas anti-vazamento
1. `package.json` → `files[]` não inclui `dev/`.
2. `.gitattributes` → `export-ignore` para `/dev`.
3. CI → teste que empacota e falha se `dev/` aparecer.