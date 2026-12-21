# K-22 — `kamelon audit`: comparar o que mudou com o escopo da etapa

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** alto
- **Arquivos:** `bin/kamelon.js`, `lib/core/audit/` (novo), `.agents/protocols/04-execution/SKILL.md`, `test/kamelon.test.js`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E31`

## Sintoma
Nada no motor verifica o que o agente realmente alterou. O protocolo 04 pede que a IA registre a prova e diga quais arquivos tocou; se ela tocar em área fora do escopo, o erro só aparece na revisão humana — ou nunca.

## Evidência
```bash
$ rg -n "\bgit\b" bin/kamelon.js lib/*.js
lib/validate.js:154:  check(p04.includes("git rev-parse --is-inside-work-tree"), ...)
lib/validate.js:155:  check(p04.includes("git switch -c kamelon/ciclo-"), ...)
# o motor verifica que o PROTOCOLO menciona git; nenhum comando usa git
```

E o próprio `DOCUMENT_LAYER_SPEC.md` §14.7 admite: o MCP não intercepta escrita de arquivo. Sem auditoria, "fora do escopo" é opinião.

## Causa (hipótese)
O escopo era verificável só por leitura humana do diff. A lista de arquivos permitidos nunca existiu no `PLAN.md` (ver D4), então não havia com o que comparar.

## Impacto
- CQ-1 (dupla aprovação) aceita prova declarada pelo agente, sem confronto com o repositório.
- Regressões fora da etapa passam invisíveis entre commits.

## Opções de correção
- **A.** `kamelon audit` com fotografia Git no início da etapa e comparação no fim. *(recomendada)*
- **B.** Só `git diff --name-only` no fim (perde pré-existentes, untracked e renomeações).
- **C.** Hook de pré-commit no repositório do usuário (invasivo, e o motor não instala hooks).

## Critério de aceite (observável)
`kamelon audit` lista arquivos alterados separando **pré-existentes** de **produzidos na etapa**, cobre staged/unstaged/não rastreados/deletados/renomeações, e compara com `Arquivos permitidos`. Sem escopo declarado, retorna `PARTIAL` com `scope_validation: "NOT_AVAILABLE"` — nunca "aprovado".

## Perguntas abertas
1. Onde vive a fotografia inicial? Campo novo em `SESSION.md`, arquivo temporário, ou commit-marker no git?
2. Sem git (o motor declara git opcional): `audit` degrada para `PARTIAL`/`NOT_AVAILABLE` ou para um manifesto de mtime+hash?
3. Alteração pré-existente é detectada comparando com a fotografia — e se o humano commitar durante a etapa?
4. `audit` retorna código de saída diferente de zero quando há arquivo fora do escopo, ou só avisa?

## Decisão
**D7** — auditoria antes do MCP; `PARTIAL` é resposta legítima. Etapa `E31`; depende da `E30` (precisa do parser para ler a etapa ativa).
