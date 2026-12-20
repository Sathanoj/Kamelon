# K-18 — Fonte única de integrações, perfis e i18n (visão de futuro)

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** futuro
- **Arquivos:** `.opencode/opencode.json`, `.claude-plugin/marketplace.json`, `.vscode/settings.json`, `README.md`, `AGENTS.md`, `.agents/protocols/*`
- **Origem:** análise do projeto (2026-12-07)

## Contexto
Itens estruturais que não são bug, mas definem se o Kamelon escala como produto.

### 1. Fonte única de integrações
Hoje existem 3 artefatos mantidos à mão (OpenCode, Claude Code, Copilot), mais README com trechos JSON duplicados. Toda ferramenta nova (Gemini, Cursor, Windsurf) dobra o custo de manutenção.
**Proposta:** um `integrations/` declarativo (template + regras por ferramenta) e um gerador (`kamelon render`) que produz `.opencode/`, `.claude-plugin/`, `.vscode/`, `CLAUDE.md`, `.github/instructions/`. O README passa a mostrar o comando, não o JSON.

### 2. Perfis de instalação
`kamelon init --profile web|game|cli|embedded` — pré-carrega convenções e skills por domínio (ex.: game → matriz de teclado + canvas; web → contraste/WCAG + acessibilidade). Um motor, vários pontos de partida.

### 3. i18n
Protocolos e templates só existem em pt-BR. Para adoção internacional, separar texto de estrutura: `AGENTS.md` → `AGENTS.en.md` alternativa, com `--lang` no `init` (ou pelo menos um caminho oficial de tradução comunitária).

### 4. Modo "time"
`docs/` versionado no repo do cliente é o único artefato. Não há como duas pessoas/duas IAs trabalharem em etapas diferentes (hoje o protocolo é estritamente linear e serial). Perfil "team": lock por etapa, fila de etapas, revisão por outro agente.

### 5. Auditoria da governança
Ligado a K-09: relatório `kamelon report` (etapas, provas, tempo entre aprovações, placeholders restantes) — insumo natural para o cliente provar processo em auditoria.

## Critério de aceite (observável)
Cada subitem vira uma issue própria quando for priorizado; esta issue serve como guarda-chuva de visão.

## Perguntas abertas
1. Qual dessas frentes você quer priorizar primeiro (1 a 5)? → **1. Fonte única de integrações** (em andamento)
2. `--profile` faz sentido para o seu público (games, web, interno)?
3. Tradução: você mantém EN, ou abre para a comunidade com `CONTRIBUTING`?
4. "Modo time" é horizonte real ou descartamos para não inflar o motor?

## Decisão
2026-12-12: Iniciada E27 (K-18.1) — esquema declarativo em `integrations/kamelon.json` + `kamelon render --target opencode|claude|vscode|github|all`. `lib/install.js` refatorado para usar o gerador. 4 targets implementados. Próximos: E27a (testes), E27b (install.sh/ps1), E27c (ADR-009).

2026-12-20: **K-18.1 entregue** (aguardando aceite) — `E27a` testes de conflito/force/idempotência/.vscode sensível; `E27b` `install.sh` e `install.ps1` delegam a `kamelon render` com fallback estático sem Node; `E27c` ADR-009 em `dev/CONTEXT.md`. Aproveitou-se a E27 para corrigir o npm `files[]`: `integrations/` não embarcava, e `render` falharia no pacote publicado (agora coberto pelo `release-check`). Gate: `test` 56/0 · `validate` 45/0 · `release-check` 125/0.

2026-12-20: **aceite humano registrado** — E27 marcada `[x]`; K-18 arquivada em `_arquivo/`. Subitem 1 (fonte única de integrações) concluído. Subitem 5 (`kamelon report`) virou a **K-20** (etapa E29 do ciclo K-19). Subitens 2–4 (perfis de instalação, i18n, modo time) permanecem como visão de futuro: abrem issue própria quando priorizados.
