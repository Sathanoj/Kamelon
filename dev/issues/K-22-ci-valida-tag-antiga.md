# K-22 — CI valida tag antiga com o validador novo (validate vermelho desde v0.5.0)

- **Status:** corrigida (aguardando CI verde)
- **Severidade:** alto (CI vermelho; portão de release quebrado)
- **Arquivos:** `.github/workflows/validate.yml`, `dev/skills/release-verify/SKILL.md`
- **Milestone:** v0.5.2

## Sintoma

O workflow `validate` falha em `main` desde o merge da v0.5.0 (run `48530789660`, `b5da0f2`) e continuou vermelho na v0.5.1 (run `48538884531`, `c4cbfd4`). O workflow `release` passa.

## Evidência

Jobs que falham (2 SOs + sem-git), sempre no mesmo passo:

```
installer (ubuntu-latest) | failure
   FAILED STEP: install.sh --ref <tag> (versão exata)
installer (macos-latest) | failure
install-sem-git | failure
   FAILED STEP: install.sh --ref <tag> sem git
```

Reprodução local exata:

```bash
$ dest=$(mktemp -d) && bash install.sh "$dest" --ref v0.0.3
$ node bin/kamelon.js validate --motor "$dest"
Health-check Kamelon: 44 verificações, 12 falha(s).
[FAIL] CQ-1..CQ-6 presente no AGENTS.md
[FAIL] Protocolo 04: detecção de repositório git
[FAIL] Protocolo 04: seção de checkpoint por etapa
[FAIL] Protocolo 02: regra curta de checkpoint (K-11)
```

## Causa

O passo instala **v0.0.3** e roda o `validate` **atual**. O contrato cresceu (CQ-1..CQ-6 na v0.5.0, checkpoint na v0.5.1), então a árvore antiga nunca mais vai satisfazer o validador novo. O teste confunde duas intenções:

1. **Instalador `--ref` funciona** → deve afirmar download + estrutura, não contrato.
2. **Árvore atual é válida** → já coberto por `install` (`init` + `validate`) e por `install.sh --from .` + `validate`.

Prova de que o padrão correto já existia: o passo do Windows (`install.ps1 --ref v0.0.3`) **não** roda `validate` — só confere arquivos. Por isso `install-windows` passou.

Colateral: `--ref` poderia cair silenciosamente para a `main` e o teste antigo não detectaria (aconteceu o inverso: o único assert era o que quebrava).

## Decisão

1. Remover o `validate` dos passos de `--ref <tag antiga>`; afirmar o que o passo testa: instalação concluída, `AGENTS.md` e protocolos presentes, e o próprio instalador reportando `ref: v0.0.3`.
2. Adicionar teste negativo em ambos os caminhos: `--ref v9.9.9-inexistente` **precisa falhar** — prova que a tag é honrada e não há fallback para `main`.
3. Manter a validação estrita da árvore atual onde ela pertence: job `install` (init + validate) e passo `install.sh --from .` + validate.
4. Registrar no `release-verify` uma fase de "CI simulado" — foi a lacuna que deixou passar este erro: os 15 checks locais não executavam os passos do workflow.

## Critério de aceite

- Os 4 passos citados passam localmente com os comandos exatos do workflow.
- `--ref v9.9.9-inexistente` falha (exit ≠ 0) nos dois caminhos (com git e sem git).
- `--from .` + `validate` continua 45/0.
- `validate`/`npm test` locais verdes; workflow sem `validate` sobre tag antiga.
