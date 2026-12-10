# 🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

O Kamelon guia agentes de IA (OpenCode, Claude Code, Copilot) na construção de **qualquer software** — do escopo ao código — com disciplina de processo e economia de tokens.

> **Versão:** `v0.0.4` ([npm](https://www.npmjs.com/package/kamelon)) · **Licença:** [Apache-2.0](LICENSE)

---

## Instalação

### npm (recomendado)

```bash
npx kamelon init
```

Funciona em qualquer sistema (Windows, macOS, Linux), sem dependências. Instala o motor na pasta atual.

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
tar -xzf kamelon-0.0.4.tar.gz
bash kamelon-0.0.4/install.sh meu-projeto --from kamelon-0.0.4
```

### Flags dos instaladores

| Flag | O que faz |
|---|---|
| `<destino>` | pasta onde instalar (default: atual) |
| `--force` | atualiza arquivos do motor que você modificou; nunca apaga os seus |
| `--dry-run` | mostra o plano, não escreve nada |
| `--from <pasta>` | instala de um pacote/diretório local (offline) |
| `--ref <tag>` | instala uma versão exata (`--ref v0.0.2`) em vez da `main` |

`--from` e `--ref` são exclusivos. Flag desconhecida falha antes de escrever qualquer coisa.

### GitHub Copilot (se você já tem `.vscode/`)

A instalação automática só cria `.vscode/settings.json` quando a pasta **não** existe. Se o seu projeto já tem `.vscode/`, adicione manualmente:

```json
{
  "chat.useAgentsMdFile": true,
  "chat.agentSkillsLocations": {
    ".agents/protocols": true,
    ".agents/skills": true
  }
}
```

---

## Uso

Depois de instalado, abra o OpenCode / Claude Code / Copilot na pasta do projeto e diga:

> **"Inicie o Kamelon"**

O motor detecta se o projeto é novo ou em andamento e conduz o fluxo completo: análise de escopo → planejamento → execução, com aprovação humana em cada etapa.

> **Regra universal:** o produto (código + `docs/`) nasce na pasta onde você abriu a ferramenta — **nunca** dentro da pasta do motor.

---

## O que é

- **Não é um catálogo de skills.** É um **processo**.
- Transforma a IA em um **Analista de Sistemas** que entrevista você, fecha escopo, planeja e executa — sempre com portões de aprovação humana.
- Funciona para **qualquer app**: o protocolo define a **forma**, a IA define o **conteúdo**.
- **Economia de tokens:** perguntas em lote (3–5 por rodada), respostas diretas, sem tabelas ou explicações não solicitadas.

## Como funciona

1. **Setup** — detecta a topologia e cria `docs/` com autorização.
2. **Análise** — entrevistas adaptativas: negócio (`BRD`) e técnica (`TRD`).
3. **Planejamento** — quebra do escopo em etapas atômicas com resultado visível (`PLAN.md`).
4. **Execução** — uma etapa por vez, com prova registrada e validação humana obrigatória.

## Ecossistema

- **Núcleo** — `AGENTS.md` (governança + contratos) e `protocols/` (4 fases do ciclo).
- **Habilidades** — `skills/`: capacidades pontuais plugáveis (PDF, xlsx, refatoração…), invocadas sob demanda.
- **Integrações** — OpenCode, Claude Code e GitHub Copilot já apontados para o motor.
- **Contratos de Qualidade** — dupla aprovação, anti-placeholder, anti-hedging, resultado visível em toda etapa.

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
```

---

## Projetos feitos com o Kamelon

- [Kamelon Page](https://github.com/Sathanoj/kamelon-page) — a landing page oficial do motor, construída com o próprio motor (React + TypeScript + Vite).
- [PONG Neon Arcade](https://github.com/Sathanoj/pingpong) — Pong neon arcade single-player (TypeScript + Vite + HTML5 Canvas), 20,8 kB de JavaScript.
- [Kamelon Projects](https://github.com/Sathanoj/Kamelon-Projects) — a vitrine dos projetos: cada um com repositório próprio, case study e link para a versão publicada.

> Construiu um projeto com o Kamelon e quer servir de exemplo? Abra um pull request em [Kamelon-Projects](https://github.com/Sathanoj/Kamelon-Projects).

## Instalação alternativa: subpasta

O motor pode ficar separado do seu código:

```
meu-projeto/            ← workspace root (abra a ferramenta aqui)
├── Kamelon/            ← motor (AGENTS.md + .agents + integrações)
└── (produto nasce aqui, nunca dentro de Kamelon/)
```

## Licença

**Apache License 2.0** — ver [LICENSE](LICENSE) e [NOTICE](NOTICE).

Uso comercial, modificação e redistribuição são permitidos. Duas obrigações: manter o aviso de licença/copyright nos arquivos derivados e não usar a marca "Kamelon" para endossar o seu produto (§6).
