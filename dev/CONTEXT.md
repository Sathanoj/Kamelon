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

### ADR-006: Ecossistema motor-dev — manifesto + health-check auto-diagnóstico
O motor-dev precisa se manter sozinho sem depender de lembrete humano. A solução é tripla:
1. **Manifesto** (`dev/manifest.json`): lista as skills dev esperadas (obrigatórias + opcionais), incluindo metadados como última verificação. O `release-check.js` valida manifesto vs disco — se uma skill existe em disco mas não no manifesto, é "órfã"; se está no manifesto mas não no disco, é "morta".
2. **Varredura automática**: o `MOTOR_DEV.md` (passo 1) instrui a IA a rodar `dev:health` antes de qualquer ação — varre skills, issues abertas com mais de N dias, último resultado do gate, e produz um resumo compacto.
3. **Skills dev não embarcam**: seguem o mesmo formato SKILL.md com frontmatter, moram em `dev/skills/` (comporta anti-vazamento padrão). O motor varre `dev/skills/` como o motor de usuário varre `.agents/skills/`, mas o namespace é exclusivo do dev.

### ADR-005: Branch do ciclo, não branch por etapa (K-11)
Um commit por etapa direto na `main` polui o histórico com estados intermediários e mistura trabalho do usuário; uma branch por etapa gera 20–30 branches de um commit só. O meio-termo adotado: **uma branch por ciclo de execução** (`kamelon/ciclo-<nome>`, criada só quando a branch atual é `main`/`master`) com **um commit por etapa validada**. Rollback por etapa é `git reset` local na branch; a `main` recebe apenas o ciclo validado, num único merge `--no-ff`. Git é altamente recomendado, nunca obrigatório: sem repositório, o protocolo avisa "sem rollback", oferece `git init` e registra a recusa.
