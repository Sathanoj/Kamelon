# 🦎 Kamelon — Motor de Governança para Desenvolvimento com IA

O Kamelon é um **Meta-Scaffold**: um protocolo de engenharia que se camufla em qualquer repositório e guia agentes de IA (OpenCode, Claude Code, Copilot) na construção de um software — do escopo ao código — com disciplina de processo e economia de tokens.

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

## Ciclo

1. **Setup** — diagnóstico do repositório (novo vs. em andamento) + autorização para criar `docs/`.
2. **Análise** — a IA entrevista você (negócio → BRD, depois técnica → TRD) com perguntas dinâmicas de múltipla escolha.
3. **Planejamento** — quebra do escopo em etapas atômicas com critérios de aceite (`docs/PLAN.md`).
4. **Execução** — uma etapa por vez, validada pelo humano antes de avançar.

## Uso

Copie `AGENTS.md` e `.agents/` para a raiz do seu projeto e inicie uma sessão:

> "Inicie o Kamelon"

> **Roadmap:** instalação via linha de comando (`kamelon init`) em qualquer projeto.
