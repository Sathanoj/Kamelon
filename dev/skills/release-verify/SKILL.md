---
name: release-verify
description: Auditoria pré-release — verifica integridade, português, consistência e contratos antes de cortar uma versão.
---

# Skill: release-verify

## Quando usar

Antes de bump, tag e publicação de uma release (PATCH, MINOR ou MAJOR). Esta skill substitui o check manual e evita "deu erro aqui" depois do publish.

## Ordem de verificação

### Fase 1 — Integridade básica

1. `node bin/kamelon.js validate .` — 45 checks, 0 falhas.
2. `npm test` — 35 pass, 0 fail.
3. `npm pack --dry-run --json` — sem `dev/` no pacote.
4. `git archive --format=tar HEAD dev/` — sem `dev/` no archive.

Se qualquer um falhar → **PARE**. Não prossiga.

### Fase 2 — Versionamento

5. `package.json` versão condiz com a tag pretendida.
6. `CHANGELOG.md` tem seção `[NovaVersão]` com as mudanças (Adicionado/Corrigido/Alterado).
7. `.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json` version igual a `package.json`.

### Fase 3 — Português e forma

8. Varredura de concordância básica (regex no diretório):
   - `rg -n "o motor s[ãa]o"` — ❌ se achar (deve ser "o motor é")
   - `rg -n "os contratos é"` — ❌ se achar ("os contratos são")
   - `rg -n "etapas existe"` — ❌ ("etapas existem")
   - `rg -n "arquivo do motor" -g '*.md'` — em arquivo de usuário pode ser singular, verificar contexto
9. **Trailing whitespace**: `rg -n '\s+$' -g '*.md' -g '*.js' -g '*.yml' -g '*.json'` — zero linhas com espaços no fim.

### Fase 4 — Consistência de contratos

10. `rg -c "CQ-" AGENTS.md .agents/protocols/03-planning/SKILL.md .agents/protocols/04-execution/SKILL.md` — CQ-1 a CQ-6 definidos no AGENTS.md; protocolos só referenciam.
11. `rg "claude plugin validate" lib/validate.js` — step presente.
12. `.gitattributes` tem `/dev export-ignore`.

### Fase 5 — Release dry-run

13. `npm pack --dry-run` — ver lista de arquivos que vão publicar. Nada de `test/`, `dev/`, `.github/`.
14. `git tag -n` — tags existentes não conflitam.
15. **Git status limpo** — sem arquivos não commitados.

### Fase 6 — CI simulado (o que o `validate.yml` roda)

Foi a lacuna que deixou passar o K-22: os checks locais não executavam os passos do workflow.

16. `bash install.sh <tmp> --ref v0.0.3` → `AGENTS.md` + protocolo 01 presentes e o output contendo `ref: v0.0.3`. **Não** rode `validate` na árvore antiga (contrato mudou; ver K-22).
17. `bash install.sh <tmp> --ref v9.9.9-inexistente` → **precisa falhar** (sem fallback para a `main`).
18. `bash install.sh <tmp> --from .` + `node bin/kamelon.js validate --motor <tmp>` → 45/0 (contrato é validado na árvore **atual**, não em tags antigas).
19. `node bin/kamelon.js init <tmp>` + `validate --motor <tmp>/Kamelon` + segundo `init` contendo "já presente e idêntico".

## Saída

Relatório formatado:

```
🦎 Release Verify — vX.Y.Z

=== Integridade (4/4 pass) ===
✅ validate 45/0
✅ npm test 35/0
✅ npm pack sem dev/
✅ git archive sem dev/

=== Versionamento (3/3 pass) ===
✅ package.json vX.Y.Z
✅ CHANGELOG seção [X.Y.Z]
✅ plugin.json vX.Y.Z

=== Português (2/2 pass) ===
✅ nenhum erro de concordância
✅ sem trailing whitespace

=== Consistência (3/3 pass) ===
✅ CQ-1..CQ-6 definidos + referenciados
✅ claude plugin validate presente
✅ .gitattributes export-ignore

=== CI simulado (4/4 pass) ===
✅ --ref v0.0.3 instala e reporta a ref
✅ --ref inexistente falha
✅ --from . valida 45/0
✅ init + idempotência

=== Release ready ===
✅ Pronto para tag vX.Y.Z
```

Se houver falhas, liste cada uma com o comando que falhou e o output relevante. **Não prossiga para a tag sem resolver todas.**

## Exclusões

- `dev/issues/_arquivo/` não é auditado (arquivo histórico).
- `test/` não é auditado por português (testes em inglês).
- `node_modules/` e `.git/` ignorados naturalmente.