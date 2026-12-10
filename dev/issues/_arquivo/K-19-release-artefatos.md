# K-19 — Versionamento e Releases (artefatos `.tar.gz` / `.zip`)

- **Status:** corrigida (2026-12-09) — release v0.0.2 publicado
- **Severidade:** alto (produto)
- **Arquivos:** `package.json`, `lib/version.js`, novo `CHANGELOG.md`, novo `.gitattributes`, novo `.github/workflows/release.yml`, `install.sh`, `install.ps1`
- **Origem:** decisão de produto (2026-12-09)

## Problema
1. O motor evolui, mas a versão não: `0.0.1-alpha` desde o primeiro commit; nenhum registro do que mudou.
2. Não existe artefato distribuível: hoje o usuário instala por `curl | bash` da branch `main` (mutável) — sem versão, sem checksum, sem offline.
3. `lib/version.js` duplica a versão do `package.json` (K-12), então `--version` pode mentir.
4. Depois das correções de 2026-12-09 (K-01, K-02, K-03, K-05, K-08), o repositório está melhor que a última "versão" declarada — não há como dizer a um usuário "use a 0.0.2".

## Regra de versionamento proposta (0.x)
Bump **no fechamento de um bloco de issues**, não por commit:

| Mudança | Bump | Exemplo |
|---|---|---|
| Correção de bug compatível | `PATCH` | instaladores, mensagens, CI |
| Mudança em protocolo/template/CLI que exige migração | `MINOR` | novo `PLAN.md`, flags removidas |
| Quebra de contrato do motor (docs schema, manifesto) | `MINOR` (pré-1.0) | K-04 entra aqui |
| `1.0.0` | congelamento: schema de docs + CLI estáveis | — |

Cada release = **tag anotada `vX.Y.Z`** + entrada no `CHANGELOG.md` + artefatos publicados. Enquanto não publicarmos no npm, o sufixo `-alpha` pode sair (é um artefato de GitHub Release, não uma prerelease de registry).

Aplicando ao bloco 1 já concluído: **`0.0.2`** (só correções) ou **`0.1.0`** (primeira release real do produto). Decisão pendente.

## Artefatos propostos
Build a partir de `git archive` (respeita `.gitattributes` → determinístico, sem arquivos de dev):

| Asset | Conteúdo | Para quem |
|---|---|---|
| `kamelon-0.0.2.tar.gz` | motor + CLI + instaladores + README/CHANGELOG/LICENSE | Linux/macOS, offline |
| `kamelon-0.0.2.zip` | idêntico ao acima | Windows (extrair e rodar `install.ps1`) |
| `kamelon-0.0.2.tgz` | `npm pack` (mesmo conteúdo, layout de pacote) | `npm i -g` / `npx` |
| `SHA256SUMS` | checksums dos três | verificação de integridade |

Todos extraem para uma pasta raiz `kamelon-0.0.2/`, o que já funciona com o `--from` novo:

```bash
tar -xzf kamelon-0.0.2.tar.gz
bash kamelon-0.0.2/install.sh meu-projeto --from kamelon-0.0.2
```

`.gitattributes` proposto:
```gitattributes
/.github    export-ignore
/test       export-ignore
/issues     export-ignore
/.gitignore export-ignore
```

Workflow `release.yml` (gatilho: push de tag `v*`):
1. `npm test` + `node bin/kamelon.js validate .` (falhou → não publica)
2. confere `package.json.version == tag` (evita release com versão errada)
3. `git archive --format=tar.gz` e `--format=zip` com prefixo `kamelon-<ver>/`
4. `npm pack` → `kamelon-<ver>.tgz`
5. `sha256sum` → `SHA256SUMS`
6. publica no GitHub Release com notas extraídas do `CHANGELOG.md`
7. (opcional) `npm publish --tag next`

## Dependência bloqueante
**K-15 (licença).** Publicar um artefato distribuível sem `LICENSE` é juridicamente vazio: ninguém pode usar/copiar legalmente. Release de verdade exige essa decisão antes.

## Critério de aceite (observável)
1. `git tag -a v0.0.2 -m "..." && git push --tags` → workflow verde e 4 assets na release.
2. `sha256sum -c SHA256SUMS` no download → OK.
3. Extrair o `.zip` no Linux e rodar `install.sh destino --from ./kamelon-0.0.2` → motor instalado + `kamelon validate` verde.
4. `kamelon --version` == tag == `package.json` (resolve K-12 junto).
5. Artefato **não** contém `.github/`, `test/`, `issues/`.
6. Tag com versão divergente do `package.json` → workflow falha antes de publicar.

## Perguntas abertas
1. **Bump do bloco 1:** `0.0.2` (só correções) ou `0.1.0` (primeira release real)?
2. **Gatilho do bump:** fechamento de bloco (recomendado) ou por PR/commit?
3. **Artefato único** (motor + CLI + instaladores, recomendado) ou separar "motor puro" de "CLI npm"?
4. **Licença antes** de publicar artefato (recomendado: decidir K-15 agora) ou publicar mesmo assim?
5. **npm junto** da primeira release ou só GitHub Release por enquanto? `--ref <tag>` no `install.sh` entra agora?
6. `-alpha` sai do número da versão nesta release, ou fica até a 1.0?

## Decisão
**Decisões em curso (2026-12-09).**

- ✅ **Bump do bloco 1 = `0.0.2`** (só correções; sem `-alpha`). Aplicado: `package.json`, `README`, `CHANGELOG.md`.
- ✅ K-12 resolvido junto (fonte única da versão) — sem isso o bump seria feito em dois arquivos.
- ✅ **Licença = Apache-2.0** (K-15 aplicada). Bloqueio de release removido.
- ✅ **Artefato único**: um conteúdo, três formatos (`.tar.gz`, `.zip`, `.tgz`) + `SHA256SUMS`.
- ⏳ Pendente: publicar no npm nesta release? `--ref <tag>` no `install.sh`?

## Progresso
| Item | Estado |
|---|---|
| Versão `0.0.2` + CHANGELOG | feito |
| Fonte única da versão (K-12) | feito |
| `.gitattributes` (export-ignore) | feito |
| `release.yml` + notas do CHANGELOG | feito |
| Build local dos 3 assets + checksums | provado |
| Instalação offline a partir do `.zip` | provado |
| Tag `v0.0.2` + release publicada | **NO AR** (`release` run verde) |
| `npm publish` | pendente (decisão 4) |

## Resultado (prova em produção)
Release: <https://github.com/Sathanoj/Kamelon/releases/tag/v0.0.2> — não-draft, não-prerelease.

```
tag: v0.0.2 | nome: Kamelon 0.0.2
assets: kamelon-0.0.2.tar.gz (30511) · kamelon-0.0.2.tgz (25109)
        kamelon-0.0.2.zip (43546) · SHA256SUMS (261)
```
Baixado da release e verificado:
```
$ sha256sum -c SHA256SUMS
./kamelon-0.0.2.tar.gz: SUCESSO
./kamelon-0.0.2.tgz: SUCESSO
./kamelon-0.0.2.zip: SUCESSO

$ unzip -q kamelon-0.0.2.zip -d ex
$ bash ex/kamelon-0.0.2/install.sh dest --from ex/kamelon-0.0.2
$ node bin/kamelon.js validate dest   → ✅ íntegro
```

## Nota de reprodutibilidade
Rebuild do mesmo commit: `.tar.gz` e `.tgz` saem **byte-idênticos**; `.zip` diverge fora de UTC (o formato zip grava hora local). Por isso o workflow fixa `TZ=UTC` — rebuild em UTC reproduz o asset publicado.




---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
