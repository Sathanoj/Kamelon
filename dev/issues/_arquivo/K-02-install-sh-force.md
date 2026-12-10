# K-02 — `install.sh --force` sem destino quebra a instalação

- **Status:** corrigida (2026-12-09)
- **Severidade:** alto
- **Arquivos:** `install.sh` (linhas `DEST="${1:-.}"` e leitura de flags)
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
O uso documentado no cabeçalho do script (`bash install.sh [destino] [--force]`) falha quando `--force` vem como primeiro argumento — exatamente o caso de "quero reinstalar na pasta atual com force".

## Evidência
```
$ cd /tmp/fordbg && bash ./install.sh --force
Baixando o motor de https://github.com/Sathanoj/Kamelon ...
mkdir: opção não reconhecida "--force"
EXIT=1
```

## Causa
`DEST="${1:-.}"` recebe `--force` como **destino**, e o loop de flags (`for arg in "$@"`) só liga `FORCE=1` — o destino nunca é recalculado. Resultado: `mkdir -p "--force"` (o mkdir interpreta como opção).

## Impacto
Bloqueio de reinstalação/upgrade — e como não há upgrade (K-04), o `--force` é a única via de corrigir o motor em um projeto. Ou seja: a única saída de emergência está quebrada quando usada sozinha.

## Opções de correção
- **A.** Parser simples: primeiro argumento que **não** começa com `-` é o destino; o resto são flags.
- **B.** `getopts`/`case` com `--force` explícito e posicionais separados.
- **C.** Espelhar o comportamento do CLI Node (`firstPositional`), que já faz certo — manter os 3 instaladores com a mesma semântica.

Recomendação: **C** — uma única semântica de argumentos para `install.sh`, `install.ps1` e `bin/kamelon.js`, documentada no `kamelon help`.

## Critério de aceite (observável)
1. `bash install.sh --force` instala na pasta atual (sem criar diretório chamado `--force`).
2. `bash install.sh meuapp --force` instala em `meuapp/` com force.
3. `bash install.sh --force meuapp` (ordem invertida) faz o mesmo, ou falha com mensagem clara.
4. Flag desconhecida (`--dry-run`) → erro claro, nunca instalação silenciosa (ver K-05).

## Perguntas abertas
1. Deve aceitar `--force` em qualquer posição, ou padronizar "flags antes dos posicionais"?
2. Quer também `--dry-run`, `--yes`, `--backup` (este último ligado a K-04)?

## Decisão
**Corrigido em 2026-12-09 (opção C — semântica única de argumentos).**

- Parser explícito: 1 posicional (destino) + flags reconhecidas; flag desconhecida → `exit 1` + ajuda, sem efeitos colaterais.
- `--force`, `--dry-run` e `--from` aceitos em qualquer ordem.
- Destino duplicado → erro claro.

## Resultado (prova)
```
$ cd /tmp/p2 && bash install.sh --force
🦎 Kamelon instalado em: "."        # EXIT=0, nenhum diretório "--force"
$ ls -A
.agents AGENTS.md .claude-plugin .opencode .vscode

$ bash install.sh --dry-runz
❌ flag desconhecida: --dry-runz     # EXIT=1, nada instalado
```


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
