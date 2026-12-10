# K-05 — Flags desconhecidas são ignoradas em silêncio

- **Status:** corrigida (2026-12-09)
- **Severidade:** médio
- **Arquivos:** `bin/kamelon.js` (`firstPositional`, `main`)
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
`kamelon init --dry-run` (ou qualquer flag inexistente) executa a instalação real sem avisar. Também não há `--help` por subcomando e flags são aceitas só em forma exata (`--force`).

## Evidência
```
$ cd /tmp/e1 && node bin/kamelon.js init --dry-run
$ ls -a
. .. .agents AGENTS.md .claude-plugin .opencode .vscode
```

## Causa
`main()` só olha `args[0]` e `rest.includes("--force")`; todo o resto é descartado. `firstPositional` filtra qualquer coisa que comece com `-`.

## Impacto
O usuário acredita estar simulando e altera o projeto. Quebra a promessa "camuflar, não invadir" no nível da CLI (a única interface programática do motor).

## Opções de correção
- **A.** Whitelist por comando: flag desconhecida → erro + `HELP`, `exitCode=1`, sem efeitos colaterais.
- **B.** A + implementar `--dry-run` de verdade (imprime o plano de cópia sem tocar no disco).
- **C.** A + `kamelon <cmd> --help`, `--version` por comando, e `--json` para uso em CI/scripts.

Recomendação: **C** (barato) e `--dry-run` junto de K-04, quando o plano de cópia existir.

## Critério de aceite (observável)
1. `kamelon init --dry-run` **não** cria nenhum arquivo e lista o que faria.
2. `kamelon init --foo` → mensagem de erro + ajuda, `exit 1`, diretório inalterado.
3. `kamelon init --help` mostra as flags do subcomando.

## Perguntas abertas
1. Quer `--json` na saída (para pipelines e para o CI consumir)?
2. `--dry-run` deve ser padrão em algum cenário (ex.: projeto em andamento)?

## Decisão
**Corrigido em 2026-12-09 (opção C parcial: A + validação estrita + `--dry-run`).**

- Flags são validadas por comando: desconhecida → `❌ flag desconhecida` + ajuda, `exit 1`, disco intocado.
- `--dry-run` implementado (imprime o plano, não escreve).
- `kamelon init --help` e `kamelon validate --help` existem.
- `--json` **não** implementado (decisão pendente).

## Resultado (prova)
```
$ node bin/kamelon.js init --dry-runx
❌ flag desconhecida: --dry-runx        # exit=1, diretório vazio

$ node bin/kamelon.js init --dry-run
🦎 Kamelon (dry-run) em: /tmp/p4
  (dry-run) nada foi escrito no disco.
  + AGENTS.md (1 novo(s))               # dry-run exit=0, diretório vazio

$ node bin/kamelon.js init a b
❌ esperado no máximo 1 diretório, recebi 2   # exit=1
```


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
