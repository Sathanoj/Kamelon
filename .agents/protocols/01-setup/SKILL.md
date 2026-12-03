---
name: 01-setup
description: Diagnostica o diretório (projeto novo vs. em andamento) e solicita autorização para inicializar a camada de documentação (docs/).
---

# Protocolo 01: Setup e Diagnóstico do Ambiente

## Objetivo
Identificar o cenário do repositório sem alterar nada e obter autorização do usuário para materializar a pasta `docs/`.

## Passos de Execução
1. **Inspeção Silenciosa:** Liste os arquivos e diretórios na raiz (ignorando `.git`, `.agents`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` e `README.md`).
2. **Classificação de Cenário:**
   - **Cenário A (Projeto Novo):** Diretório vazio de código-fonte e sem manifests de projeto (`package.json`, `*.csproj`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`, etc.).
   - **Cenário B (Projeto em Andamento):** Já existem arquivos de código-fonte, dependências ou estrutura prévia.
3. **Portão de Autorização (Bloqueio):**
   - **NÃO crie pastas nem arquivos ainda.**
   - Apresente o diagnóstico curto ao usuário e peça autorização explícita:
     - Se **Cenário A:**
       > "🦎 **Kamelon inicializado.** Detectei um **Projeto Novo** (diretório limpo). Autoriza eu criar a pasta `docs/` (`CONTEXT.md` e `SESSION.md`) e iniciar a entrevista de escopo do produto?"
     - Se **Cenário B:**
       > "🦎 **Kamelon inicializado.** Detectei um **Projeto em Andamento**. Autoriza eu criar a pasta `docs/` (`CONTEXT.md` e `SESSION.md`) e mapear a codebase existente sem alterar seu código?"
4. **Materialização (Somente após o "Sim" do usuário):**
   - Copie o template `assets/CONTEXT.md` para `docs/CONTEXT.md` (stack, arquitetura, comandos e decisões — ADRs).
   - Copie o template `assets/SESSION.md` para `docs/SESSION.md` preenchendo:
     - `Estado Atual: ANALYSIS`
     - `Cenário: [Novo ou Em Andamento]`
     - `Próximo Passo: Executar Protocolo 02-analysis`
   - Passe imediatamente para a execução de `.agents/protocols/02-analysis/SKILL.md`.