# Changelog

Todas as mudanças relevantes do **Motor Kamelon**.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e em [SemVer](https://semver.org/lang/pt-BR/), com a regra 0.x do projeto (ver `issues/K-19`):

- **PATCH** — correção compatível (bugs, mensagens, CI)
- **MINOR** — mudança em protocolo/template/CLI que exige migração
- **1.0.0** — congelamento do schema de `docs/` e da CLI

Bump acontece no **fechamento de um bloco de issues**, com tag anotada `vX.Y.Z`.

## [0.8.2] — 2026-12-25

### Corrigido
- **Publicação congruente com a tag** — o tarball `kamelon@0.8.1` no npm havia sido publicado a partir de `b00185d`, antes das correções que entraram no tag `v0.8.1` (comentário antigo em `lib/install.js` e CHANGELOG sem os itens da 0.8.1). A 0.8.2 republica o conteúdo exato do tag `v0.8.2`; o `release.yml` pula `npm publish` quando a versão já existe.

## [0.8.1] — 2026-12-25

### Corrigido
- **Pacote MCP renomeado para `@kamelonorg/mcp`** — nome `kamelon` indisponível como organização no npm; configs e comandos atualizados.
- **Workflow de release com YAML inválido** — o heredoc das notas do release ficou sem indentação dentro do bloco `run: |` desde a 0.7.1; o GitHub rejeitava `release.yml` com 0 jobs. Indentação corrigida e `npm publish` agora é idempotente (pula versão já publicada no npm).
- **`@kamelonorg/mcp@0.1.1`** — dependência `kamelon` corrigida de `^0.7.0` para `^0.8.0` (em semver 0.x a faixa antiga resolvia 0.7.0, sem `lib/core/documents`, quebrando todas as tools num install limpo); `loadMotor()` resolve o motor pela resolução do Node (dependência hoisted) e `serverInfo.version` vem do `package.json` do pacote.
- **Referências ao nome antigo** — comentário em `lib/install.js` e lockfile do pacote MCP atualizados para `@kamelonorg/mcp`.

## [0.8.0] — 2026-12-25

> **Marco:** MVP MCP funcional — adaptador `@kamelon/mcp` público, 3 ferramentas de consulta, config para OpenCode e Claude Code, gate coberto.

### Adicionado
- **`@kamelon/mcp`** — pacote npm público com servidor MCP stdio; ferramentas `status`, `context`, `report`; resolve o motor Kamelon por dependência (K-28/K-29/K-30/E37).
- **`kamelon mcp status|install|check`** — subcomando de gerenciamento do adaptador MCP (instalação global, diagnóstico por projeto) (E37).
- **`render --target mcp`** — gera configs para OpenCode (`.opencode/mcp.json`, `mcp.servers.kamelon`) e Claude Code (`.mcp.json` no plugin); **0 conflitos** com `--target all` (K-28/E37).
- **`kamelon init` separado de `kamelon mcp install`** — o MCP vira instalação global, não inicialização de projeto (E37).
- **Gate do release-check** — valida schema `kamelon.json` × `schema.json`, `render --target all` sem colisão, `packages/` fora do tarball; +9 checks (E38).
- **Teste de protocolo MCP real** — `listTools` + `status` + `context` via JSON-RPC/stdin (E38).
- **`dev:health` executável** — `node scripts/dev-health.js` com `--json` e `--gate` (E36).

### Alterado
- **Tools renomeadas** — `kamelon_status` → `status`, `kamelon_context` → `context`, `kamelon_report` → `report` (sem prefixo duplo no cliente) (K-30/E37).
- **`metrics.js`** — grava em `~/.kamelon/mcp-usage.jsonl` (fora do pacote) (E37).
- **`integrations/schema.json`** — target `mcp` adicionado ao schema (E37).
- **`lib/install.js`** — `installMcp()` função exportada para instalação global (E37).
- **`scripts/release-check.js`** — valida índice de issues da oficina (E36).

### Corrigido
- **Config MCP não colide mais com o plugin do Claude** — `render --target all` não sobrescreve `skills` do `plugin.json` (K-28/E37).
- **Servidor resolve motor por pacote** — `loadMotor()` busca `kamelon/lib/core/documents` via dependência npm, sem `--motor` (K-29/E37).

## [0.7.0] — 2026-12-12

### Adicionado
- **`kamelon cycle archive <nome>`** — arquiva BRD/TRD/PLAN do ciclo atual em `docs/archive/<AAAA-MM-DD>-<nome>/`; `SESSION.md` e `CONTEXT.md` atravessam ciclos (K-17/E22).
- **`kamelon log rotate [n]`** — move o diário excedente do `SESSION.md` para `docs/archive/log-<ano>.md`; mantém as últimas `n` entradas (padrão 40) (K-17/E26).
- **`kamelon check-docs`** agora verifica: `Prova` preenchida em `[x]`/`[~]`, `Resultado Visível` em cada etapa, cobertura `RFxx` (BRD × PLAN), `BRD.md`/`TRD.md` a partir da fase PLANNING, `Validação Humana: validada em <data>` em `[x]` e `[~]` que se declara validada (contradição) (K-09/E17/E20).
- **Diário append-only** — `## Log` no `SESSION.md` com uma linha datada por entrega; `check-docs` exige seção, formato e conteúdo quando há etapa `[x]`/`[~]` (K-17/E23).
- **Teto do `CONTEXT.md`** — 200 linhas (meta 120); `check-docs` reprova acima; ADRs vão para `docs/adr/NNN-titulo.md` com índice de uma linha (K-17/E24/E26).
- **Guarda de setup** — Protocolo 01 só materializa `docs/` vazio; com `SESSION.md` presente, lê a fase e pergunta se continua ou inicia ciclo novo (K-17/E21).
- **`kamelon status` corrigido** — lê `Estado Atual`/`Etapa Ativa`/`Última Ação`/`Prova da Etapa` reais e conta status por bloco de etapa (antes: `fase desconhecida` e `13 + 14 = 27`). Mostra linhas do `CONTEXT` e ADRs (K-17/E25).
- **Revisão de status das issues herdadas** — K-10 corrigida, K-13, K-14, K-15 arquivadas com evidência; K-09 teve escopo reduzido ao que ainda era prosa (K-26/E16).
- **ADR-007 e ADR-008** — árvore dedicada e arquivo morto em markdown com decisões medidas.

### Alterado
- **Templates sem placeholder** — `SESSION.md` e `PLAN.md` nascem com `—` em vez de `<!-- -->`; `check-docs` trata `—`/`...`/`???` como campo vazio (K-27/E19).
- **`check-docs` sem falsos positivos** — aceita `Resultado Visível (Auditivo)`, `Etapa Ativa: —` em ciclo concluído e faixa `RF04–07` (K-27/E18).
- **`Cycle Feedback` no `AGENTS.md`** — agora aponta `kamelon cycle archive` antes de escrever o BRD do ciclo novo.

## [0.0.4] — 2026-12-09

### Adicionado
- **Auto-detecção do motor em subpasta** — `kamelon status`, `doctor`, `upgrade`, `uninstall` e `validate` agora detectam automaticamente o motor em `./Kamelon/` quando executados na raiz do projeto, sem necessidade de `--motor Kamelon` (K-09 parcial).

### Corrigido
- **v0.0.3 não publicada no npm** — `npm publish` agora faz parte do workflow de release.

## [0.5.0] — 2026-12-10

### Adicionado
- **Contratos de Qualidade com IDs (CQ-1 a CQ-6)** — fonte única no `AGENTS.md` §5; protocolos e templates referenciam por ID em vez de reescrever (K-10).
- **`kamelon check-docs`** — novo subcomando que valida a conformidade dos `docs/` do projeto contra os contratos Kamelon: schema do `SESSION.md`, CQ-4 (Anti-Placeholder), CQ-5 (Anti-Hedging), CQ-6 (Resultado Visível), CQ-1 (Dupla Aprovação) (K-09).
- **Arquivos de comunidade** — `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, templates de bug/feature/PR no `.github/` (K-15).
- **Skill `find-issues`** — auditoria crítica do motor com evidência reproduzível (dev/skills/).
- **Skill `release-verify`** — auditoria pré-release com 15 verificações em 5 fases (dev/skills/).
- **CI anti-vazamento** — steps que garantem que `dev/` não aparece no `npm pack` nem no `git archive`.

### Alterado
- **Validate agora é rigoroso** — `AGENTS.md`, `.opencode/opencode.json`, `.claude-plugin/marketplace.json` e `.vscode/settings.json` são **obrigatórios** (antes podiam estar ausentes). Sequência de protocolos (01-04) verificada. CQ-1 a CQ-6 no `AGENTS.md` validados. 38 checks (antes 24) (K-14).
- **Validador único (Node)** — `.github/scripts/validate.py` removido. CI roda apenas `node bin/kamelon.js validate .` (K-13).
- **Duplicação de contratos eliminada** — protocolos 03 e 04 e template `PLAN.md` não redefinem mais os contratos de qualidade; referenciam CQ-N (K-10).
- **`plugin.json` atualizado** — versão `0.0.2` → `0.5.0`.

### Corrigido
- **Trailing whitespace** removido de `AGENTS.md`, `bug.md` e `PULL_REQUEST_TEMPLATE.md`.

## [0.5.1] — 2026-12-10

### Adicionado
- **Checkpoint de versão por etapa (K-11)** — protocolo 04, passo 1.5: git **altamente recomendado, nunca obrigatório** (sem repositório → aviso de "sem rollback" + oferta de `git init`, recusa registrada); árvore limpa via `git status --porcelain`; **uma** branch por ciclo (`kamelon/ciclo-<nome>`) em vez de branch por etapa; SHA do checkpoint anotado no `PLAN.md`.
- **Commit assistido** — ao validar a etapa, a IA propõe `feat: etapa N — <título>` e só executa com o OK do humano; reprovação mostra `git diff <checkpoint>..HEAD --stat` e **só reverte com autorização explícita**; fecho do ciclo com merge `--no-ff` e remoção da branch, ambos confirmados (K-11).
- **Regra curta no protocolo 02** — Caminho B confirma repositório limpo/checkpoint antes de editar `docs/` (K-11).
- **Template `PLAN.md`** — campos `Checkpoint` e `Commit` em cada etapa.
- **`validate` com 6 checks novos** — detecção de git, branch do ciclo, seção de checkpoint, commit assistido e referência no protocolo 02 (45 verificações no total).
- **Testes do `check-docs`** — formato dos templates (14/0) e docs vazios reprovados.

### Corrigido
- **README alinhado à v0.5.0 (K-20)** — versão no header e nos exemplos de release, comportamento real do `init` (`<dir>/Kamelon/` + `docs/`), tabela com os 7 comandos da CLI, CQ-1 a CQ-6 nomeados, links de comunidade e árvore de diretórios.
- **`check-docs` reprovava os próprios templates (K-21)** — `Etapa Ativa` e `Status` agora toleram `**` e backticks que o motor gera; um projeto novo preenchido no formato oficial passa com 14/0.

## [0.6.0] — 2026-12-10

### Adicionado
- **Gate executável contra fato duplicado** — `scripts/release-check.js`: 112 verificações sem dependências (versão única, CLI × README, plugin.json × frontmatter, manifesto dev, contrato atual, higiene). Roda como `npm run release-check` e é o primeiro job do CI (`release-check` antes da matriz de sistema).
- **Ecossistema motor-dev (K-23)** — manifesto `dev/manifest.json` com skills inventariadas; skill `dev:health` para varredura automática na abertura da sessão (skills vivas/mortas, gate, issues); `MOTOR_DEV.md` com diagnóstico automático como passo 1.
- **Validação de skills no gate** — `release-check.js` verifica que toda skill do manifesto tem SKILL.md com frontmatching, e que toda skill em disco está registrada (sem skills órfãs).
- **Concorrência no CI** — `concurrency` adicionada ao `validate.yml` para cancelar execuções duplicadas.

### Corrigido
- **CI `validate` vermelho desde a v0.5.0 (K-22)** — passos `--ref` instalavam tag antiga e rodavam validador atual. Agora afirmam instalação + ref + ref inexistente falha; contrato estrito em `--from .`.
- **plugin.json com descrições divergentes do SKILL.md** — 3 skills (01-setup, 03-planning, 04-execution) estavam dessincronizadas; corrigido para igualar ao frontmatter.
- **README com contagens hardcoded** — "38 verificações" e "13 verificações" removidos; versão, tar e `--ref` atualizados de 0.5.0 para 0.5.1.
- **release-verify skill envelhecida** — substituída por 3 linhas: "rode `node scripts/release-check.js`".

### Alterado
- `npm run check` agora inclui validate + test + release-check.
- `validate.yml` job `release-check` roda primeiro (falha rápido).
- Tabela de comandos do README ganha `kamelon help`.

## [Não publicado]

### Corrigido
- **CI `validate` vermelho desde a v0.5.0 (K-22)** — os passos de `--ref` instalavam a tag `v0.0.3` e rodavam o `validate` atual, que cobra um contrato novo (CQ-1..CQ-6 desde a v0.5.0, checkpoint desde a v0.5.1). Agora os passos afirmam o que testam — instalação concluída e ref reportada — mais um teste negativo (`--ref` inexistente precisa falhar, provando que não há fallback para a `main`). O contrato estrito continua onde pertence: `init` e `install.sh --from .` sobre a árvore atual.

### Adicionado
- **`release-verify` Fase 6 — CI simulado** — executa os passos do `validate.yml` que envolvem instaladores; foi a lacuna que deixou o K-22 passar nos 15 checks locais.

## [0.0.3] — 2026-12-09

### Adicionado
- **Modo B (subpasta) funcional** — `kamelon init meu-app` cria `meu-app/Kamelon/` (motor) + `meu-app/docs/` (produto). Flag global `--motor` em todos os subcomandos (K-07).
- **Marketplace Claude válido** — `.claude-plugin/marketplace.json` com schema oficial (`plugins[]`) + plugin com 4 skills; validação no health-check (K-06).
- **Manifest + ciclo de vida** — `.agents/.manifest.json` (hashes por arquivo), `kamelon doctor`, `upgrade`, `uninstall`, `status` (K-04).
- `--ref <tag>` nos instaladores — instala versão exata (`--ref v0.0.2`) em vez da `main` mutável.

### Alterado
- `kamelon init` cria estrutura subpasta por padrão (antes instalava na raiz).
- Protocolos usam `MOTOR_DIR` para referências relativas (Modo B).
- README reescrito: npm first, 140 linhas, sem "futuro"/"pré-pré-alpha".

## [0.0.2] — 2026-12-09

Primeira versão em que a instalação funciona em **todos** os caminhos suportados.

### Corrigido
- **Windows:** `install.ps1` procurava `kamelon-main/`, mas o GitHub extrai `Kamelon-main/` (preserva o case do repositório) — a instalação de 1 linha (`irm … | iex`) falhava sempre. Agora o diretório é descoberto dinamicamente (K-01).
- **Linux/macOS sem git:** o fallback por `curl` do `install.sh` falhava pelo mesmo motivo (K-01).
- `install.sh --force` como único argumento abortava com `mkdir: opção não reconhecida "--force"` (K-02).
- `--force` apagava `.agents/skills/` de terceiros. A instalação passou a ser **arquivo por arquivo**: só arquivos do motor são atualizados, e o que é seu é preservado e reportado (K-03).
- Flags desconhecidas eram ignoradas em silêncio — `kamelon init --dry-run` instalava de verdade. Agora flag desconhecida falha com `exit 1` e disco intocado (K-05).
- Pacote incompleto gerava `ENOENT` cru; agora o CLI lista as fontes ausentes e sai com código 1 (K-08).
- `kamelon --version` podia divergir do `package.json`. A versão agora tem fonte única (`package.json`) (K-12).

### Adicionado
- `--dry-run` (imprime o plano de cópia sem escrever) e `--help` por subcomando.
- `--from <pasta>` nos instaladores: instala a partir de um pacote/diretório local, sem download — habilita instalação offline a partir dos artefatos de release.
- 12 testes automatizados (`node --test`) cobrindo instalação, idempotência, conflito, preservação de skill, `.vscode` intocado, `--dry-run`, flags inválidas e `validate`.
- CI com 5 jobs: motor, matriz de instalação (ubuntu/macos/windows), instaladores de shell, **regressão sem git** e **Windows/PowerShell**.
- `npm test`, `npm run validate` e `prepublishOnly`.

### Alterado
- Saída da instalação agora é por item, com contagem (`+ novo`, `↻ atualizado`, `= idêntico`, `!! conflito`, `· preservado`).

### Notas
- `install.ps1` foi reescrito e **validado no CI em `windows-latest`** (PowerShell real, download + `--force --from` + preservação de skill), run `48231272546`.
- Todos os jobs verdes: motor, instalação (ubuntu/macos/windows), instaladores shell, regressão "sem git" e Windows/PowerShell.

## [0.0.1-alpha] — versão inicial

- Motor de governança: `AGENTS.md` + 4 protocolos (Setup → Análise → Planejamento → Execução).
- Integrações: OpenCode, Claude Code (`.claude-plugin`), GitHub Copilot (`.vscode`).
- CLI `kamelon init` / `validate`, instaladores `install.sh` e `install.ps1`.
