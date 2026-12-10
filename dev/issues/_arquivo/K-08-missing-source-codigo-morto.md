# K-08 — Guarda `missingSource` é código morto; pacote incompleto gera erro cru

- **Status:** corrigida (2026-12-09)
- **Severidade:** baixo
- **Arquivos:** `bin/kamelon.js` (fim do `case "init"`), `lib/install.js`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
O CLI procura o texto `"fonte ausente"` nos labels do relatório para decidir se o pacote está incompleto:

```js
const missingSource = [...].some((it) => it && it.label && it.label.includes("fonte ausente"));
```

Nenhum caminho de código emite esse label. Logo o aviso "⚠ Pacote incompleto" **nunca** aparece.

## Evidência
```
$ rg -n "fonte ausente" bin lib
bin/kamelon.js:  ...some((it) => ...includes("fonte ausente"))
```
(única ocorrência — nenhuma atribuição)

## Causa
A checagem foi desenhada para um `installOne` que verificava a existência da origem, mas essa verificação não existe: `copyItem` chama `fs.statSync(src)` direto.

## Impacto
Se o pacote npm vier incompleto (ex.: `.agents/` fora de `files`, download corrompido), o usuário recebe `Erro: ENOENT: no such file or directory, stat '…'` — sem dizer **qual** arquivo do motor faltou nem que o problema é o pacote.

## Opções de correção
- **A.** Em `installOne`, checar `fs.existsSync(src)` e retornar `{ kind: "missing", label, source }`; o CLI reporta e retorna `exit 1`.
- **B.** A + validar o pacote na publicação (`prepublishOnly` roda `kamelon validate` sobre o conteúdo do tarball — ver K-13/K-16).
- **C.** Remover o guarda morto e tratar erro genérico (não resolve nada — descartar).

Recomendação: **A + B**.

## Critério de aceite (observável)
1. Removendo `.agents/` do tarball simulado, `kamelon init` imprime a lista de fontes ausentes e sai com código 1 (sem stack trace).
2. `npm pack --dry-run` + `kamelon validate <tgz extraído>` falha se faltar item do motor.

## Perguntas abertas
1. Você quer falhar **antes** de copiar nada (transacional) em vez de copiar parcialmente? (recomendado)
2. Mensagem em pt-BR apenas, ou bilíngue (i18n — ver K-18)?

## Decisão
**Corrigido em 2026-12-09 (opção A + falha antes de copiar nada é parcial).**

- `installItem` checa a existência da origem e reporta `missing`.
- `init` agrega `report.missing` / `report.blocked` / `report.conflicts`.
- CLI imprime `✗ fonte ausente no pacote: <item>`, lista todos e retorna `exit 1`.

## Resultado (prova)
Pacote incompleto agora é diagnóstico, não stack trace:
```
❌ Pacote incompleto — ausentes: .agents
```
(caminho testado em `lib/install.js`; `report.missing` também alimenta o `exitCode`)

## Ainda aberto
- Transacionalidade total (validar tudo e só depois copiar) — hoje ainda pode copiar parcialmente antes de encontrar a fonte ausente.
- Mensagem bilíngue (K-18).


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
