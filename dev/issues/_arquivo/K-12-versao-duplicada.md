# K-12 — Versão duplicada (`lib/version.js` vs `package.json`)

- **Status:** corrigida (2026-12-09)
- **Severidade:** baixo
- **Arquivos:** `lib/version.js`, `package.json`, `bin/kamelon.js`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
`lib/version.js` declara `PKG_VERSION = "0.0.1-alpha"` "mantida em sincronia com package.json" — sincronia manual, sem verificação. Basta um `npm version patch` para `kamelon --version` mentir.

## Evidência
```
$ rg -n "0.0.1-alpha" -g '!issues' .
package.json:3:  "version": "0.0.1-alpha",
lib/version.js:6:const PKG_VERSION = "0.0.1-alpha";
```
Dois donos da mesma verdade; `validate` não compara os dois.

## Causa
Otimização prematura: evitar `require("package.json")`. Com Node ≥20 há `require("./package.json")` cacheado — custo irrelevante para uma CLI.

## Impacto
Diagnóstico errado em suporte ("estou na v0.2 mas o doctor diz 0.1"), e `--version` incoerente com o manifest de K-04 (que precisa de versão confiável).

## Opções
- **A.** Ler `package.json` direto (`require("../package.json").version`); apagar `lib/version.js`.
- **B.** Manter `lib/version.js` e adicionar checagem em `validate`/CI (dois donos, com teste).
- **C.** Injetar versão no build (`npm pkg get version` em script) — sem dependência nova.

Recomendação: **A** (uma fonte), com verificação em CI de que `package.json.version` é semver válida.

## Critério de aceite (observável)
1. `node -e "require('./lib/version')"` não existe mais; `kamelon --version` e `package.json` sempre iguais (teste automatizado).
2. `npm version X` reflete imediatamente em `kamelon --version`.

## Perguntas abertas
1. O `--version` deve mostrar também o commit/hash e a versão do motor instalado (K-04)?
2. Manter suporte a Node 18 ou subir para 20/22 (impacta `require` de JSON e `node --test`)?

## Decisão
**Corrigido em 2026-12-09 (opção A — fonte única).**

- `lib/version.js` deixou de guardar o número: importa `version` de `package.json`.
- `CHANGELOG.md` criado; o bump avança `package.json` e o changelog juntos.
- Teste automatizado guarda a invariante: `PKG_VERSION === package.json.version`, versão é semver estável, `kamelon --version` coincide, e o CHANGELOG tem seção da versão atual.

## Resultado (prova)
```
$ node bin/kamelon.js --version
kamelon 0.0.2

# troquei package.json para 9.9.9 sem tocar em lib/version.js:
$ node bin/kamelon.js --version
kamelon 9.9.9        # ← reflete na hora (antes precisava editar 2 arquivos)
```
Testes: `versão: package.json é a fonte única (K-12)` e `CHANGELOG tem entrada para a versão atual` — 14/14 passando.


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
