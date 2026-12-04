# 🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

O Kamelon é um **Meta-Scaffold**: um protocolo de engenharia que se camufla em qualquer repositório e guia agentes de IA (OpenCode, Claude Code, Copilot) na construção de um software — do escopo ao código — com disciplina de processo e economia de tokens.

> **Status:** pré-pré-alpha (`v0.0.1-alpha`) — núcleo conceitualmente completo, ainda não validado em uso real de produção.
> **Licença:** ainda **não definida** — publicado sem licença (todos os direitos reservados até decisão).

## Conceito

- **Não é um catálogo de skills.** É um **processo**.
- O Kamelon transforma a IA em um **Analista de Sistemas** que entrevista você, fecha escopo, planeja e executa — sempre com portões de aprovação humana.
- Funciona para **qualquer app**, desde que direcionado da forma correta: o protocolo define a **forma** (o quê e quando perguntar), a IA define o **conteúdo** (as perguntas exatas, adaptadas às suas respostas).
- **Economia de tokens:** perguntas em lote (3–5 por rodada), respostas diretas, sem tabelas ou explicações não solicitadas.

## Estrutura

```text
AGENTS.md                 # Motor central: regras, preamble do agente, máquina de estados
.agents/
├── protocols/            # Processo linear: Setup → Análise → Planejamento → Execução
│   ├── 01-setup/
│   │   └── SKILL.md      # Diagnóstico do repositório + autorização
│   ├── 02-analysis/
│   │   └── SKILL.md      # Entrevistas adaptativas (BRD + TRD)
│   ├── 03-planning/
│   │   └── SKILL.md      # Plano de execução em micro-etapas (PLAN.md)
│   └── 04-execution/
│       └── SKILL.md      # Execução controlada, uma etapa por vez
└── skills/               # Habilidades reais (PDF, xlsx, etc.) — invocadas sob demanda
```

## Ecossistema

O Kamelon é um ecossistema completo para transformar qualquer repositório em um ambiente de desenvolvimento guiado por IA:

- **Núcleo** — `AGENTS.md` (governança + contratos) e `protocols/` (4 fases do ciclo).
- **Habilidades** — `skills/`: capacidades pontuais plugáveis (PDF, xlsx, refatoração...), invocadas sob demanda.
- **Integrações** — OpenCode, Claude Code e GitHub Copilot já apontados para o motor.
- **Contratos de Qualidade** — dupla aprovação (prova + validação humana), anti-placeholder, anti-hedging, resultado visível em toda etapa.
- **Instalação** — embutido, subpasta, via curl ou CLI npm (em preparação).

## Ciclo

1. **Setup** — diagnóstico do repositório + **detecção de topologia** (onde o produto vai nascer) + autorização para criar `docs/`.
2. **Análise** — a IA entrevista você (negócio → BRD, depois técnica → TRD) com perguntas dinâmicas, **contrato de escopo** e **âncora de simplicidade**.
3. **Planejamento** — quebra do escopo em etapas atômicas, **todas com resultado visível** e critério observável (`docs/PLAN.md`).
4. **Execução** — uma etapa por vez, com **prova registrada** e **validação humana obrigatória** antes de avançar.

## Instalação (3 formas)

**Modo A — Embutido (cópia manual):** baixe/cole `AGENTS.md` + `.agents/` + integrações na raiz do seu projeto e inicie uma sessão:

> "Inicie o Kamelon"

**Modo B — Subpasta:** crie a pasta do projeto, cole a pasta do motor dentro dela e abra a ferramenta na raiz do projeto:

```text
meu-projeto/            ← workspace root (abra o OpenCode/Claude/Copilot aqui)
├── Kamelon/            ← motor (AGENTS.md + .agents + integrações)
└── (produto nasce aqui — docs/, código — nunca dentro de Kamelon/)
```

**Modo C — CLI (npm):** pacote `kamelon` no npm em preparação. Enquanto isso, use a [instalação via curl](#instalação-rápida-via-curl-linuxmacos) abaixo (funciona em qualquer sistema com bash).

> **Regra universal:** o produto (código + `docs/`) nasce no **workspace root** — o diretório onde a sessão foi iniciada — e **nunca** dentro da pasta do motor.

## Instalação rápida via curl (Linux/macOS)

Sem precisar baixar o repositório, instale o motor com um comando:

```bash
curl -fsSL https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.sh -o kamelon-install.sh
bash kamelon-install.sh              # instala na pasta atual
bash kamelon-install.sh meu-app      # instala em meu-app
bash kamelon-install.sh . --force    # sobrescreve conflitos (cuidado)
```

Ou direto, sem arquivo intermediário:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.sh)
```

O script é **não-destrutivo**: não sobrescreve nada que já existir (use `--force` se quiser). Depois de instalado, abra o OpenCode / Claude Code / Copilot na pasta e diga:

> "Inicie o Kamelon"

## Instalação no Windows (PowerShell)

Sem npm e sem bash — abra o **PowerShell** (Win+X → "Windows PowerShell") na pasta do projeto e cole:

```powershell
irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
```

O script é **não-destrutivo** (use `--force` para sobrescrever conflitos). Também funciona salvando o arquivo e rodando `powershell -ExecutionPolicy Bypass -File install.ps1`.

## Plano B: baixar o motor manualmente (qualquer sistema)

1. Baixe <https://github.com/Sathanoj/Kamelon/archive/refs/heads/main.zip>.
2. Extraia e copie para a **raiz do seu projeto**: `AGENTS.md`, `.agents/`, `.claude-plugin/`, `.opencode/` e `.vscode/`.
3. Abra o OpenCode / Claude Code / Copilot na pasta e diga: **"Inicie o Kamelon"**.

## Integrações com ferramentas de IA

O Kamelon já vem apontado para as três principais ferramentas:

- **OpenCode** — `.opencode/opencode.json` adiciona `.agents/protocols/` como fonte de skills.
- **Claude Code** — `.claude-plugin/marketplace.json` registra os 4 protocolos como skills locais.
- **GitHub Copilot (VS Code)** — `.vscode/settings.json` habilita o `AGENTS.md` e a pasta de protocolos.

> **Nota:** como os protocolos vivem em `.agents/protocols/` (e não em `.agents/skills/`, o padrão), as integrações apontam cada ferramenta para a pasta correta. O OpenCode e o Copilot também continuam descobrindo `.agents/skills/` para habilidades de terceiros.
