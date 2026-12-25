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

### ADR-007: Árvore dedicada — o pai da galeria é o workspace
O motor, a galeria de vitrines e os clones dos projetos passaram a viver sob uma raiz só deles (`<MyProjects>/Kamelon/`). Motivo: a CLI `kprojects` descobre os clones **pelo pai da galeria** (sem config), e esse pai era a pasta pessoal de projetos — 20 diretórios, dos quais 2 eram Kamelon. Consequências aceitas:
- `Kamelon/` (motor) fica em subpasta da árvore, ou seja, o workspace root do motor é a árvore. Para o motor-dev não muda nada (contexto é `dev/`); a regra "produto nasce no workspace root" continua valendo para projetos de usuário, então nunca se abre o Kamelon na raiz da árvore.
- A galeria permanece **irmã** dos clones (o `scripts/sync-projects.mjs` do `kamelon-page` lê `../kamelon-projects`).
- A CLI e seu README não citam caminho de máquina: usam `$PWD` e convenção. Escolha explícita contra arquivo de configuração — o "zero config" é a razão de a ferramenta existir.

### ADR-008: Arquivo morto em markdown com rotação, não SQLite (K-17)
Medição com 2.000 entradas de log, mesmos dados: markdown 200 KB crus / **5,9 KB em gzip**; SQLite 176 KB / **13,1 KB em gzip** — o banco ocupa **2,2× mais** comprimido. No git o `.db` aparece como `Bin 16384 -> 16384 bytes`, sem diff revisável; `sqlite3` nem existe nesta máquina, e `node:sqlite` é experimental e exige Node ≥22.5 (o motor declara `>=18`, zero dependências). Um diário é append-only e linear: `rg` responde as perguntas de consulta.
Decisões aceitas:
- **Arquivo morto = markdown.** Ciclo em `docs/archive/<AAAA-MM-DD>-<nome>/`; diário excedente em `docs/archive/log-<ano>.md`.
- **Rotação do diário em 40 entradas** (`kamelon log rotate`), porque o custo é de leitura, não de disco: 40 linhas ≈ 1,3 mil tokens; 1.000 linhas ≈ 14 mil.
- **`CONTEXT.md` com teto de 200 linhas e meta de 120.** 200 ≈ 3,9 mil tokens, menos que o `PLAN.md` real do pingpong (4,5 mil) — o teto protege contra ADR inline, não contra stack/arquitetura.
- **ADR:** decisão que precisa de alternativas/porquês vira `docs/adr/NNN-titulo.md`; decisão de uma frase fica como linha do índice no CONTEXT.
- SQLite, se um dia houver pergunta que `rg` não responda, entra como **cache derivado** (`.gitignore`), nunca como fonte da verdade.

### ADR-009: Fonte única de integrações — esquema declarativo + `kamelon render` (K-18.1)
Antes: 3 arquivos à mão (`.opencode/opencode.json`, `.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json`, `.vscode/settings.json`) + JSON duplicado no README. Toda ferramenta nova dobrava manutenção.
Depois: `integrations/kamelon.json` define motor, protocolos e targets. `kamelon render --target opencode|claude|vscode|github|all` gera os arquivos. `lib/install.js` chama o gerador em vez de copiar estáticos.
Decisões:
- **Schema versionado** (`version: "1"`) para migração futura.
- **Targets explícitos** no JSON (enabled, output paths, sensibilidade).
- **GitHub Instructions** como target extra (`.github/instructions/*.instructions.md`).
- **Single source of truth**: README aponta para `kamelon render`, não cola JSON.
- Extensível: novo target = entrada no JSON + case no gerador.

### ADR-010: Camada Documental é extração, não greenfield — medir antes de evoluir (K-19/E0)
A análise da arquitetura proposta (`dev/evolucao-MCP/`) concluiu que o Kamelon **já interpreta seus documentos** em 5 comandos (`check-docs`, `status`, `log rotate`, `cycle archive` — 38 referências aos três arquivos). O ciclo vira refatoração, não reconstrução. Decisões fechadas em `dev/evolucao-MCP/DECISOES.md`:
- **D1** section scanner orientado ao formato atual, sem AST nem dependência; **D2** JS + JSDoc (`// @ts-check`), TypeScript só em `devDependencies` com `noEmit`; **D3** MCP em **pacote separado** com o SDK oficial (core zero-dependência); **D4** `PLAN.md` mantém o formato com campos opcionais (`Depende de` ≠ `Dependências permitidas`); **D5** ID legado posicional preservado, ID novo é gravado e nunca recalculado; **D6** aprovação só pela CLI, com confirmação interativa, nunca como Tool; **D7** auditoria Git antes do MCP, com `PARTIAL` quando não há escopo; **D8** baseline (`kamelon report`) antes da refatoração; **D9** Context Engine como comando primeiro; **D10** aditivo em v0.x, quebra em PLAN/SESSION = major, CQ-1 a CQ-6 continuam obrigatórios.
- Ordem: `E0` decisões → `E1` baseline → `E2` camada → `E3` auditoria → `E4` contexto → `E5` escrita/aprovação → `E6` MCP leitura → `E7` MCP escrita. **MCP não é o marco do ciclo**; o marco é o Kamelon ler, conduzir e verificar sem depender da memória do agente.

### ADR-011: v0.8.0 fecha quando o MCP estiver funcional (2026-12-25)
A `v0.7.0` é a última publicada. `K-18` (`kamelon render`, E27) e `K-19` (E28–E36) formam o mesmo release: **v0.8.0**. O release só fecha com um **MVP funcional do MCP**: um cliente real (Claude Code, OpenCode ou VS Code) inicia o servidor, lista as 3 ferramentas de leitura e recebe estado/contexto/relatório do projeto.
- A varredura de 2026-12-25 abriu `K-28`..`K-33` (config inválida/colisão, instalabilidade, portabilidade do servidor, docs, gate/testes e o próprio fechamento).
- O cabeçalho do ciclo no `dev/PLAN.md` foi corrigido de `v0.9.0` para `v0.8.0`.
- Tag `v0.8.0` só depois do aceite humano das issues.

### ADR-005: Branch do ciclo, não branch por etapa (K-11)
Um commit por etapa direto na `main` polui o histórico com estados intermediários e mistura trabalho do usuário; uma branch por etapa gera 20–30 branches de um commit só. O meio-termo adotado: **uma branch por ciclo de execução** (`kamelon/ciclo-<nome>`, criada só quando a branch atual é `main`/`master`) com **um commit por etapa validada**. Rollback por etapa é `git reset` local na branch; a `main` recebe apenas o ciclo validado, num único merge `--no-ff`. Git é altamente recomendado, nunca obrigatório: sem repositório, o protocolo avisa "sem rollback", oferece `git init` e registra a recusa.
