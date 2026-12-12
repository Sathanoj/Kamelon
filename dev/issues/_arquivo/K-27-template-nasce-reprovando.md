# K-27 — Template do `SESSION.md` nasce reprovando no CQ-4

- **Status:** corrigida (2026-12-12 — E19)
- **Severidade:** baixo
- **Arquivos:** `.agents/protocols/01-setup/assets/SESSION.md`, `.agents/protocols/03-planning/assets/PLAN.md`
- **Milestone:** v0.6.2
- **Origem:** E18 (2026-12-12)

## Sintoma
Os assets que o protocolo manda copiar para `docs/` são feitos de placeholders `<!-- ... -->`:

```
- **Cenário:** <!-- Novo ou Em Andamento -->
- **Etapa Ativa:** <!-- preencher apenas em EXECUTION -->
- **Motivo de Reprovação:** <!-- se reprovada: o que o usuário esperava e não aconteceu -->
```

`check-docs` acusa CQ-4 (anti-placeholder) em `SESSION.md`/`PLAN.md` — então um projeto que **segue o protocolo à risca** já começa reprovando. Foi exatamente o que apareceu no `pingpong` e no `kamelon-page`, criados a partir desses templates.

## Evidência
```
$ rg -n "<!--" pingpong/docs/SESSION.md kamelon-page/docs/SESSION.md
kamelon-page/docs/SESSION.md:15:- **Motivo de Reprovação:** <!-- se reprovada: ... -->
pingpong/docs/SESSION.md:10:- **Motivo de Reprovação:** <!-- se reprovada: ... -->
```
Só o último campo ficou para trás — os demais foram preenchidos durante a sessão. Um projeto novo tem todos.

## Decisão pendente
1. Template sem comentários: campos nascem com `—` e a instrução vai para o protocolo (fora do arquivo copiado).
2. `check-docs` ignorar comentários em campos conhecidos do template (mais permissivo, esconde placeholder real).
3. `init` limpar comentários ao copiar (o `init` hoje só cria `docs/`, não copia os assets — então não resolve para quem copia à mão).

## Decisão (2026-12-12)
Opção 1, aplicada na E19: `SESSION.md` e `PLAN.md` nascem sem `<!-- -->`, com `—` no lugar do conteúdo e a descrição dos campos movida para os protocolos 01 e 03. O `check-docs` passou a tratar `—`, `...` e `???` como campo vazio e a exigir `PLAN.md` só a partir da fase PLANNING (`ANALYSIS` legitimamente ainda não tem plano).

## Critério de aceite
Projeto criado do zero seguindo o Protocolo 01, sem editar nada além do que ele pede, passa `check-docs` com 0 falha(s).
