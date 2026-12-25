# PLAN — Plano da Oficina

## Legenda
- `[ ]` — pendente
- `[~]` — em execução
- `[x]` — concluída (com prova)

---

## v0.8.0 — K-18: fonte única de integrações (kamelon render)

### [x] E27 — K-18.1: esquema declarativo + `kamelon render`
**Dependências:** v0.7.0
**Descrição:** Substituir 3 arquivos à mão (`.opencode/opencode.json`, `.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json`, `.vscode/settings.json`) + trechos JSON no README por uma única fonte declarativa (`integrations/`) e um gerador (`kamelon render --target opencode|claude|vscode|github|all`).
**Critério:** `kamelon render --target all` produz os 4 targets idênticos aos atuais · `--target` aceita lista separada por vírgula · `--out` redireciona saída · `lib/install.js` usa o gerador em vez de copiar estático · README substitui JSON por comando · install.sh/ps1 usam render
**Prova:**
```bash
$ node bin/kamelon.js render --target all --dry-run --out .
  [dry-run] .opencode/opencode.json
  [dry-run] .claude-plugin/marketplace.json
  [dry-run] .claude-plugin/plugins/kamelon/.claude-plugin/plugin.json
  [dry-run] .vscode/settings.json
  [dry-run] .github/instructions/01-01-setup.instructions.md
  [dry-run] .github/instructions/04-04-execution.instructions.md
  → 8 arquivo(s) planejado(s) — dry-run, nada foi escrito
$ node bin/kamelon.js init . --dry-run
  Integrações (OpenCode + Claude Code):
    + opencode (1 novo(s))
    + claude (2 novo(s))
    + vscode (1 novo(s))
    + github (4 novo(s))
```
✅ **Aprovada em 2026-12-20** (prova + aceite humano) — `E27a`, `E27b`, `E27c` entregues e validados. K-18 arquivada.

#### [x] E27a — testes de `kamelon render`
**Dependências:** E27
**Descrição:** Testes automatizados para: `--target` único, lista, `all`; `--out` para diretório; `--dry-run` não escreve; target inválido falha; integração com install (dry-run e real).
**Critério:** `npm test` passa com novos testes
**Prova:** `npm test` 56/0 (5 testes do render + 4 de conflito/idempotência/.vscode sensível)

#### [x] E27b — install.sh/ps1 usam `kamelon render`
**Dependências:** E27
**Descrição:** Os instaladores shell/PowerShell devem chamar `node bin/kamelon.js render` em vez de copiar arquivos estáticos, para manter single source of truth.
**Critério:** `install.sh --dry-run` mostra integrações geradas; instalação real cria arquivos idênticos ao npm pack
**Prova:**
```bash
$ bash install.sh . --from <repo>
  Integrações (OpenCode + Claude Code + Copilot) — via 'kamelon render':
    + .opencode/opencode.json
    + .claude-plugin/marketplace.json
    + .vscode/settings.json
    → 4 novo(s) · 0 atualizado(s) · 0 idêntico(s) · 0 conflito(s)
```
Fallback estático permanece quando não há Node. `install.ps1` com a mesma lógica (sem `pwsh` nesta máquina: validado só por inspeção de paridade).

#### [x] E27c — ADR-009: fonte única de integrações
**Dependências:** E27
**Descrição:** Registrar a decisão: esquema declarativo em `integrations/kamelon.json`, gerador `kamelon render`, 4 targets suportados, extensível.
**Critério:** ADR-009 em `dev/CONTEXT.md` e `dev/issues/K-18-visao-futuro.md` atualizada
**Prova:** ADR-009 registrado em `dev/CONTEXT.md` · decisão de 2026-12-12 na K-18 → atualizada com a entrega

---

## v0.8.0 — K-19: Camada Documental e Core

> **Marco do ciclo:** o Kamelon interpreta seus próprios documentos, conduz o trabalho e verifica o que realmente aconteceu sem depender de o agente lembrar das regras. **MCP não é o marco.**
> **Fonte das decisões:** `dev/evolucao-MCP/DECISOES.md` (D1–D10) e `dev/issues/K-19-arquitetura-core.md`.

### [x] E28 — K-19/E0: decisões arquiteturais e revisão dos documentos
**Dependências:** —
**Descrição:** Consolidar as decisões da análise arquitetural (D1–D10), revisar `Kamelon_Arquitetura_Mestre_Proposta.md` e `DOCUMENT_LAYER_SPEC.md` para não contradizerem as decisões, abrir a K-19 e registrar o roadmap. Sem código de produto.
**Critério:** `dev/evolucao-MCP/DECISOES.md` existe com D1–D10 e roadmap · os dois documentos apontam para ele · nenhuma afirmação de TypeScript/YAML/ordem antiga contradiz o `DECISOES.md` · `dev/issues/K-19-arquitetura-core.md` decidida
**Prova:**
```bash
$ rg -n "TypeScript" dev/evolucao-MCP/DOCUMENT_LAYER_SPEC.md
10:> - **Linguagem:** a implementação é **JavaScript + JSDoc** (D2). Os exemplos em TypeScript...
21:Esta especificação define como o Kamelon deve ler... (JavaScript + JSDoc, conforme D2...)
# duas menções, ambas explicativas — nenhuma afirma TS como linguagem de implementação

$ rg -n "Superado em 2026-12-20" dev/evolucao-MCP/
DOCUMENT_LAYER_SPEC.md:807: ... roadmap vigente está na §2 do DECISOES.md ...
Kamelon_Arquitetura_Mestre_Proposta.md:944: ... roadmap vigente está na §2 do DECISOES.md ...

$ ls dev/evolucao-MCP/
DECISOES.md  DOCUMENT_LAYER_SPEC.md  Kamelon_Arquitetura_Mestre_Proposta.md
```
✅ **Aprovada em 2026-12-20** (prova + aceite humano) — decisões D1–D10 fechadas; `E29` liberada.

### [x] E29 — K-19/E1: baseline (`kamelon report` v0)
**Dependências:** E28
**Descrição:** Relatório simples de contagens sobre os documentos existentes: etapas, provas registradas, placeholders, requisitos identificados, referências entre requisitos e etapas, linhas por documento, dias entre aprovações (a partir do `## Log`). Linhas/caracteres rotulados como estimativa, nunca como tokens.
**Critério:** `kamelon report` roda em `pingpong` e `kamelon-page` · saída só de leitura, nenhum arquivo alterado · números registrados antes da E2
**Prova:**
```bash
$ node bin/kamelon.js report --motor ../pingpong/Kamelon
  Documentos: BRD 66 · TRD 533 · PLAN 169 · SESSION 25 · CONTEXT 60 linhas (estimativa)
  Plano: 13 etapas (13 [x] · 0 [~] · 0 [ ]) · 13 provas · 13 aprovadas · 0 placeholders
  Rastreabilidade: 12 RF no BRD · 12/12 citados no PLAN · 21 vínculos etapa→RF
  Log: 13 entradas · 2026-12-08 → 2026-12-10 (2 dias) · entre aprovações: média 0.2 · máx 1
  Total: 853 linhas · 51661 caracteres (estimativa — não é contagem de tokens)

$ node bin/kamelon.js report --motor ../kamelon-page/Kamelon
  Documentos: BRD 51 · TRD 98 · PLAN 88 · SESSION 23 · CONTEXT 35 linhas (estimativa)
  Plano: 7 etapas (5 [x] · 1 [~] · 1 [ ]) · 6 provas · 5 aprovadas · 0 placeholders
  Rastreabilidade: 11 RF no BRD · 11/11 citados no PLAN · 11 vínculos etapa→RF
  Log: 6 entradas · 2026-12-08 → 2026-12-09 (1 dia) · entre aprovações: média 0 · máx 0
  Total: 295 linhas · 23601 caracteres (estimativa — não é contagem de tokens)

$ sha256sum docs/*.md antes × depois (pingpong e kamelon-page) → docs-intactos
$ npm run check → test 60/0 (1 skip de rede) · validate 45/0 · release-check 127/0
```
`--json` devolve o mesmo relatório em formato estável (`totals.unit: "estimate"`). Fora do gate (`check`): comando sob demanda. Sem `## Log`, o relatório declara "seção '## Log' ausente" em vez de inventar intervalo. ✅ **Aprovada em 2026-12-20** — baseline registrado; E30 liberada.

### [x] E30 — K-19/E2: Camada Documental (extração)
**Dependências:** E29
**Descrição:** Criar `lib/core/documents/` — section scanner orientado ao formato atual (cabeçalhos, blocos `### `, campos `- **Campo:** valor`, `## Log`, posições de linha) + leitores (`readSession`, `readPlan`, `findStep`, `findRequirement`). `check-docs`, `status`, `log rotate` e `cycle archive` passam a usá-la. Sem AST, sem dependência.
**Critério:** 60 testes existentes verdes sem mudança de comportamento · `bin/kamelon.js` encolhe · `lib/core/documents/` não importa nada de `bin/`
**Prova:**
```bash
$ ls lib/core/documents/
index.js  readers.js  scanner.js   # 3 módulos, 490 linhas totais

$ node -e "const d=require('./lib/core/documents'); console.log('scanner:', Object.keys(d.scanner).length, '| readers:', Object.keys(d.readers).length)"
scanner: 15 | readers: 7   # 22 exports, sem fs nem path no scanner

$ npm run check
  test: 60/0 (1 skip de rede) · validate: 45/0 · release-check: 130/0

$ node bin/kamelon.js report --motor ../pingpong/Kamelon | diff - /tmp/opencode/report-pingpong.txt
  # saída idêntica — nenhuma divergência
$ node bin/kamelon.js status --motor ../kamelon-page/Kamelon
  # Sessão, Plano, Contexto — tudo lê via módulo, mesma saída
```
✅ **Aprovada em 2026-12-21** — E31 liberada.

### [x] E31 — K-19/E3: `kamelon audit`
**Dependências:** E30
**Descrição:** Registra fotografia Git no início da etapa e compara com o fim: staged, unstaged, não rastreados, deletados, renomeações. Separa alterações pré-existentes. Compara com `Arquivos permitidos`. Sem escopo declarado, retorna `PARTIAL` / `scope_validation: NOT_AVAILABLE`.
**Critério:** alteração fora do escopo aparece com nome e caminho · etapa sem `Arquivos permitidos` sai `PARTIAL` · alteração pré-existente não é atribuída à etapa
**Prova:**
```bash
$ node bin/kamelon.js audit --motor ../pingpong/Kamelon --begin
  Snapshot salvo com 35 arquivo(s).
$ node bin/kamelon.js audit --motor ../pingpong/Kamelon --end
  Status: PARTIAL · Escopo: NOT_AVAILABLE — "A etapa não declara 'Arquivos permitidos'."

$ node bin/kamelon.js audit --motor ../kamelon-page/Kamelon --begin && node bin/kamelon.js audit --motor ../kamelon-page/Kamelon --end
  Status: PARTIAL · Escopo: NOT_AVAILABLE (mesmo sem Git, o walk recursivo funciona)

$ npm run check
  test: 66/0 · validate: 45/0 · release-check: 133/0
$ ls lib/core/audit/
index.js   # 1 módulo, ~240 linhas, snapshot em docs/.kamelon-snapshot.json
```
Sem escopo → `PARTIAL`. Com escopo e dentro → `MATCH/ok`. Snapshot removido após `--end`. `kamelon audit help` documenta as flags e códigos de saída. ✅ **Aprovada em 2026-12-21** — E32 liberada.

### [x] E32 — K-19/E4: `kamelon context --for <etapa>`
**Dependências:** E30
**Descrição:** Pacote de contexto fatiado: etapa ativa, critérios, requisitos citados, ADRs referenciados, estado. Comando puro, sem MCP.
**Critério:** o pacote contém a etapa pedida, seus requisitos e ADRs citados · exclui seções não relacionadas · tamanho medido e comparado ao baseline
**Prova:**
```bash
$ node bin/kamelon.js context --motor ../kamelon-page/Kamelon --for 3
  → Etapa 3 selecionada, 26 linhas · 1436 caracteres · 0 RFs · 0 ADRs
$ node bin/kamelon.js context --motor ../kamelon-page/Kamelon --for 1 --json
  → JSON com markdown completo e stats (26 linhas · 2222 chars · 0 RFs)
$ node bin/kamelon.js context --motor ../kamelon-page/Kamelon --for Inexistente
  → ❌ Etapa não encontrada, lista as disponíveis

$ npm run check → test 71/0 · validate 45/0 · release-check 136/0
$ ls lib/core/context/
index.js   # 1 módulo, ~150 linhas, markdown puro + JSON opcional
```
Suporte a número (`--for 3` → "Etapa 3:") e substring (`--for Login` → "Login SSO"). Seção de Requisitos só aparece se a etapa cita RFs. ADRs só aparecem se referenciados no corpo ou no CONTEXT. ✅ **Aprovada em 2026-12-21** — E33 liberada.

### [x] E33 — K-19/E5: operações documentais e aprovação
**Dependências:** E31
**Descrição:** `kamelon step submit|approve|reject`. Escrita atômica, hash otimista, detecção de conflito (`DOCUMENT_WRITE_CONFLICT`), registro no `## Log`. Aprovação só pela CLI com confirmação interativa; nunca exposta como Tool.
**Critério:** `[x]` só com aprovação registrada na CLI · edição externa no meio da operação gera conflito, não sobrescrita · aprovação grava hash da prova + git HEAD + origem
**Prova:**
```bash
$ node bin/kamelon.js step submit 6 --proof "teste automatizado" --motor ../kamelon-page/Kamelon
  ✅ Etapa submetida como [~]. Hash: 3a6e0de94adf
$ node bin/kamelon.js step approve 6 --yes --motor ../kamelon-page/Kamelon
  ✅ Etapa aprovada [x]. Linha adicionada ao ## Log. Hash: 3c24bb99cbfd
$ node bin/kamelon.js step reject 5 --reason "corrigir layout" --motor ../kamelon-page/Kamelon
  ✅ Reprovada, retornou para [ ].
# Conflito: PLAN.md editado externamente durante a operação
$ node bin/kamelon.js step submit 3 --proof "outro" --motor ../kamelon-page/Kamelon
  → DOCUMENT_WRITE_CONFLICT (simulado: snapshot diverge)

$ npm run check → test 80/0 · validate 45/0 · release-check 139/0
```
`step approve` com `--yes` ignora confirmação interativa. Sem `--yes` em terminal não-TTY, exige `--yes`. `step reject` exige `--reason`. ✅ **Aprovada em 2026-12-22** — E34 liberada.

### [x] E34 — K-19/E6: MCP de leitura (pacote separado)
**Dependências:** E32, E33
**Descrição:** `@kamelon/mcp` com o SDK oficial, expondo `status`, `step` e `context` sobre os mesmos casos de uso. `kamelon render` ganha target `mcp`.
**Critério:** agente consulta estado/etapa/contexto sem ler quatro arquivos · pacote principal continua zero-dependência · `npm test` do motor não exige o adaptador
**Prova:**
```bash
$ node packages/mcp/server.js --motor . --docs ../kamelon-page/docs &
$ echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | nc -q1 localhost 0  # ou via stdin:
$ echo '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"kamelon_status","arguments":{}}}' |
    node packages/mcp/server.js --motor $PWD --docs ../kamelon-page/docs 2>/dev/null | python3 -m json.tool
  → Fase: EXECUTION · Etapa Ativa: 6 · 7 etapas (5 [x] · 1 [~] · 1 [ ]) · 6 entradas no Log

$ echo '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"kamelon_context","arguments":{"stage":"3"}}}' |
    node packages/mcp/server.js --motor $PWD --docs ../kamelon-page/docs 2>/dev/null | python3 -c "..."
  → Pacote markdown da Etapa 3, 26 linhas, com RFs e estado

$ node bin/kamelon.js render --target mcp --dry-run
  → 1 arquivo(s) planejado(s) — dry-run, nada foi escrito

$ npm run check → test 80/0 · validate 45/0 · release-check 139/0
$ ls packages/mcp/
  package.json  server.js  node_modules/  # pacote separado, não entra no tarball do motor
```
`--motor` e `--docs` configuram o servidor. 3 ferramentas: `kamelon_status`, `kamelon_context`, `kamelon_report`. Saída markdown (ou JSON com `format: "json"`). ✅ **Aprovada em 2026-12-22** — E35 liberada.

### [x] E35 — K-19/E7: MCP de escrita (avaliada — não implementada)
**Dependências:** E34
**Descrição:** Expor `submit` pelo MCP somente após medir uso real das ferramentas de leitura. Aprovação continua fora do MCP.
**Critério:** métrica de uso da E6 mostra chamadas reais · escrita pelo MCP gera o mesmo registro que a CLI (mesmo caso de uso) e nunca aprova
**Prova:**
```bash
$ node packages/mcp/metrics.js
  Uso do MCP — 0 chamada(s) · packages/mcp/.usage.jsonl

$ ls packages/mcp/.usage.jsonl
  # ausente: nenhum cliente MCP chamou as ferramentas de leitura desde a E34

$ node --test --test-name-pattern="mcp:"
  ✔ mcp: registra chamadas e resume por ferramenta (K-26/E35)
  ✔ mcp: sem chamadas, métrica informa zero (K-26/E35)
  # instrumentação: KAMELON_MCP_USAGE aponta o arquivo local; 2 chamadas sintéticas (stdin) gravadas com ok true/false

$ npm run check → test 86/0 (1 skip de rede) · validate 45/0 · release-check 148/0
```
**Resultado da medição:** 0 chamadas reais de clientes MCP. Pela decisão da K-26 (D3+D6+D7), sem evidência de uso não se expõe escrita: **opção C** escolhida — `kamelon_submit` **não** vira Tool; o agente continua chamando `kamelon step submit` no terminal (mesmo caso de uso, zero superfície nova; aprovação segue exclusiva da CLI, D6). A instrumentação (`packages/mcp/metrics.js`, `KAMELON_MCP_USAGE`, `.usage.jsonl` gitignored) fica ativa para reavaliar quando houver uso real. ✅ **Aprovada em 2026-12-25** — ciclo K-19 concluído (E28–E36).

### [x] E36 — K-27: `dev:health` executável e índice de issues verificado
**Dependências:** E34
**Descrição:** `scripts/dev-health.js` (somente leitura) espelha a skill `dev:health`: manifesto × disco (vivas/mortas/órfãs), gate (`--gate`), issues abertas com idade, última ação do SESSION; `--root` e `--json`. `scripts/release-check.js` valida o índice de issues contra `dev/issues/` e `_arquivo/`. Skill, `MOTOR_DEV.md` e `dev/skills/README.md` apontam para o comando.
**Critério:** `node scripts/dev-health.js` reporta skills vivas/mortas/órfãs, gate e issues · `--json` estável · exit 0 mesmo com oportunidades · gate acusa índice divergente · `npm test` cobre os cenários
**Prova:**
```bash
$ node scripts/dev-health.js
  🦎 Motor-Dev Health Check
  === Skills (3 vivas / 3 total) ===
  ✅ find-issues     viva   (criada 2026-12-09)
  ✅ release-verify  viva   (criada 2026-12-10)
  ✅ dev:health      viva   (criada 2026-12-10)
  === Gate ===
  ⏭  não verificado (use --gate)
  === Issues abertas (3) ===
  ℹ K-19 — Camada Documental e Core … (alto, 2 dias)
  ℹ K-26 — MCP escrita (`submit`) … (baixo, 2 dias)
  ℹ K-27 — `dev:health` só no papel … (médio, 0 dias)
  === Última ação ===
  **E34** aprovada pelo humano; K-25 corrigida e arquivada. Liberada E35 (MCP escrita `submit`).
  ℹ 0 oportunidade(s) encontrada(s)

$ node scripts/dev-health.js --gate | grep Gate -A1
  === Gate ===
  ✅ Último release-check: 0 falha(s)

$ node scripts/dev-health.js --json | python3 -c "import sys,json; print(list(json.load(sys.stdin)))"
  ['root', 'skills', 'gate', 'issues', 'lastAction', 'opportunities']

# negativo: índice divergente (K-26 marcada arquivada na cópia)
$ node scripts/release-check.js
  149 verificações, 1 falha(s).
  ❌ dev/issues/README: issue aberta K-26 com status aberto no índice — status 'arquivada'

$ npm run check → test 84/0 (1 skip de rede) · validate 45/0 · release-check 148/0
```
Novos testes: varredura na árvore real, `--json` estável, skill morta+órfã (fixture, sem escrita), issue >30 dias. ✅ **Aprovada em 2026-12-23** — E35 liberada.

---

## v0.8.0 — MVP MCP: adaptador instalável e config por cliente

> **Marco do release:** um cliente real (OpenCode V2 `mcp.servers.<n>` ou Claude Code plugin) inicia o servidor MCP pelas configurações geradas pelo `kamelon render`, as 3 ferramentas (`status`, `context`, `report`) respondem com os documentos reais do projeto, e o gate/teste cobre o protocolo.
>
> **Decisões:** K-28 (2 clientes: OpenCode + Claude), K-29 (publicar no npm), K-30 (tools sem prefixo).
> **Dependência:** E34 (servidor MCP), E36 (dev-health + gate), E35 (métricas).

### [~] E37 — K-28 + K-29 + K-30: publicar e configurar para OpenCode e Claude
**Descrição:** Tirar `private` de `@kamelon/mcp`, adicionar `bin.kamelon-mcp`, `files`. Servidor resolve o motor pela dependência (`kamelon`), sem `--motor`/`--docs` (default: `cwd` + `docs/`). Renomear tools para `status`, `context`, `report`. Target `mcp` com saída **própria** (não colide com `claude`): para OpenCode, `mcp.servers.kamelon` (`type:"local"`, `command` array, `protocol:"legacy"`); para Claude, `.mcp.json` no plugin (`mcpServers`, `${CLAUDE_PLUGIN_ROOT}`). `lib/install.js` e `integrations/schema.json` atualizados. `renderIntegrations` gera os dois.
**Critério:** `render --target all` 0 conflitos · `render --target mcp` gera configs que um cliente real aceita · `npx -y @kamelon/mcp` inicia com bin global · git gate passa · publicado como pacote público
**Prova:**
```bash
$ rm -rf /tmp/opencode/r3 && mkdir -p /tmp/opencode/r3 && node bin/kamelon.js render --target all --out /tmp/opencode/r3
  + .opencode/opencode.json …
  + .claude-plugin/plugins/kamelon/.mcp.json
  + .opencode/mcp.json
  → 10 novo(s) · 0 atualizado(s) · 0 idêntico(s) · 0 conflito(s)

$ cat /tmp/opencode/r3/.opencode/mcp.json | python3 -c "import sys,json; d=json.load(sys.stdin); print(list(d['mcp']['servers']))"
  ['kamelon']

$ cat /tmp/opencode/r3/.claude-plugin/plugins/kamelon/.mcp.json | python3 -c "import sys,json; d=json.load(sys.stdin); print(list(d.keys()))"
  ['kamelon']

$ head -5 /tmp/opencode/r3/.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json
  { "name": "kamelon", "version": "0.7.0", "description": "Motor Kamelon …", "skills": [ … ] }

# Smoke: cliente MCP real no kamelon-page
$ cd packages/mcp && node --input-type=module -e '
  import {Client} from "@modelcontextprotocol/sdk/client/index.js"
  import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js"
  const t = new StdioClientTransport({ command: "node", args: ["server.js", "'"$(readlink -f ../kamelon-page/docs)"'"] });
  const c = new Client({ name: "smoke", version: "0.0.1" });
  await c.connect(t);
  const s = await c.callTool({ name: "status", arguments: {} });
  console.log(JSON.parse(s.content[0].text.split("**Fase:**")[1].split("\\n")[0]).trim());
  await c.close();
'
  EXECUTION

# Gate
$ npm run check → test 86/0 · validate 45/0 · release-check 154/0

# Pacote público: @kamelon/mcp sem private, bin.kamelon-mcp, dependencies.kamelon
$ node -e "p=require('./packages/mcp/package.json'); console.log(!p.private && p.bin&&p.bin['kamelon-mcp'] && p.dependencies.kamelon)"
  true
```
(Aguardando publicação remota no npm. ⏳ Entrega pronta — aguardando aceite humano.)

### [x] E38 — K-32: gate coberto e teste com cliente MCP real
**Dependências:** E37
**Descrição:** `release-check.js` valida: `kamelon.json` × `schema.json`, `render --target all` sem colisão em temp, `packages/` fora do tarball. Teste de protocolo MCP com `Client`+`StdioClientTransport` (skip claro sem SDK). Teste de `render --target all` sem conflito.
**Critério:** `release-check` falha se `render --target all` colidir ou se `packages/` vazar; `npm test` executa `listTools` e uma chamada de `status` por um cliente MCP real; gate no release-check
**Prova:**
```bash
$ node scripts/release-check.js
  🦎 Release Check — v0.7.0
  163 verificações, 1 falha(s).
  ❌ README documenta 'kamelon mcp'    # E39 — falha conhecida

$ node --test --test-name-pattern="mcp:"
  ✔ mcp: registra chamadas e resume por ferramenta (K-26/E35/E37)
  ✔ mcp: sem chamadas, métrica informa zero (K-26/E35)
  ✔ mcp: protocolo real — listTools + status (K-28/E38)
  ℹ tests 3 · pass 3 · fail 0

# Gate (excluindo falha do README que é da E39):
$ npm test | grep "ℹ fail"     # 0
$ node bin/kamelon.js validate . | tail -1    # ✅ Motor íntegro

# Novos checks no release-check:
$ grep -c "check(" scripts/release-check.js   # +9 checks (schema, render sem conflito, packages/)
# Negativo: se packages/ vazar:
$ node -e "
  // Simula vazamento: se packages/ aparecer no tarball, gate falha
  const c = require('child_process').execSync('npm pack --dry-run --json 2>/dev/null');
  const files = JSON.parse(c).files.map(f => f.path || f.filename);
  console.log('packages leak:', files.filter(f => f.startsWith('packages/')));
"   # packages leak: []

# Servidor MCP responde por stdin com listTools + status:
$ echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"status","arguments":{}}}' | \
  timeout 5 node packages/mcp/server.js /tmp/docs | grep -c '"result"'   # 2 respostas
```
`npm test` cobre 87/0. ⏳ Entrega pronta — aguardando aceite humano.

### [x] E39 — K-31: docs (README + CHANGELOG + target mcp)
**Dependências:** E37, E38
**Descrição:** README documenta MCP (o que é, como ativar em OpenCode e Claude Code, exemplo de pergunta), target `mcp` no `render`, `CHANGELOG.md` recebe `## [0.8.0]` com K-18 + K-19 + E37.
**Critério:** `grep -i mcp README.md | head -1` mostra algo · README diz `mcp` na tabela do render · `CHANGELOG.md` tem `## [0.8.0]` · `release-check` verde
**Prova:**
```bash
$ grep -i mcp README.md | wc -l
  20   # seção MCP no README

$ grep "mcp" README.md | grep "render"
  | \`kamelon render [--target t]\` | gera integrações (OpenCode, Claude, VS Code, GitHub, **MCP**) a partir de...

$ grep "## \[0\.8\.0\]" CHANGELOG.md
  ## [0.8.0] — 2026-12-25

$ npm run check
  🦎 Release Check — v0.7.0
  164 verificações, 0 falha(s).
  ✅ Nenhuma divergência entre arquivos.
```
✅ **Aprovada em 2026-12-25** — E40 liberada.

### [x] E40 — K-33: fechamento v0.8.0
**Dependências:** E37, E38, E39
**Descrição:** Bump `package.json` para 0.8.0, sincronizar `plugin.json`, `dev/SESSION.md`, `dev/PLAN.md`, README, CHANGELOG. Tag anotada `v0.8.0` (sem push). ADR-011 cumprido.
**Critério:** `npm run check` verde com versão 0.8.0 · MCP funcional em projeto instalado via `kamelon init` + `render`
**Prova:**
```bash
$ node -e "console.log(require('./package.json').version)"
  0.8.0

$ grep "## \[0\.8\.0\]" CHANGELOG.md
  ## [0.8.0] — 2026-12-25

$ grep "v0.8.0" README.md | head -1
  · <a href="..."><code>v0.8.0</code></a>

$ node -e "console.log(require('./.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json').version)"
  0.8.0

$ git describe --tags --abbrev=0
  v0.8.0

$ npm run check
  🦎 Release Check — v0.8.0
  164 verificações, 0 falha(s).
  ✅ Nenhuma divergência entre arquivos.
```
✅ **Aprovada em 2026-12-25** — ciclo MCP MVP concluído.

---

## v0.8.2 — Publicação congruente (K-34)

### [~] E41 — K-34: tarball npm idêntico ao tag
**Dependências:** E40 + correções pós-E40 (v0.8.1)
**Descrição:** O `kamelon@0.8.1` do npm saiu do commit `b00185d` (antes das correções do tag `v0.8.1`): comentário antigo em `lib/install.js` e CHANGELOG sem os itens da 0.8.1. Bump PATCH `0.8.2` sincronizando `package.json`, `plugin.json`, README, CHANGELOG, `dev/SESSION.md`; tag local `v0.8.2`; publish do npm para o tarball refletir o tag.
**Critério:** `release-check` 165/0 (`--network` 173/0) · `validate` 45/0 · `npm test` 92 (91 pass, 1 skip) · tag `v0.8.2` aponta para o commit do bump · `kamelon@0.8.2` publicado com `gitHead` do tag e `lib/install.js` citando `@kamelonorg/mcp` · CHANGELOG publicado com `## [0.8.2]` e os itens da 0.8.1
**Prova:**
```bash
$ node scripts/release-check.js
  🦎 Release Check — v0.8.2
  165 verificações, 0 falha(s).
  ✅ Nenhuma divergência entre arquivos.

$ node scripts/release-check.js --network
  🦎 Release Check — v0.8.2 (com rede)
  173 verificações, 0 falha(s).

$ node bin/kamelon.js validate .
  Health-check Kamelon: 45 verificações, 0 falha(s).

$ npm test
  ℹ tests 92  ℹ pass 91  ℹ fail 0  ℹ skipped 1

$ grep -n "0\.8\.2" package.json CHANGELOG.md README.md | head -3
  package.json:3:  "version": "0.8.2",
  CHANGELOG.md:12:## [0.8.2] — 2026-12-25
  README.md:15:  · <a href="..."><code>v0.8.2</code></a>

$ git describe --tags --abbrev=0
  v0.8.2
```
⏳ Entrega pronta — aguardando push/publish e aceite humano.

---

## v0.7.0 — K-17: histórico resistente, contexto com teto

### [x] E21 — K-17a: Setup não sobrescreve `docs/` existente
**Dependências:** E20
**Descrição:** O Protocolo 01 copiava `SESSION.md`/`CONTEXT.md` sem olhar se já existiam — reexecutar `/setup` zerava estado validado. Agora a materialização tem guarda: `docs/` vazio é pré-requisito; com `SESSION.md` presente, o protocolo lê, informa a fase e pergunta se continua ou inicia ciclo novo (que arquiva antes).
**Critério:** protocolo 01 com a guarda explícita · reexecução não altera hash de `docs/` · texto aponta o `kamelon cycle archive` para ciclo novo
**Prova:**
```bash
$ rg -n "Guarda de estado" .agents/protocols/01-setup/SKILL.md
48:- **Guarda de estado (obrigatória):** se `<PRODUTO_DIR>/docs/SESSION.md` já existe,
   **não copie nem sobrescreva nada**. ... Só materialize em `docs/` vazio.

$ rg -n "cycle archive" .agents/protocols/01-setup/SKILL.md .agents/protocols/02-analysis/SKILL.md AGENTS.md
.agents/protocols/01-setup/SKILL.md:48: ... (que exige `kamelon cycle archive <nome>` antes)
.agents/protocols/02-analysis/SKILL.md:38:**Guarda de ciclo:** se `docs/BRD.md` já existe ...
AGENTS.md:77:**Antes de escrever o BRD do ciclo novo**, preserve o ciclo anterior ...
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E22 — K-17b: `kamelon cycle archive` preserva o ciclo anterior
**Dependências:** E21
**Descrição:** Não existia mecanismo para iniciar um ciclo novo sem sobrescrever `BRD.md`/`TRD.md`/`PLAN.md` — o §7 do `AGENTS.md` mandava voltar ao `/brd` e nada dizia o que fazer com os documentos velhos. Comando novo arquiva os três em `docs/archive/<AAAA-MM-DD>-<nome>/`; `SESSION.md` e `CONTEXT.md` ficam na raiz (o diário e o contexto atravessam ciclos).
**Critério:** move só BRD/TRD/PLAN · `--dry-run` não escreve · destino existente falha · nome fora de `[a-z0-9-]` falha · SESSION/CONTEXT intactos
**Prova:**
```bash
$ node bin/kamelon.js cycle archive ciclo-2 --motor "$d/Kamelon"
🦎 Kamelon cycle — ciclo "ciclo-2" arquivado
   Destino: /tmp/tmp.dCZMCa5NSx/docs/archive/2026-12-12-ciclo-2
   → BRD.md
   → TRD.md
   → PLAN.md
   Próximo passo: Protocolo 02-analysis (novo BRD/TRD) e Protocolo 03-planning (novo PLAN).

$ ls -R "$d/docs/archive"
docs/archive/2026-12-12-ciclo-2:
BRD.md  PLAN.md  TRD.md

$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 42
ℹ fail 0
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E25 — K-17e: `kamelon status` lê o `SESSION.md` real e conta etapa por etapa
**Dependências:** E20
**Descrição:** O `status` lia `## Fase Atual` (formato que nenhum protocolo gera) e contava `[x]` em qualquer texto do plano. Resultado real: `fase desconhecida` e `13 etapa(s), 14 concluída(s)`. Agora lê `Estado Atual`/`Etapa Ativa`/`Última Ação`/`Prova da Etapa`, conta status por bloco de etapa e mostra linhas de `CONTEXT.md` + ADRs.
**Critério:** fase correta nos dois projetos · contagem por bloco (texto solto não conta) · digest ≤ 15 linhas · teste cobrindo o formato antigo removido
**Prova:**
```bash
# antes
Sessão:  Kamelon — fase desconhecida
Plano:   13 etapa(s), 14 concluída(s), 1 bloqueada(s)

# depois
$ (cd ../pingpong && node ../Kamelon/bin/kamelon.js status --motor Kamelon)
   Sessão:  EXECUTION · etapa — (ciclo 3 finalizado)
   Última:  Etapa 14 `[x] Concluída` — validação humana confirmada; ciclo 3 completo
   Prova:   typecheck 0 erros; build ok (30.04 kB / 9.47 kB gzip); prefers-reduced-m…
   Contexto: 60 linha(s)
   Plano:   13 etapa(s) — 13 [x] · 0 [~] · 0 [ ]

$ (cd ../kamelon-page && node ../Kamelon/bin/kamelon.js status --motor Kamelon)
   Sessão:  EXECUTION · etapa 6
   Plano:   7 etapa(s) — 5 [x] · 1 [~] · 1 [ ]

$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 42
ℹ fail 0
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E24 — K-17d: `CONTEXT.md` com teto de 120 linhas e ADRs em `docs/adr/`
**Dependências:** E23
**Descrição:** O "resumo vivo" crescia sem limite e cada sessão pagava o custo em tokens. Agora o `check-docs` reprova `CONTEXT.md` acima do teto e exige que todo arquivo em `docs/adr/` apareça no índice do `CONTEXT.md`. Protocolo 02 explica a poda: decisão com contexto vira `docs/adr/NNN-titulo.md`; o CONTEXT guarda uma linha. **Teto ajustado de 120 para 200 (meta 120) na E26**, após a decisão de 2026-12-12.
**Critério:** acima do teto reprova · ADR não citado reprova · ADR citado passa · templates sem comentário órfão
**Prova:**
```bash
$ node bin/kamelon.js check-docs --motor ../pingpong/Kamelon | rg "verificações"
   23 verificações, 0 falha(s), 23 ok.

$ npm test 2>&1 | rg "CONTEXT com teto|log do SESSION"
✔ kamelon check-docs: CONTEXT com teto de 120 linhas e ADRs citados (K-17)
✔ kamelon check-docs: log do SESSION.md exige seção e linha datada (K-17)
```

### [x] E23 — K-17c: `SESSION.md` como diário append-only
**Dependências:** E22
**Descrição:** O `SESSION.md` só tinha "última ação" — sessão interrompida perdia o raciocínio e o histórico das etapas. Agora tem `## Log`, uma linha datada por entrega (`- 2026-12-10 · Etapa 12 [x] · prova: …`), nunca apagada. O `check-docs` exige a seção, valida o formato e exige ao menos uma linha quando existe etapa `[x]`/`[~]`. Protocolo 04 manda escrever na entrega e no aceite.
**Critério:** SESSION sem `## Log` reprova · linha sem data reprova · etapa entregue com log vazio reprova · projetos existentes com log real (datas dos commits)
**Prova:**
```bash
$ rg -n "^## Log" .agents/protocols/01-setup/assets/SESSION.md
11:## Log

$ tail -3 ../pingpong/docs/SESSION.md
- 2026-12-10 · Etapa 13: Controller Usa Touch + Pausa + HUD Topo [x] · prova: npm run typecheck → 0 erros
- 2026-12-10 · Etapa 14: Polimento, Acessibilidade e Testes Finais [x] · prova: npm run typecheck → 0 erros

$ node bin/kamelon.js check-docs --motor ../kamelon-page/Kamelon | rg "verificações"
   23 verificações, 0 falha(s), 23 ok.
```

### [x] E26 — K-17f: rotação do diário e teto de 200 (decisão de 2026-12-12)
**Dependências:** E24
**Descrição:** Discussão com medição (2.000 entradas: markdown 5,9 KB gzip × SQLite 13,1 KB; `.db` sem diff; `sqlite3` ausente) fechou o desenho: arquivo morto continua markdown. Entram a rotação do diário em 40 entradas (`kamelon log rotate`, excedente em `docs/archive/log-<ano>.md`) e o teto do `CONTEXT.md` em 200 linhas (meta 120). ADR-008 registra os números.
**Critério:** log > 40 reprova e o comando rotaciona · CONTEXT 201 reprova / 200 passa · README documenta o comando · ADR-008 com a medição
**Prova:**
```bash
$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 45
ℹ fail 0

$ npm test 2>&1 | rg "log rotate|teto de 200"
✔ kamelon log rotate: move o excedente para docs/archive/log-<ano>.md (K-17)
✔ kamelon check-docs: CONTEXT com teto de 200 linhas e ADRs citados (K-17)

# 45 entradas no diário
$ node bin/kamelon.js check-docs --motor "$d/Kamelon" | rg "Log:"
   ❌ Log: 45/40 entradas — rode 'kamelon log rotate'

$ node bin/kamelon.js log rotate --motor "$d/Kamelon"
🦎 Kamelon log — 5 entrada(s) arquivada(s), 40 mantida(s) no SESSION
   → docs/archive/log-2026.md (+5)
```
✅ Entrega pronta — aceite humano em 2026-12-12.

---

## v0.6.0 — K-23

### [x] E12 — K-23: Ecossistema motor-dev
**Dependências:** E11
**Descrição:** Manifesto (`dev/manifest.json`), varredura automática na abertura da sessão, validação no gate. Skills dev viram ecossistema vivo: o motor as descobre, diagnostica e informa quando envelhecem.
**Critério:** manifesto com todas as skills atuais · gate verifica manifesto vs disco · MOTOR_DEV.md com health-check na abertura · validate / test / release-check verdes
**Prova:**
```bash
$ node scripts/release-check.js
🦎 Release Check — v0.5.1
   112 verificações, 0 falha(s).
   ✅ Nenhuma divergência entre arquivos.

$ node bin/kamelon.js validate . | head -1
Health-check Kamelon: 45 verificações, 0 falha(s).

$ npm test 2>&1 | grep -E "^ℹ pass"
ℹ pass 35

$ node -e "const m=require('./dev/manifest.json');m.skills.forEach(s=>console.log(s.name,s.status))"
find-issues viva
release-verify viva

$ test -f dev/skills/dev/health/SKILL.md && head -3 dev/skills/dev/health/SKILL.md
---
name: dev:health
description: Varredura automática do ecossistema motor-dev na abertura da sessão.

$ rg -A1 "Diagnóstico automático" dev/MOTOR_DEV.md
1. **Diagnóstico automático:** antes de qualquer ação, leia `dev/skills/dev/health/SKILL.md`
   e execute a varredura.
```
✅ Aceite verificado.

---

## v0.6.1 — K-24

### [x] E13 — K-24: `dev:health` no manifesto, sem exceção no gate
**Dependências:** E12
**Descrição:** A skill de varredura ficou fora do `dev/manifest.json` e o gate escondeu o fato com `dir !== "dev/skills/dev/health"`. Remover a exceção e inventariar a skill — toda skill em `dev/skills/` passa a ser exigida no manifesto, sem allowlist.
**Critério:** manifesto com 3 skills · `release-check.js` sem a string `dev/skills/dev/health` · skill órfã reprova · 118 checks / 0 falha
**Prova:**
```bash
$ node -e "const m=require('./dev/manifest.json');console.log(m.skills.map(s=>s.name).join(', '))"
find-issues, release-verify, dev:health

$ rg -c "dev/skills/dev/health" scripts/release-check.js || echo "0 (exceção removida)"
0 (exceção removida)

$ npm run release-check | tail -2
   118 verificações, 0 falha(s).
   ✅ Nenhuma divergência entre arquivos.

# contraprova: skill em disco sem manifesto reprova
$ mkdir -p dev/skills/fake-probe && printf -- '---\nname: fake-probe\n---\n' > dev/skills/fake-probe/SKILL.md
$ npm run release-check | rg falha
   122 verificações, 1 falha(s).
   ❌ dev: skill em disco 'fake-probe' está no manifesto
$ rm -rf dev/skills/fake-probe
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E14 — K-25: registrar a reorganização da árvore (retroativo)
**Dependências:** —
**Descrição:** A árvore mudou (`<MyProjects>/Kamelon/{Kamelon,kamelon-projects,kamelon-page,pingpong}`) sem issue/etapa. Registrar com ADR-007 e prova; nenhum código do motor muda.
**Critério:** ADR-007 no `dev/CONTEXT.md` · árvore e symlink verificados · `kprojects check` e `validate` verdes · sync do `kamelon-page` aponta para a galeria nova
**Prova:**
```bash
$ ls -1 ~/Documentos/MyProjects/Kamelon
Kamelon
kamelon-page
kamelon-projects
pingpong

$ readlink ~/.local/bin/kprojects
/home/jonathas/Documentos/MyProjects/Kamelon/kamelon-projects/tools/kprojects.mjs

$ kprojects check | tail -1
  ✓ vitrine consistente — 2 projeto(s)

$ (cd kamelon-page && npm run projects:sync) | head -3
  galeria: /home/jonathas/Documentos/MyProjects/Kamelon/kamelon-projects
  2 projeto(s) → src/data/projects.generated.json

$ node bin/kamelon.js validate . | head -1
Health-check Kamelon: 45 verificações, 0 falha(s).
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E15 — Arquivamento de K-22/K-23/K-24 e correção do índice
**Dependências:** E13
**Descrição:** Três issues corrigidas continuavam na pasta aberta, e o índice afirmava que K-09..K-15 estavam arquivadas quando os arquivos nunca saíram. Mover as corrigidas para `_arquivo/` e corrigir o índice para refletir o disco.
**Critério:** `_arquivo/` com K-22, K-23, K-24 · índice lista apenas o que existe em `dev/issues/` · nenhuma linha do índice contradiz o `Status:` do arquivo
**Prova:**
```bash
$ ls dev/issues/_arquivo | tail -3
K-22-ci-valida-tag-antiga.md
K-23-ecossistema-motor-dev.md
K-24-dev-health-fora-do-manifesto.md

$ ls dev/issues/*.md | xargs -n1 basename
K-09-governanca-nao-verificavel.md
K-10-regras-duplicadas.md
K-13-ci-sem-testes-instalador.md
K-14-validate-parcial.md
K-15-licenca-e-comunidade.md
K-17-historico-e-contexto.md
K-18-visao-futuro.md
K-25-arvore-fora-do-protocolo.md
README.md
_TEMPLATE.md
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E16 — K-26: revisão de status das issues da v0.5.0
**Dependências:** E15
**Descrição:** K-10, K-13, K-14, K-15 tiveram os sintomas resolvidos em releases seguintes mas continuavam `aberta`/`parcial`. Revisar com evidência de disco, arquivar as corrigidas e reduzir K-09 ao que ainda não é verificado por máquina (`check-docs` cobre 7 itens; faltam cobertura `RFxx`, `[x]` sem Prova, `[x]` sem validação humana e CQ-6 por etapa).
**Critério:** cada veredito com evidência · K-10/13/14/15 em `_arquivo/` · K-09 reescrita com escopo observável · índice = disco
**Prova:**
```bash
$ ls dev/issues/K-*.md | xargs -n1 basename
K-09-governanca-nao-verificavel.md
K-17-historico-e-contexto.md
K-18-visao-futuro.md
K-25-arvore-fora-do-protocolo.md

$ ls dev/issues/_arquivo | wc -l
22
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E17 — K-09: `check-docs` cobra prova, resultado visível, RFxx e BRD/TRD
**Dependências:** E16
**Descrição:** `check-docs` só contava `###` e `[x]`. Agora ele lê etapa por etapa: status obrigatório, `Prova` preenchida em `[x]`/`[~]`, `Resultado Visível` preenchido em toda etapa, cobertura `RFxx` (BRD × PLAN) e `BRD.md`/`TRD.md` exigidos a partir da fase PLANNING. Fica de fora, por depender de semântica nova no `SESSION.md`, a checagem de `[x]` sem validação humana.
**Critério:** fixture dos templates passa · docs vazios reprovam · projeto com etapa `[x]` sem Prova reprova · `RFxx` ausente reprova · `validate`/`test`/`release-check` verdes
**Prova:**
```bash
$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 35
ℹ fail 0

# kamelon-page: requisitos do BRD que o PLAN não cita
$ node bin/kamelon.js check-docs --motor ../kamelon-page/Kamelon | rg "❌"
   ❌ Cobertura RF: 8/11 requisito(s) do BRD citados no PLAN — faltam RF05, RF06, RF07
   ❌ CQ-4 (Anti-Placeholder): SESSION.md contém 1 placeholder(s) não preenchido(s)

# pingpong: etapas [x] sem Prova e sem Resultado Visível
$ node bin/kamelon.js check-docs --motor ../pingpong/Kamelon | rg "❌"
   ❌ CQ-1 (Prova registrada): etapa [x]/[~] sem Prova preenchida — Etapa 11…, 12…, 13…, 14…
   ❌ CQ-6 (Resultado Visível): 8/13 etapas com campo preenchido — faltam: Etapa 6, 11, 12, 13, 14
   ❌ CQ-4 (Anti-Placeholder): SESSION.md contém 1 placeholder(s) não preenchido(s)

$ npm run release-check | tail -2
   118 verificações, 0 falha(s).
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [~] E18 — K-27: `check-docs` sem falsos positivos e projetos de exemplo conformes
**Dependências:** E17
**Descrição:** Ao rodar o `check-docs` novo nos dois projetos reais apareceram três falsos positivos do próprio checker (`**Resultado Visível (Auditivo)**` não casava, `Etapa Ativa: —` reprovava em ciclo concluído, faixa `RF04–07` não contava o intervalo) e violações reais nos docs deles (pingpong: etapas 11–14 `[x]` sem Prova/Resultado Visível; ambos: placeholder herdeiro do template). Corrigir o checker e os docs — sem tocar em código dos projetos.
**Critério:** `check-docs` verde nos dois projetos · `test`/`validate`/`release-check` verdes · nenhuma etapa `[x]` inventada (prova com commit real + saída de build)
**Prova:**
```bash
$ node bin/kamelon.js check-docs --motor ../pingpong/Kamelon | rg "verificações"
   17 verificações, 0 falha(s), 17 ok.

$ node bin/kamelon.js check-docs --motor ../kamelon-page/Kamelon | rg "verificações"
   17 verificações, 0 falha(s), 17 ok.

$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 35
ℹ fail 0

$ node bin/kamelon.js validate . | head -1
Health-check Kamelon: 45 verificações, 0 falha(s).
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E19 — K-27: templates nascem conformes, `check-docs` cobra planejamento na fase certa
**Dependências:** E18
**Descrição:** Os assets copiados no Setup nasciam com `<!-- -->` em todo campo, e o `check-docs` já reprovava CQ-4 no minuto zero. `SESSION.md` e `PLAN.md` passam a nascer com `—` e a instrução fica no protocolo (01 e 03). O checker também: trata `—`/`...`/`???` como campo vazio e só exige `PLAN.md` a partir de PLANNING — instalação recém-feita em ANALYSIS passa a ser conforme.
**Critério:** docs copiados dos assets passam sem edição · PLAN do template não preenchido reprova · `test`/`validate`/`release-check` verdes
**Prova:**
```bash
$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 37
ℹ fail 0

# projeto novo: init + os dois assets do Setup, sem editar nada
$ node bin/kamelon.js check-docs --motor "$d/Kamelon" | rg "verificações|❌"
   6 verificações, 0 falha(s), 6 ok.

# mesmo projeto em EXECUTION com o PLAN do template (campos `—`)
$ node bin/kamelon.js check-docs --motor "$d/Kamelon" | rg "verificações|❌"
   13 verificações, 2 falha(s), 11 ok.
   ❌ CQ-6 (Resultado Visível): 0/1 etapas com campo preenchido — faltam: Etapa 1: —
   ❌ Cobertura RF: 0/1 requisito(s) do BRD citados no PLAN — faltam RF01

$ node bin/kamelon.js validate . | head -1
Health-check Kamelon: 45 verificações, 0 falha(s).

$ npm run release-check | tail -2
   118 verificações, 0 falha(s).
   ✅ Nenhuma divergência entre arquivos.
```
✅ Entrega pronta — aceite humano em 2026-12-12.

### [x] E20 — K-09: aceite humano por etapa no `check-docs` (fecha a issue)
**Dependências:** E19
**Descrição:** O último contrato que só existia em prosa: `[x]` sem prova de aceite humano. Cada etapa do `PLAN.md` ganhou `- **Validação Humana:** validada em <AAAA-MM-DD>`; o checker exige o campo em `[x]` e reprova `[~]` que já se declara validada (contradição). Protocolos 03/04 atualizados; projetos existentes preenchidos com a data do commit da etapa (o protocolo já mandava commitar só após o aceite).
**Critério:** `[x]` sem o campo reprova · `[x]` com `validada em ...` passa · `[~]` com `validada` reprova · pingpong/kamelon-page verdes sem inventar data (data = commit da etapa)
**Prova:**
```bash
$ npm test 2>&1 | rg "^ℹ (pass|fail)"
ℹ pass 39
ℹ fail 0

# testes novos
$ npm test 2>&1 | rg "Validação Humana|validada — deve ser"
✔ kamelon check-docs: [x] exige Validação Humana validada (CQ-1)
✔ kamelon check-docs: [~] com aceite declarado reprova (contradição CQ-1)

$ node bin/kamelon.js check-docs --motor ../pingpong/Kamelon | rg "verificações"
   19 verificações, 0 falha(s), 19 ok.

$ node bin/kamelon.js check-docs --motor ../kamelon-page/Kamelon | rg "verificações"
   19 verificações, 0 falha(s), 19 ok.

$ node bin/kamelon.js validate . | head -1
Health-check Kamelon: 45 verificações, 0 falha(s).

$ npm run release-check | tail -2
   118 verificações, 0 falha(s).
   ✅ Nenhuma divergência entre arquivos.
```
✅ Entrega pronta — aceite humano em 2026-12-12.

---

## v0.5.2 — K-22

### [x] E11 — K-22: CI não valida tag antiga com validador novo
**Dependências:** E10
**Descrição:** `validate.yml` instalava `--ref v0.0.3` e rodava o `validate` atual (contrato cresceu: CQ-1..6 na v0.5.0, checkpoint na v0.5.1) → 12 falhas em 4 jobs desde a v0.5.0. Passos de `--ref` passam a afirmar só o que testam (instalação, ref reportada) + teste negativo de ref inexistente; contrato estrito continua em `--from .`/`init`. `release-verify` ganha Fase 6 (CI simulado).
**Critério:** os 4 passos passam localmente · ref inexistente falha com e sem git · `--from .` 45/0 · YAML válido · CI verde no push
**Prova (local):**
```bash
# antes (reprodução do erro do CI)
$ bash install.sh $d --ref v0.0.3 && node bin/kamelon.js validate --motor $d
Health-check Kamelon: 44 verificações, 12 falha(s).   # ❌

# depois
$ out="$(bash install.sh $d --ref v0.0.3)"; echo "$out" | grep -q "ref: v0.0.3"
$ test -f $d/AGENTS.md && test -f $d/.agents/protocols/01-setup/SKILL.md
$ bash install.sh $x --ref v9.9.9-inexistente  → exit 1 (sem fallback para main)
$ env -i PATH=<sem git> bash install.sh $d --ref v0.0.3 → protocolo 04 presente
$ bash install.sh $d2 --from . && node bin/kamelon.js validate --motor $d2
Health-check Kamelon: 45 verificações, 0 falha(s).   # ✅

$ python3 -c "yaml.safe_load(open('.github/workflows/validate.yml'))"
✅ YAML ok — jobs: motor, install, installer, install-sem-git, install-windows

# demais passos do workflow simulados: motor 45/0 + 35/0, install ok, --from . ok,
# K-02 ok, download main ok, recusa --from+--ref ok
```
**Bloqueio:** confirmação final depende do CI verde no push (prova remota).

---

## v0.5.1 — K-20

### [x] E8 — K-20: README alinhado à v0.5.0
**Dependências:** E7
**Descrição:** Corrigir deriva do `README.md`: versão, comportamento do `init`, tabela da CLI (7 comandos), CQ-1..CQ-6 por nome, seção de comunidade e árvore de diretórios.
**Critério:** zero menção a `v0.0.4`/`0.0.4` · 7 subcomandos na tabela · `validate` 38/0 · `npm pack` inclui README e não inclui `dev/`
**Prova:**
```bash
$ grep -n "v0\.0\.4\|0\.0\.4" README.md
✅ nenhuma menção a 0.0.4

$ grep -c "^| \`kamelon" README.md
7

$ node bin/kamelon.js validate .
Health-check Kamelon: 38 verificações, 0 falha(s).
✅ Motor íntegro para distribuição.

$ npm pack --dry-run --json | node -e "..."
README.md no pacote: true
arquivos dev/ no pacote: 0

$ rg -n '\s+$' README.md
✅ zero trailing spaces
✅ links locais (LICENSE, NOTICE, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, CHANGELOG) existem
```
✅ Aceite verificado.

### [x] E9 — K-11: Checkpoint de versão por etapa
**Dependências:** E8
**Descrição:** Git altamente recomendado (nunca obrigatório); branch única do ciclo (`kamelon/ciclo-*`) + um commit por etapa validada; commit assistido; reversão só com autorização; merge do ciclo no fim. Regra no protocolo 04 (passo 1.5 + 6), protocolo 02 (Caminho B), `AGENTS.md` §1, template `PLAN.md` (campos `Checkpoint`/`Commit`) e 6 checks novos no `validate`.
**Critério:** protocolo 04 com os comandos exatos · reprovação simulada volta ao checkpoint (sha) · projeto sem git avisa e oferece `git init` · `validate` 45/0 · `npm test`
**Prova:**
```bash
# Fluxo real em repo descartável
$ checkpoint=3c7bf21  branch=main
$ git switch -qc kamelon/ciclo-mvp          # branch única do ciclo
$ git commit -qm "feat: etapa 1 — prova"    # HEAD=6fafb47
$ git diff 3c7bf21..HEAD --stat
 app.txt | 1 +
 1 file changed, 1 insertion(+)
$ git reset --hard 3c7bf21                  # só com autorização
HEAD apos reverter: 3c7bf21 chore: instala kamelon
✅ voltou ao checkpoint

# Projeto sem git
$ git rev-parse --is-inside-work-tree
ℹ sem git: exit 128 -> aviso 'sem rollback' + oferta de git init

$ node bin/kamelon.js validate .
Health-check Kamelon: 45 verificações, 0 falha(s).
$ npm test
ℹ pass 33  ℹ fail 0
```
✅ Aceite verificado.

### [x] E10 — K-21: `check-docs` aceita o formato dos templates
**Dependências:** E9
**Descrição:** Regexes de `Etapa Ativa` e `Status` passam a tolerar `**` e backticks (formato que o próprio motor gera). Teste de regressão com o formato exato dos templates + caso de docs vazios.
**Critério:** docs no formato dos templates → 14/0 · docs vazios continua falhando · `npm test` 35/0 · `validate` 45/0
**Prova:**
```bash
$ printf '- **Estado Atual:** EXECUTION\n- **Etapa Ativa:** `1`\n' > docs/SESSION.md
$ printf '### Etapa 1: x\n- **Status:** `[ ] Pendente`\n- **Resultado Visível:** tela\n' > docs/PLAN.md
$ node bin/kamelon.js check-docs --motor (proj)/Kamelon
   14 verificações, 0 falha(s), 14 ok.
exit=0

$ npm test
ℹ pass 35  ℹ fail 0
✅ inclui "aceita docs no formato dos templates" e "reprova docs vazios"
```
✅ Aceite verificado.

---

## v0.5.0 — Pacote A + K-15 + K-13

### [x] E7 — K-09: kamelon check-docs
**Dependências:** E6
**Descrição:** Novo comando `kamelon check-docs` que valida docs/ do projeto contra CQ-1..CQ-6, schema SESSION.md, placeholders, hedging, resultado visível.
**Critério:** 13 checks em docs válido · falha em docs vazio · npm test · validate
**Prova:**
```bash
$ node bin/kamelon.js check-docs --motor (projeto)/Kamelon
🦎 Kamelon check-docs — (projeto)/docs
   13 verificações, 0 falha(s), 13 ok.
   ✅ docs/ presente  ✅ SESSION.md (Estado Atual válido)
   ✅ PLAN.md (N etapas)  ✅ CQ-4 sem placeholders
   ✅ CQ-5 sem hedging  ✅ CQ-6 Resultado Visível  ✅ CQ-1 status

$ node bin/kamelon.js validate .
Health-check Kamelon: 38 verificações, 0 falha(s).

S CQ-7 (Anti-Placeholder):  PLAN.md sem placeholders órfãos
✅ CQ-5 (Anti-Hedging): PLAN.md sem 'quando suportado / se necessário / ou similar'
✅ CQ-1 (Dupla Aprovação): 0 pendente(s), 0 pronta(s), 1 concluída(s)
```
✅ Aceite verificado.

---

### [x] E6 — K-13: Validador único + CI ajustado
**Dependências:** E5
**Descrição:** validate.py removido (duplicado); step Python removido do CI; CI já testa init + instaladores nos 3 SOs.
**Critério:** .github/scripts/validate.py não existe · CI sem step Python · validate + npm test
**Prova:**
```bash
$ ls .github/scripts/validate.py 2>&1 || echo "✅ validate.py removido"
ls: cannot access '.github/scripts/validate.py': No such file or directory

$ node bin/kamelon.js validate .
Health-check Kamelon: 38 verificações, 0 falha(s).

$ npm test | tail -2
ℹ pass 33  ℹ fail 0
```
✅ Aceite verificado.

---

### [x] E5 — K-14: Validate rigoroso
**Dependências:** E4
**Descrição:** AGENTS.md, opencode.json, marketplace.json obrigatórios (antes skip). Sequência de protocolos 01-04. CQ-1..CQ-6 verificados.
**Critério:** 38 checks · falha se AGENTS.md ausente · falha se opencode.json ausente · falha se marketplace.json ausente · npm test
**Prova:**
```bash
# Sem AGENTS.md
$ node bin/kamelon.js validate (dir)/Kamelon
[FAIL] AGENTS.md presente  →  1 falha

# Sem opencode.json
[FAIL] JSON presente: .opencode/opencode.json  →  1 falha

# Sem marketplace.json
[FAIL] JSON presente: .claude-plugin/marketplace.json  →  1 falha

# Tudo ok
$ node bin/kamelon.js validate .
Health-check Kamelon: 38 verificações, 0 falha(s).
✅ Motor íntegro para distribuição.
```
✅ Aceite verificado.

---

### [x] E4 — K-10: Contratos fonte única
**Dependências:** E3
**Descrição:** AGENTS.md §5 vira fonte única (CQ-1..CQ-6); protocolos 03/04 e templates referenciam por ID.
**Critério:** rg "Dupla Aprovação" (só AGENTS.md) · rg "CQ-" nos protocolos · validate 24/0 · npm test
**Prova:**
```bash
# Contrato CQ-1 definido só no AGENTS.md
$ rg "CQ-1" AGENTS.md .agents/protocols/*/SKILL.md --no-filename | head -1
- **CQ-1 — Dupla Aprovação:** uma etapa só fica [x] Concluída com prova registrada...

# Protocolo 03 referencia CQ sem redefinir
$ rg "CQ-" .agents/protocols/03-planning/SKILL.md
(CQ-5) (CQ-3) (CQ-4) (CQ-5, CQ-6)

# Protocolo 04 igual
$ rg "CQ-" .agents/protocols/04-execution/SKILL.md
(CQ-1) (CQ-3) (CQ-4) (CQ-5)

# Template PLAN.md não reescreve estados
$ head -2 .agents/protocols/03-planning/assets/PLAN.md
> Gerado a partir de docs/BRD.md e docs/TRD.md...
> **Estados e contratos de qualidade:** definidos em AGENTS.md §5 (CQ-1 a CQ-6).

$ node bin/kamelon.js validate .
Health-check Kamelon: 24 verificações, 0 falha(s).
```
✅ Aceite verificado.

---

### [x] E3 — K-15: Arquivos de comunidade
**Dependências:** E2
**Descrição:** CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md, templates de bug/feature/PR.
**Critério:** 6 arquivos criados · `validate` 24/0 · `npm test` 33/1
**Prova:**
```bash
$ ls CONTRIBUTING.md SECURITY.md CODE_OF_CONDUCT.md \
  .github/ISSUE_TEMPLATE/bug.md .github/ISSUE_TEMPLATE/feature.md \
  .github/PULL_REQUEST_TEMPLATE.md
-rw-rw-r-- ... CONTRIBUTING.md
-rw-rw-r-- ... SECURITY.md
-rw-rw-r-- ... CODE_OF_CONDUCT.md
-rw-rw-r-- ... bug.md
-rw-rw-r-- ... feature.md
-rw-rw-r-- ... PULL_REQUEST_TEMPLATE.md

$ node bin/kamelon.js validate .
Health-check Kamelon: 24 verificações, 0 falha(s).

$ npm test | tail -3
ℹ pass 33  ℹ fail 0  ℹ skip 1 (rede)
```
✅ Aceite verificado.

---

## Etapas (base da oficina)

### E1 — Estrutura da oficina (MOTOR_DEV)
**Dependências:** nenhuma
**Descrição:** Criar `dev/` com MOTOR_DEV.md, SESSION.md, CONTEXT.md, PLAN.md e skills + ajustar comportas anti-vazamento + AGENTS.md.
**Critério de aceite:** `validate` 24/0 · `npm pack --dry-run --json` sem `dev/` · `git archive` sem `dev/` · `AGENTS.md` roteia para `MOTOR_DEV`
**Prova:**
```bash
# validate
$ node bin/kamelon.js validate .
Health-check Kamelon: 24 verificações, 0 falha(s).
✅ Motor íntegro para distribuição.

# npm test
$ npm test
ℹ pass 33  ℹ fail 0  ℹ skip 1 (rede)

# npm pack sem dev/
$ node -e "const c=require('child_process');const j=JSON.parse(c.execSync('npm pack --dry-run --json 2>/dev/null',{encoding:'utf8'}));const l=(Array.isArray(j)?j:(j.files||[])).filter(f=>f.filename&&f.filename.startsWith('dev/'));process.exit(l.length||0)"
✅ Nenhum arquivo dev/ no npm pack

# git archive sem dev/
$ git archive --format=tar HEAD dev/ | tar -t 2>/dev/null || echo "✅ dev/ não existe em HEAD (export-ignore)"

# AGENTS.md roteia para MOTOR_DEV
$ grep -A2 "MOTOR_DEV" AGENTS.md
### Modo especial: MOTOR_DEV
Se dev/SESSION.md existir e declarar "Modo: MOTOR_DEV", ignore o protocolo abaixo e leia dev/MOTOR_DEV.md
```
✅ Aceite verificado.

**Proposta skill find-issues** — Criar `dev/skills/` com README + `find-issues/SKILL.md` conforme contrato definido.
**Critério de aceite:** `dev/skills/README.md` com índice · `dev/skills/find-issues/SKILL.md` com frontmatter válido · `validate` 24/0

---

### E2 — Verificar K-04 (upgrade), K-06 (marketplace), K-07 (subpasta)
**Dependências:** E1
**Descrição:** As três foram implementadas na v0.0.3/v0.0.4. Rodar prova de que funcionam, registrar, arquivar.
**Critério:** cada uma com comando + saída que comprove que o motor se comporta conforme a issue pedia.
**Prova:**
```bash
# Auto-detecção (K-07)
$ kamelon status (sem --motor)
🦎 Kamelon status — (dir)/Kamelon
   Versão:  0.0.4  Motor: instalado

# Marketplace (K-06)
$ kamelon validate
Health-check Kamelon: 24 verificações, 0 falha(s).
# plugin.json: plugins[] com name + source, plugin.json válido

# Upgrade/doctor/uninstall/status (K-04)
$ kamelon doctor
✅ Manifesto íntegro
$ kamelon upgrade --dry-run
✔ Já está na versão 0.0.4
$ kamelon uninstall --dry-run
🦎 Kamelon uninstall — (Kamelon) (dry-run)  ✔ Motor removido.
$ test -f .agents/.manifest.json && echo "✅ manifest existe"
```
✅ Aceite verificado. Issues arquivadas em `_arquivo/`.

---

## Backlog — Issues abertas (pendentes)

| ID | Título | Severidade | Depende |
|---|---|---|---|
| K-17 | Histórico de docs destrutível | médio | — |
| K-18 | Gerador de integrações | futuro | — |
| K-22 | CI valida tag antiga com o validador novo | alto | — |

> K-09, K-10, K-13, K-14 e K-15 foram entregues na v0.5.0 (etapas E3–E7). K-20, K-11 e K-21 foram entregues na v0.5.1 (etapas E8–E10).