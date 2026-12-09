# 🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

O Kamelon guia agentes de IA (OpenCode, Claude Code, Copilot) na construção de **qualquer software** — do escopo ao código — com disciplina de processo e economia de tokens.

> **Status:** pré-pré-alpha (`v0.0.2`) · **Licença:** [Apache-2.0](LICENSE)

---

## Instalação

Instale o motor na raiz do seu projeto — funciona em projeto **novo ou em andamento**. O Kamelon **se camufla** (adiciona suas próprias pastas) **sem invadir**: não altera configs existentes e seu código não é tocado (`--force` nunca sobrescreve um `.vscode/` que já exista).

### Linux / macOS — 1 linha

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.sh)
```

### Windows — 1 linha (PowerShell)

```powershell
irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
```

### Qualquer sistema — pacote da versão (recomendado para produção)

1. Baixe em <https://github.com/Sathanoj/Kamelon/releases/latest>: `kamelon-<ver>.zip` (Windows) ou `kamelon-<ver>.tar.gz` (Linux/macOS)
2. Confira a integridade com o `SHA256SUMS` baixado junto:
   ```bash
   sha256sum -c SHA256SUMS
   ```
   ```powershell
   Get-FileHash .\kamelon-0.0.2.zip -Algorithm SHA256   # compare com SHA256SUMS
   ```
3. Extraia e instale a partir da pasta (funciona offline):
   ```bash
   bash kamelon-0.0.2/install.sh meu-projeto --from kamelon-0.0.2
   ```
   ```powershell
   .\kamelon-0.0.2\install.ps1 meu-projeto --from .\kamelon-0.0.2
   ```

Sem `meu-projeto`, instala na pasta atual. O `main.zip` do GitHub continua existindo, mas **muda a cada commit** — para produção, use a release versionada.

### Fixar a versão sem baixar nada à mão

O 1-liner acima instala a `main` (mutável). Para instalar uma versão exata, use `--ref`:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.sh) meu-projeto --ref v0.0.2
```

```powershell
$s = irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1; & ([scriptblock]::Create($s)) meu-projeto --ref v0.0.2
```

Sem git instalado, o instalador baixa `refs/tags/<ref>.tar.gz`; com git, faz `clone --branch <ref>`.

### Flags dos instaladores

| Flag | Efeito |
|---|---|
| `<destino>` | pasta onde instalar (default: pasta atual) |
| `--force` | atualiza arquivos **do motor** que você modificou; nunca apaga os seus nem toca em `.vscode/` existente |
| `--dry-run` | mostra o plano, não escreve nada |
| `--from <pasta>` | instala de um pacote/diretório local (offline) |
| `--ref <tag>` | instala uma versão exata (default: `main`) |

`--from` e `--ref` são exclusivos (um é local, o outro remoto). Flag desconhecida falha com `exit 1` antes de escrever qualquer coisa.

### npm (futuro)

```bash
npx kamelon init
```

Em preparação — quando o pacote for publicado, o comando acima funciona em qualquer sistema (Windows incluso), sem scripts.

### GitHub Copilot — integração manual (se você já tem `.vscode/`)

A instalação cria `.vscode/settings.json` **apenas** quando o projeto **não** tem a pasta `.vscode/` (regra: camuflar, não invadir). Se o seu projeto já tem `.vscode/` (config do VS Code), adicione estas chaves ao seu `settings.json` manualmente:

```json
{
  "chat.useAgentsMdFile": true,
  "chat.agentSkillsLocations": {
    ".agents/protocols": true,
    ".agents/skills": true
  }
}
```

## Uso

Depois de instalado, abra o OpenCode / Claude Code / Copilot na pasta do projeto e diga:

> **"Inicie o Kamelon"**

O Kamelon detecta se o projeto é novo ou em andamento e conduz o fluxo completo: análise de escopo → planejamento → execução, com aprovação humana em cada etapa.

> **Regra universal:** o produto (código + `docs/`) nasce na pasta onde você abriu a ferramenta — **nunca** dentro da pasta do motor.

---

## O que é

- **Não é um catálogo de skills.** É um **processo**.
- Transforma a IA em um **Analista de Sistemas** que entrevista você, fecha escopo, planeja e executa — sempre com portões de aprovação humana.
- Funciona para **qualquer app**: o protocolo define a **forma** (o quê e quando perguntar), a IA define o **conteúdo** (as perguntas exatas, adaptadas às suas respostas).
- **Economia de tokens:** perguntas em lote (3–5 por rodada), respostas diretas, sem tabelas ou explicações não solicitadas.

## Como funciona (o ciclo)

1. **Setup** — detecta a topologia (onde o produto vai nascer) e cria `docs/` com autorização.
2. **Análise** — entrevistas adaptativas: negócio (`BRD`) e técnica (`TRD`), com contrato de escopo e âncora de simplicidade.
3. **Planejamento** — quebra do escopo em etapas atômicas, todas com **resultado visível** (`PLAN.md`).
4. **Execução** — uma etapa por vez, com **prova registrada** e **validação humana obrigatória** antes de avançar.

## Ecossistema

- **Núcleo** — `AGENTS.md` (governança + contratos) e `protocols/` (4 fases do ciclo).
- **Habilidades** — `skills/`: capacidades pontuais plugáveis (PDF, xlsx, refatoração...), invocadas sob demanda.
- **Integrações** — OpenCode, Claude Code e GitHub Copilot já apontados para o motor.
- **Contratos de Qualidade** — dupla aprovação (prova + validação humana), anti-placeholder, anti-hedging, resultado visível em toda etapa.

## Estrutura

```text
AGENTS.md                 # Motor central: regras, preamble do agente, máquina de estados
.agents/
├── protocols/            # Processo linear: Setup → Análise → Planejamento → Execução
│   ├── 01-setup/         # Diagnóstico do repositório + autorização
│   ├── 02-analysis/      # Entrevistas adaptativas (BRD + TRD)
│   ├── 03-planning/      # Plano de execução em micro-etapas (PLAN.md)
│   └── 04-execution/     # Execução controlada, uma etapa por vez
└── skills/               # Habilidades reais (PDF, xlsx, etc.) — invocadas sob demanda
```

## Integrações com ferramentas de IA

- **OpenCode** — `.opencode/opencode.json` adiciona `.agents/protocols/` como fonte de skills.
- **Claude Code** — `.claude-plugin/marketplace.json` registra os 4 protocolos como skills locais.
- **GitHub Copilot (VS Code)** — `.vscode/settings.json` habilita o `AGENTS.md` e a pasta de protocolos.

> Como os protocolos vivem em `.agents/protocols/` (e não em `.agents/skills/`, o padrão), as integrações apontam cada ferramenta para a pasta correta. `.agents/skills/` continua sendo descoberto para habilidades de terceiros.

## Projetos feitos com o Kamelon

Coleção selecionada de projetos construídos com o Motor Kamelon — cada exemplo inclui o processo completo (`docs/` + motor embutido):

- [pingpong](https://github.com/Sathanoj/kamelon-projects/tree/main/pingpong) — Pong neon arcade (TypeScript + Vite + HTML5 Canvas), construído do zero com o Kamelon.
- [kamelon-projects](https://github.com/Sathanoj/kamelon-projects) — coleção de exemplos construídos com o motor.

> Construiu um projeto com o Kamelon e quer servir de exemplo? Abra um pull request adicionando-o à coleção.

## Instalação alternativa: subpasta

Você também pode manter o motor separado do produto:

```text
meu-projeto/            ← workspace root (abra a ferramenta aqui)
├── Kamelon/            ← motor (AGENTS.md + .agents + integrações)
└── (produto nasce aqui, nunca dentro de Kamelon/)
```

## Licença

**Apache License 2.0** — ver [LICENSE](LICENSE) e [NOTICE](NOTICE).

Uso comercial, modificação e redistribuição são permitidos, inclusive dentro de produto proprietário. Na prática: os arquivos que o Kamelon copia para o seu projeto continuam sob Apache-2.0, mas **não obrigam você a abrir o seu código**. Duas obrigações: manter o aviso de licença/copyright nos arquivos derivados e não usar a marca "Kamelon" para endossar o seu produto (§6).
