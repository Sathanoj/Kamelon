# K-11 — Sem checkpoint de git por etapa (rollback inexistente)

- **Status:** aberta
- **Severidade:** médio
- **Arquivos:** `.agents/protocols/04-execution/SKILL.md`, `AGENTS.md` §1 ("Preservação de Legado")
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
O protocolo exige "nunca refatorar código fora do escopo" e "loop de reprovação: corrija e re-entregue", mas não define **nenhum** mecanismo de reversão. Em projeto em andamento (Cenário B), uma etapa reprovada pode ter mexido em arquivos que não voltam ao estado anterior.

## Evidência
`rg -n "git|commit|branch|revert" .agents/protocols AGENTS.md` → nenhum comando de versionamento.
O protocolo 04, passo 6, manda "corrija" sem instrução de isolar o que foi feito.

## Causa
O motor trata o plano como fonte de verdade e o código como derivado; versionamento ficou como responsabilidade implícita do usuário.

## Impacto
- Reprovou? Não há como comparar "antes/depois" nem desfazer uma etapa que quebrou o legado.
- A promessa "preservação de legado" fica sem dente.
- Difícil auditar: o `PLAN.md` diz o que foi feito, mas o `git log` não corresponde.

## Opções
- **A.** Instrução no protocolo 04 (antes do passo 2): `git status` limpo obrigatório; criar `checkpoint/etapa-N` (branch ou commit `wip: etapa N`) antes de codar; em reprovação, `git diff` + `git checkout` para voltar ao checkpoint.
- **B.** A + **commit** automático ao marcar `[x]` (`feat: etapa N — <título>`) com mensagem sugerida no plano.
- **C.** A + comando `kamelon revert` (via manifest, sem git) — frágil; descartar.
- **D.** Delegar a ferramentas externas (worktrees do OpenCode) — dependente de plataforma.

Recomendação: **A** como regra obrigatória no protocolo, com **B** opcional (`--commit`).

## Critério de aceite (observável)
1. O protocolo 04 contém a checagem de repositório limpo antes de implementar, com comando exato.
2. Uma reprovação simulada deixa o repositório no commit/branch do checkpoint (prova: `git log --oneline -1`).
3. Projeto sem git (não-repositório): a IA avisa e pede autorização para `git init` ou segue com aviso explícito de que não há rollback.

## Perguntas abertas
1. Obrigar git, ou permitir rodar sem (com aviso)?
2. Checkpoint por **commit** na branch atual ou por **branch** por etapa (`kamelon/etapa-3`)?
3. Commit automático ao validar (`[x]`) ou sempre manual?
4. Isso deve entrar também no protocolo 02 (Cenário B) quando a IA toca docs?

## Decisão
<!-- preencher -->
