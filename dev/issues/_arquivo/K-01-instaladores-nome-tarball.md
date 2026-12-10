# K-01 — Instaladores procuram `kamelon-<ref>`, mas o tarball extrai `Kamelon-main`

- **Status:** corrigida (2026-12-09)
- **Severidade:** crítico
- **Arquivos:** `install.ps1` (`$motorDir = Join-Path $src "kamelon-$Ref"`), `install.sh` (`SRC="$tmp/kamelon-$REPO_REF"`)
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
A instalação de 1 linha do Windows (`irm … | iex`) falha sempre. Em Linux/macOS **sem git**, o fallback por `curl` também falha.

## Evidência
```
$ tar -tzf k.tar.gz | head -1
Kamelon-main/

# PATH simulado sem git:
$ bash install.sh /tmp/shimtest/out3
Baixando o motor de https://github.com/Sathanoj/Kamelon (curl) ...
cp: cannot stat '/tmp/tmp.bOkK2MjnxT/kamelon-main/AGENTS.md': No such file or directory
EXIT=1
```

## Causa (hipótese)
O GitHub nomeia o diretório raiz do arquivo como `<Repo>-<ref>`, preservando o case do repositório: `Kamelon-main`. Os dois instaladores assumem minúsculo (`kamelon-main`). O `install.ps1` usa **sempre** o caminho do tarball → 100% quebrado; o `install.sh` só cai nele quando não há git.

## Impacto
- Windows: instalador oficial inoperante (público do primeiro contato).
- Linux/macOS sem git: fallback inoperante.
- Nenhum teste automatizado pegou isso (ver K-13).

## Opções de correção
- **A.** Derivar o nome do repo da URL: `repo="${REPO_URL##*/}"` → `$tmp/$repo-$REPO_REF`; em PS1 `($RepoUrl -split '/')[-1]`.
- **B.** Descobrir dinamicamente após extrair: usar o único diretório criado (`$src/*` / `find`). Imune a rename de repo/ref.
- **C.** Manter o nome fixo e documentar (frágil — descartar).

Recomendação: **B**, com verificação de que `AGENTS.md` existe antes de copiar; e teste de fumaça no CI (K-13).

## Critério de aceite (observável)
1. `bash install.sh <tmp>` com PATH sem git → termina `EXIT=0` e `<tmp>/AGENTS.md` existe.
2. `install.sh` **e** `install.ps1` nunca copiam a partir de caminho inexistente (falha explícita e legível se ocorrer).

## Perguntas abertas
1. Instalação **sem git** ainda é requisito? (se não, remover o fallback curl e simplificar os dois scripts)
2. Windows: manter PowerShell 5.1 ou subir para 7+? (afeta `tar`, `-in`, `Invoke-WebRequest`)
3. Quer `--ref <tag>` para instalar versão fixa já agora, ou isso entra em K-04 (upgrade)?

## Decisão
**Corrigido em 2026-12-09 (opção B — descoberta dinâmica).**

- `install.sh` e `install.ps1` não montam mais o caminho do tarball por concatenação: procuram o diretório que contém `AGENTS.md`.
- Nome do repo/ref agora pode mudar (rename, tag, fork) sem quebrar.
- `--from <pasta>` adicionado (instala de pasta local, sem download) — testável offline.
- Falha explícita e legível se o pacote não tiver `AGENTS.md`.

## Resultado (prova)
```
$ env -i PATH=<sem git> bash install.sh /tmp/p1dest      # fallback curl, download real
Baixando o motor de https://github.com/Sathanoj/Kamelon (curl) ...
🦎 Kamelon instalado em: /tmp/p1dest
  + AGENTS.md (1 novo(s))
  + .agents (10 novo(s))
EXIT=0
```
Regressão coberta por: `test/kamelon.test.js` + job `install-sem-git` no CI.

**Validado no CI em 2026-12-09** (run `48231272546`, 8/8 jobs verdes):

| Job | Resultado |
|---|---|
| `install-sem-git` (fallback curl real, PATH sem git) | ✔ |
| `install-windows` (`install.ps1`: download + `--force --from` + skill preservada) | ✔ |
| `installer (ubuntu-latest)` / `(macos-latest)` (`--from` e `--force` sem destino) | ✔ |
| `install (ubuntu/macos/windows)` (CLI + idempotência) | ✔ |
| `motor` (validate Node + Python + 15 testes) | ✔ |

## Pendências (não decididas)
- `--ref <tag>` para versão fixa → fica com K-04.
- Remover o fallback sem git? **Não** — mantido.


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
