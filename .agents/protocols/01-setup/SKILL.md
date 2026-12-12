---
name: 01-setup
description: Diagnostica o diretório (projeto novo vs. em andamento), detecta a topologia de instalação (embutido ou subpasta) e solicita autorização para inicializar a camada de documentação (docs/).
---

# Protocolo 01: Setup e Diagnóstico do Ambiente

## Objetivo
Identificar o cenário do repositório e a topologia de instalação **sem alterar nada**, declarar explicitamente onde o produto será criado e obter autorização do usuário para materializar a pasta `docs/`.

## Passos de Execução

### 1. Detecção de Topologia (obrigatória)
O produto **nunca** é criado dentro da pasta do motor. Determine:

```
WORKSPACE_ROOT = diretório onde a sessão/ferramenta foi iniciada
MOTOR_DIR      = diretório que contém AGENTS.md e .agents/ (pode ser WORKSPACE_ROOT ou subpasta)
```

- Se `MOTOR_DIR == WORKSPACE_ROOT` → **Modo A (embutido):** o produto nasce no próprio `WORKSPACE_ROOT`.
- Se `MOTOR_DIR` está em um subnível do `WORKSPACE_ROOT` (ex.: `<projeto>/Kamelon/`) → **Modo B (subpasta):** o produto nasce no `WORKSPACE_ROOT`; o motor permanece intocado.
- Qualquer outro caso (motor em outro repo, caminho ambíguo) → **pergunte ao usuário** onde criar o produto, com as opções detectadas.

`PRODUTO_DIR` = `WORKSPACE_ROOT` nos modos A e B.

> **Nota:** Em Modo B, use `MOTOR_DIR` em todas as referências a protocolos/skills (ex.: `MOTOR_DIR/.agents/protocols/02-analysis/SKILL.md`). O Protocolo 01-setup define `MOTOR_DIR` automaticamente.

### 2. Inspeção Silenciosa
Liste os arquivos e diretórios na raiz do **PRODUTO_DIR** (ignorando `.git`, `.agents`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e `README.md`).

### 3. Classificação de Cenário
- **Cenário A (Projeto Novo):** Diretório vazio de código-fonte e sem manifests de projeto (`package.json`, `*.csproj`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`, etc.).
- **Cenário B (Projeto em Andamento):** Já existem arquivos de código-fonte, dependências ou estrutura prévia.

### 4. Portão de Autorização (Bloqueio)
- **NÃO crie pastas nem arquivos ainda.**
- Apresente o diagnóstico curto ao usuário, **declarando o destino do produto**, e peça autorização explícita:
  - Se **Modo A + Cenário A:**
    > "🦎 **Kamelon inicializado.** Motor embutido neste diretório. Detectei um **Projeto Novo**. O produto será criado **nesta raiz**. Autoriza eu criar a pasta `docs/` (`CONTEXT.md` e `SESSION.md`) e iniciar a entrevista de escopo?"
  - Se **Modo A + Cenário B:**
    > "🦎 **Kamelon inicializado.** Motor embutido neste diretório. Detectei um **Projeto em Andamento**. O produto será criado **nesta raiz**. Autoriza eu criar a pasta `docs/` (`CONTEXT.md` e `SESSION.md`) e mapear a codebase existente sem alterar seu código?"
  - Se **Modo B** (ex.: motor em `<projeto>/Kamelon/`):
    > "🦎 **Kamelon inicializado.** Motor detectado na subpasta `<caminho do motor>`. O produto será criado **em `<PRODUTO_DIR>`** (raiz da sessão), fora da pasta do motor. Autoriza eu criar a pasta `docs/` (`CONTEXT.md` e `SESSION.md`) em `<PRODUTO_DIR>` e iniciar o fluxo?"

### 5. Materialização (Somente após o "Sim" do usuário)
Crie tudo em `PRODUTO_DIR`:
- **Guarda de estado (obrigatória):** se `<PRODUTO_DIR>/docs/SESSION.md` já existe, **não copie nem sobrescreva nada**. Leia `SESSION.md` e `CONTEXT.md`, diga em que fase o projeto está e pergunte se o usuário quer continuar de onde parou ou iniciar um ciclo novo (que exige `kamelon cycle archive <nome>` antes). Só materialize em `docs/` vazio.
- Copie o template `assets/CONTEXT.md` para `<PRODUTO_DIR>/docs/CONTEXT.md` (stack, arquitetura, comandos e decisões — ADRs).
- Copie o template `assets/SESSION.md` para `<PRODUTO_DIR>/docs/SESSION.md` preenchendo:
  - `Estado Atual: ANALYSIS`
  - `Cenário: [Novo ou Em Andamento]`
  - `Próximo Passo: Executar Protocolo 02-analysis`
  - `Etapa Ativa`, `Última Ação` e `Prova da Etapa` ficam `—` até existirem; `Validação Humana: pendente`; `Motivo de Reprovação: —`. O arquivo não pode carregar comentário `<!-- ... -->` — `kamelon check-docs` reprova placeholder não preenchido (CQ-4).
- Passe imediatamente para a execução de `MOTOR_DIR/.agents/protocols/02-analysis/SKILL.md`.

## Comportamento Esperado
- Seja direto: máximo 2-3 linhas de diagnóstico antes do pedido de autorização.
- **Declare sempre o destino do produto** — o usuário nunca deve ter que inferir onde o código vai nascer.
- Não mostre tabelas nem listas extensas do que será criado.
- Aguarde o "sim" explícito antes de materializar qualquer arquivo.