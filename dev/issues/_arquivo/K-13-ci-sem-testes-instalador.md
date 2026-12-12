# K-13 — Duas validações divergentes e CI que não testa os instaladores

- **Status:** corrigida (2026-12-12 — prova em K-26)
- **Severidade:** médio
- **Arquivos:** `lib/validate.js`, `.github/scripts/validate.py`, `.github/workflows/validate.yml`, `package.json`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
1. A mesma checagem existe em **duas** implementações (Node e Python) que já **não** concordam.
2. O CI roda **apenas** o Python, em **um** sistema, e nunca executa `init`, `install.sh` ou `install.ps1`.
3. `package.json` não tem `scripts` — `npm test` não existe.

## Evidência
```
$ node bin/kamelon.js validate .
Health-check Kamelon: 15 verificações, 0 falha(s).

$ python3 .github/scripts/validate.py
Health-check Kamelon: 16 verificações, 0 falhas.
```
Diferença: o Python valida `package.json`; o Node, não. `Falha(s)` vs `falhas`.
E o workflow: `run: python3 .github/scripts/validate.py` (nada mais).

## Causa
O Python nasceu no CI (zero dependências) e o Node nasceu para o usuário final; ninguém unificou.

## Impacto
- Bugs K-01, K-02 e K-03 passaram verdes (instalador nunca é executado no CI).
- Usuário e mantenedor veem números diferentes para "o motor está íntegro?".
- Windows/macOS nunca testados — e é exatamente onde quebrou.

## Opções
- **A.** Uma implementação só: `lib/validate.js` como verdade (empacotado no npm) e o CI roda `node bin/kamelon.js validate .` + `node --test`.
- **B.** Manter Python como "check de repositório" e Node como "check de instalação" — dois escopos distintos, bem documentados.
- **C.** Gerar o Python a partir do Node (build) — overkill.

Recomendação: **A**, e o CI passa a ter matriz de jobs:

```yaml
jobs:
  test:      # node --test (unit: install compare, validate, args)
  validate:  # node bin/kamelon.js validate .
  install:   # matrix [ubuntu, macos, windows]: init em tmp + validate + idempotência
  pack:      # npm pack → extrair → init a partir do tarball → validate
```

## Critério de aceite (observável)
1. `npm test` existe e roda testes de `lib/*`.
2. O CI executa instalação real em Linux, macOS e Windows (matriz) e falha se `AGENTS.md` não chegar ao destino.
3. `init` duas vezes seguidas é idempotente (`skipped`) e testado.
4. Node e Python (se mantidos) reportam o mesmo número — ou só um existe.
5. Um PR que reintroduza K-01 fica vermelho.

## Perguntas abertas
1. Aceita GitHub Actions com matriz Windows/macOS (custo de minutos de CI)?
2. Node 18, 20, 22 na matriz ou só o LTS corrente?
3. Mantemos o Python (independência de npm para quem só quer validar o repo) ou eliminamos?
4. Quer cobertura mínima (c8/`node --test --experimental-test-coverage`) desde já?

## Decisão
**Parcialmente corrigido em 2026-12-09 (opções 2–5; a unificação Node/Python fica em aberto).**

Feito:
- `test/kamelon.test.js` — 12 testes (`node:test`, sem dependências): instalação, idempotência, conflito, preservação de skill, `.vscode` intocado, `--dry-run`, flag desconhecida, `validate`, e regressões de `install.sh`.- `npm test` / `npm run validate` / `prepublishOnly` adicionados ao `package.json`.
- CI reescrito com 5 jobs: motor (Node + Python + testes), matriz de instalação (ubuntu/macos/windows), instaladores de shell, **sem git** (regressão K-01) e **Windows/PowerShell**.

## Resultado (prova)
```
$ npm test
ℹ tests 15
ℹ pass 15
ℹ fail 0
```
```
$ node bin/kamelon.js validate .
Health-check Kamelon: 15 verificações, 0 falha(s).
```
**CI em produção** (run `48231272546`, 2026-12-09): 8/8 jobs verdes — `motor`, `install` (ubuntu/macos/windows), `installer` (ubuntu/macos), `install-sem-git`, `install-windows`.

## Ainda aberto
- **Duas implementações** de validação continuam existindo (Node 15 checks / Python 16). Decidir: manter só Node (recomendado) ou só Python.
- Cobertura mínima (c8) e matriz de versões de Node.

