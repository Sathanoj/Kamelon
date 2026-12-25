<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo.png">
    <img src="assets/logo.png" alt="Kamelon" width="150" style="border-radius: 12px;">
  </picture>
</p>

<h1 align="center">Kamelon</h1>

<p align="center">
  <strong>Um framework de Spec Scaffold para governar agentes de IA com controle de estado, fases e validação humana.</strong>
</p>

<p align="center">
  · <a href="https://www.npmjs.com/package/kamelon"><code>v0.8.0</code></a>
  · <a href="LICENSE">Apache-2.0</a>
  · <a href="https://github.com/Sathanoj/Kamelon/actions/workflows/validate.yml"><img src="https://github.com/Sathanoj/Kamelon/actions/workflows/validate.yml/badge.svg" alt="validate" style="vertical-align: middle;"></a>
  ·
</p>

<p align="center">
  O Kamelon transforma agentes de IA em <strong>analistas de sistemas</strong> que entrevistam, projetam, planejam e executam — com portões de aprovação humana em cada fase e contratos de qualidade verificáveis por máquina.
</p>

---

## Instalação

Instala o Kamelon na sua máquina (uma vez só):

```bash
npm install -g kamelon
```

> Alternativas: `bash <(curl -fsSL ...)` (Linux/macOS) ou PowerShell (Windows) — veja [instalação alternativa](#instalação-alternativa).

Depois de instalar, `kamelon` está disponível no terminal.

---

## Primeiro projeto

```bash
cd meu-app
kamelon init
```

O `init` prepara o projeto para usar o Kamelon:

```
meu-app/
├── Kamelon/        ← motor (regras, protocolos, skills)
└── docs/           ← sua documentação de desenvolvimento
```

Abra o **OpenCode** ou **Claude Code** na pasta `meu-app` e diga:

> **"Inicie o Kamelon"**

O motor detecta se o projeto é novo ou em andamento e conduz o fluxo completo: escopo → planejamento → execução, com aprovação humana em cada etapa.

---

## MCP (Model Context Protocol)

Com o MCP ativo, os agentes consultam o estado do projeto **sem ler arquivos** — mais rápido e confiável.

### Ativar

```bash
# 1. Gera as configurações para os agentes
kamelon render --target mcp --out .

# 2. (opcional) Instala globalmente para todos os projetos
kamelon mcp install
```

Isso configura o OpenCode (`.opencode/mcp.json`) e o Claude Code (`.mcp.json` no plugin). O servidor inicia automaticamente ao abrir o agente.

### Ferramentas disponíveis

| Ferramenta | O que faz |
|---|---|
| `status` | fase atual, etapa ativa, contagem do plano |
| `context --stage <n>` | etapa + requisitos + ADRs |
| `report` | métricas e contagens dos documentos |

### Gerenciamento

```bash
kamelon mcp status        # mostra o que está configurado
kamelon mcp check         # diagnostica o projeto atual
kamelon mcp install       # (re)configura nos agentes
```

---

## Comandos

| Comando | O que faz |
|---|---|
| `kamelon init [dir]` | cria `<dir>/Kamelon/` (motor) e `<dir>/docs/` (produto) |
| `kamelon status [dir]` | resume a sessão: versão, estado atual, etapa ativa |
| `kamelon check-docs [dir]` | valida os `docs/` do projeto contra os contratos CQ-1 a CQ-6 |
| `kamelon report [dir] [--json]` | contagens só de leitura dos docs — baseline (etapas, provas, placeholders, RF, tempo entre aprovações); linhas são estimativa |
| `kamelon audit [dir] [--begin\|--end]` | auditoria Git: fotografia vs escopo da etapa (K-19); `--begin` salva, `--end` compara |
| `kamelon context [dir] --for <etapa>` | pacote de contexto fatiado: etapa + RFs + ADRs + estado (K-19) |
| `kamelon step submit <etapa>` | registra a prova e marca etapa como `[~]` (K-19) |
| `kamelon step approve <etapa>` | aprova como `[x]` com confirmação interativa (K-19) |
| `kamelon step reject <etapa>` | reprova com `--reason` e volta para `[ ]` (K-19) |
| `kamelon cycle archive <nome>` | arquiva BRD/TRD/PLAN do ciclo atual em `docs/archive/<data>-<nome>/` |
| `kamelon log rotate [n]` | move o diário antigo do `SESSION.md` para `docs/archive/log-<ano>.md` (mantém as últimas 40) |
| `kamelon render [--target t]` | gera integrações (OpenCode, Claude, VS Code, GitHub, MCP) a partir de `integrations/kamelon.json` |
| `kamelon mcp status` | mostra status do adaptador MCP (versão, instalação global, configs) |
| `kamelon mcp install [--force]` | instala/configura MCP nos agentes (OpenCode + Claude) globalmente |
| `kamelon mcp check [dir]` | diagnostica MCP no projeto (docs/, motor, configs) |
| `kamelon validate [dir]` | health-check do motor contra o contrato atual |
| `kamelon doctor [dir]` | diagnóstico: versão, integridade do manifesto, conflitos |
| `kamelon upgrade [dir]` | atualiza o motor (`--to <versão>`) |
| `kamelon uninstall [dir]` | remove o motor (`--purge` remove `docs/` também) |
| `kamelon help` | mostra a ajuda |

Todos os comandos de manutenção aceitam `--motor <path>` e, rodados na raiz do projeto, **detectam automaticamente** `./Kamelon/`.

---

## Uso

Depois de instalado, abra o OpenCode / Claude Code / Copilot na pasta do projeto e diga:

> **"Inicie o Kamelon"**

O motor detecta se o projeto é novo ou em andamento e conduz o fluxo completo: análise de escopo → planejamento → execução, com aprovação humana em cada etapa.

> **Regra universal:** o produto (código + `docs/`) nasce na pasta onde você abriu a ferramenta — **nunca** dentro da pasta do motor.

Em qualquer momento, `kamelon check-docs` aponta onde a documentação do projeto viola os contratos (placeholder, hedging, etapa sem resultado visível, status inválido) e sai com código 1 quando há falha.

---

## O que é

- **Não é um catálogo de skills.** É um **processo**.
- Transforma a IA em um **Analista de Sistemas** que entrevista você, fecha escopo, planeja e executa — sempre com portões de aprovação humana.
- Funciona para **qualquer app**: o protocolo define a **forma**, a IA define o **conteúdo**.
- **Economia de tokens:** perguntas em lote (3–5 por rodada), respostas diretas, sem tabelas ou explicações não solicitadas.

## Como funciona

1. **Setup** — detecta a topologia e cria `docs/` com autorização.
2. **Análise** — entrevistas adaptativas: negócio (`BRD.md`) e técnica (`TRD.md`).
3. **Planejamento** — quebra do escopo em etapas atômicas com resultado visível (`PLAN.md`).
4. **Execução** — uma etapa por vez, com prova registrada e validação humana obrigatória.

O estado vive em `docs/SESSION.md`; o contexto do projeto, em `docs/CONTEXT.md`.

## Contratos de Qualidade

Seis contratos, definidos como **fonte única** no `AGENTS.md` §5 e referenciados por ID nos protocolos e templates:

| ID | Contrato | Exige |
|---|---|---|
| CQ-1 | Dupla Aprovação | etapa só conclui com prova automatizada **e** confirmação humana |
| CQ-2 | Loop de Reprovação | reprovação registra o motivo, corrige e re-entrega |
| CQ-3 | Bloqueio por Ferramenta Falha | falha de ambiente é bloqueio declarado, nunca contorno silencioso |
| CQ-4 | Anti-Placeholder | dado real do cliente nunca é substituído por placeholder |
| CQ-5 | Anti-Hedging | critério de aceite é observável; proibido "quando suportado" |
| CQ-6 | Resultado Visível | toda etapa entrega algo que o humano vê ou experimenta |

## Ecossistema

- **Núcleo** — `AGENTS.md` (governança + contratos) e `.agents/protocols/` (4 fases do ciclo).
- **Habilidades** — `.agents/skills/`: capacidades pontuais plugáveis (PDF, xlsx, refatoração…), invocadas sob demanda.
- **Integrações** — OpenCode, Claude Code e GitHub Copilot já apontados para o motor.
- **Verificação** — `kamelon validate` (motor) e `kamelon check-docs` (projeto) tornam a governança verificável por máquina.

## Estrutura

```
AGENTS.md                 # Motor central: regras, preâmbulo do agente, máquina de estados
.agents/
├── protocols/            # Processo linear: Setup → Análise → Planejamento → Execução
│   ├── 01-setup/
│   ├── 02-analysis/
│   ├── 03-planning/
│   └── 04-execution/
└── skills/               # Habilidades reais (PDF, xlsx…) — invocadas sob demanda
.opencode/                # Integração OpenCode
.claude-plugin/           # Integração Claude Code
.vscode/settings.json     # Integração GitHub Copilot
bin/kamelon.js            # CLI sem dependências
```

---

## Instalação alternativa

### 1-linha (Linux / macOS)

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.sh)
```

### 1-linha (Windows PowerShell)

```powershell
irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
```

### A partir da release (offline / produção)

Baixe `kamelon-<ver>.zip` ou `.tar.gz` em [releases/latest](https://github.com/Sathanoj/Kamelon/releases/latest), confira o `SHA256SUMS` e instale:

```bash
tar -xzf kamelon-0.8.0.tar.gz
bash kamelon-0.8.0/install.sh meu-projeto --from kamelon-0.8.0
```

### Flags dos instaladores

| Flag | O que faz |
|---|---|
| `<destino>` | pasta onde instalar (default: atual) |
| `--force` | atualiza arquivos do motor que você modificou; nunca apaga os seus |
| `--dry-run` | mostra o plano, não escreve nada |
| `--from <pasta>` | instala de um pacote/diretório local (offline) |
| `--ref <tag>` | instala uma versão exata (`--ref v0.8.0`) em vez da `main` |

### GitHub Copilot (se você já tem `.vscode/`)

Se a instalação automática não criou `.vscode/settings.json`, gere manualmente:

```bash
kamelon render --target vscode --out .
```

Ou edite seu `.vscode/settings.json`:

```json
{
  "chat.useAgentsMdFile": true,
  "chat.agentSkillsLocations": {
    ".agents/protocols": true,
    ".agents/skills": true
  }
}
```
.github/                  # CI (validate, release), templates de issue e PR
dev/                      # Oficina do motor — NÃO embarca no pacote (ver CONTRIBUTING)
```

---

## Projetos feitos com o Kamelon

- [Kamelon Page](https://github.com/Sathanoj/kamelon-page) — a landing page oficial do motor, construída com o próprio motor (React + TypeScript + Vite).
- [PONG Neon Arcade](https://github.com/Sathanoj/pingpong) — Pong neon arcade single-player (TypeScript + Vite + HTML5 Canvas), 20,8 kB de JavaScript.
- [Kamelon Projects](https://github.com/Sathanoj/Kamelon-Projects) — a vitrine dos projetos: cada um com repositório próprio, case study e link para a versão publicada.

> Construiu um projeto com o Kamelon e quer servir de exemplo? Abra um pull request em [Kamelon-Projects](https://github.com/Sathanoj/Kamelon-Projects).

## Instalação alternativa: subpasta

Por padrão o `init` já separa motor e produto. Se você preferir montar a estrutura à mão:

```
meu-projeto/            ← workspace root (abra a ferramenta aqui)
├── Kamelon/            ← motor (AGENTS.md + .agents + integrações)
└── (produto nasce aqui, nunca dentro de Kamelon/)
```

## Contribuindo

- [CONTRIBUTING.md](CONTRIBUTING.md) — como propor mudanças e rodar as verificações.
- [SECURITY.md](SECURITY.md) — como reportar vulnerabilidades.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — conduta esperada na comunidade.
- [CHANGELOG.md](CHANGELOG.md) — histórico de versões (Keep a Changelog + SemVer).

## Licença

**Apache License 2.0** — ver [LICENSE](LICENSE) e [NOTICE](NOTICE).

Uso comercial, modificação e redistribuição são permitidos. Duas obrigações: manter o aviso de licença/copyright nos arquivos derivados e não usar a marca "Kamelon" para endossar o seu produto (§6).