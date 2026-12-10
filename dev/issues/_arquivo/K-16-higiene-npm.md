# K-16 — Higiene do pacote npm

- **Status:** corrigida (2026-12-09) — v0.0.2 publicada no npm
- **Severidade:** baixo
- **Arquivos:** `package.json`, `bin/kamelon.js`, `lib/version.js`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma / Evidências
```
$ ls -l bin/kamelon.js
-rw-rw-r-- 1 jonathas jonathas 3619 …      # sem bit de execução (funciona via npm, falha em clone direto)

$ node -e "console.log(Object.keys(require('./package.json')))"
[ 'name','version','description','license','author','bin','engines','files','keywords' ]
# faltam: repository, homepage, bugs, scripts, type
```
- `npm pack --dry-run` → 20 arquivos, 17,6 kB: conteúdo **completo** (bom sinal).
- Versão `0.0.1-alpha` é prerelease → cuidado com dist-tag ao publicar (`latest` vs `next`), senão `npx kamelon` pode não resolver como esperado.
- README ainda diz "npm (futuro)" enquanto existe `bin` pronto — mensagem desatualizada.
- Nome `kamelon` no registry: confirmar disponibilidade antes de anunciar `npx`.

## Impacto
Descoberta e confiança: sem `repository`/`homepage` o npm não linka o repo, sem `scripts` não há `npm test`, e um `npx` que falha no primeiro contato custa a adoção.

## Proposta
```json
{
  "type": "commonjs",
  "repository": { "type": "git", "url": "https://github.com/Sathanoj/Kamelon" },
  "homepage": "https://github.com/Sathanoj/Kamelon#readme",
  "bugs": { "url": "https://github.com/Sathanoj/Kamelon/issues" },
  "scripts": {
    "test": "node --test",
    "validate": "node bin/kamelon.js validate .",
    "prepublishOnly": "npm test && npm run validate"
  }
}
```
+ `chmod +x bin/kamelon.js` (e garantir o bit no commit).
+ `.npmrc`/docs com a dist-tag escolhida para prerelease.

## Critério de aceite (observável)
1. `./bin/kamelon.js --version` funciona direto do clone.
2. `npm test`, `npm run validate` e `npm pack --dry-run` rodam sem erro.
3. `npm publish --dry-run` mostra `repository`, `homepage`, `bin` executável e o conteúdo esperado.
4. README sem a seção "npm (futuro)" quando o pacote estiver publicado.

## Perguntas abertas
1. Publicar com dist-tag `next` (`npm publish --tag next`) até a 0.1.0, ou já como `latest`?
2. O nome `kamelon` está registrado por você? (se não, reservar antes)
3. Quer `packageManager`/`.nvmrc` fixando a versão de Node do desenvolvimento?

## Decisão
<!-- preencher -->

---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
