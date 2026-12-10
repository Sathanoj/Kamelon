# K-15 — Licença indefinida e ausência de arquivos de comunidade

- **Status:** parcial — licença aplicada (2026-12-09)
- **Severidade:** médio
- **Arquivos:** `package.json` (`"license": "UNLICENSED"`), `README.md`, raiz do repositório
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
- `package.json`: `UNLICENSED` (nenhum direito concedido).
- `README.md`: "Licença: não definida (todos os direitos reservados)".
- Não existe `LICENSE`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, templates de issue/PR.
- O README convida contribuição ("abra um pull request adicionando-o à coleção") sem licença que permita isso.

## Evidência
```
$ ls | tr '\n' ' '
.agents .claude-plugin .github .gitignore .opencode .vscode AGENTS.md README.md bin install.ps1 install.sh lib package.json
```

## Impacto
- Empresas não podem adotar o motor sem risco jurídico (é um "meta-scaffold" que **copia** arquivos para dentro do produto — quem é dono do `AGENTS.md` copiado?).
- Sem CHANGELOG, usuários de K-04 (upgrade) não sabem o que mudou.
- Contribuição externa (skills, protocolos) fica bloqueada por falta de termos.

## Opções
- **A.** Motor sob **MIT** (máxima adoção, arquivos copiados podem ser livremente usados).
- **B.** Motor sob **Apache-2.0** (MIT + concessão de patentes — melhor para empresas).
- **C.** Dual: protocolos/AGENTS.md em CC-BY-4.0 (documentação) + CLI em MIT/Apache.
- **D.** Manter proprietário e só abrir contribuição via CLA (exige processo).

Recomendação: **B** (Apache-2.0), com cláusula explícita no README: "os arquivos copiados para o seu projeto passam a ser seus".

## Critério de aceite (observável)
1. `LICENSE` presente e `package.json` com `"license": "Apache-2.0"`.
2. README com seção Licença coerente com o arquivo (sem "não definida").
3. `CHANGELOG.md` (Keep a Changelog) com a entrada de `0.0.1-alpha`.
4. `CONTRIBUTING.md` explicando como propor protocolo/skill e o que é `DCO`/CLA (se houver).
5. `SECURITY.md` com canal de reporte.

## Perguntas abertas
1. Qual licença? (MIT / Apache-2.0 / dual docs+código / proprietário)
2. O nome "Kamelon" e o logo podem ser usados por forks? (cláusula de marca)
3. Quer CLA, DCO (`Signed-off-by`) ou nenhum — para aceitar contribuição de terceiros?
4. `SECURITY.md` com e-mail real ou GitHub Security Advisories?

## Decisão
**Apache-2.0 — aplicada em 2026-12-09 (opção B).**

Feito:
- `LICENSE` com o texto oficial (baixado de `apache.org/licenses/LICENSE-2.0.txt`, md5 `3b83ef96…` — sem digitação manual).
- `NOTICE` com copyright do motor (obrigação do §4(d) quando há NOTICE na distribuição).
- `package.json`: `"license": "Apache-2.0"`; `LICENSE` e `NOTICE` incluídos em `files`.
- README: status do topo + seção **Licença** explicando as duas obrigações reais (aviso de copyright nos derivados; §6 de marca — não usar "Kamelon" para endossar produto de terceiro).
- `CHANGELOG` `[Não publicado]`: entrada da licença.
- Teste automatizado: `package.json.license === "Apache-2.0"`, `LICENSE` é o texto Apache 2.0 oficial, `NOTICE` existe.

Por que importa para o release (K-19): sem licença, `kamelon-0.0.2.tar.gz`/`.zip` seriam um pacote que ninguém pode usar legalmente. Bloqueio removido.

## Resultado (prova)
```
$ node -e "console.log(require('./package.json').license)"
Apache-2.0

$ md5sum LICENSE
3b83ef96387f14655fc854ddc3c6bd57  LICENSE     # idêntico ao arquivo oficial

$ npm pack --dry-run
npm notice 11.4kB LICENSE
npm notice 255B NOTICE
npm notice total files: 23

$ npm test → tests 15 · pass 15 · fail 0
```

## Ainda aberto (resto da K-15)
- `CONTRIBUTING.md` — definir se contribuição usa DCO (`Signed-off-by`), CLA ou nenhum.
- `SECURITY.md` — canal de reporte (GitHub Security Advisories ou e-mail real).
- `CODE_OF_CONDUCT.md` e templates de issue/PR — opcionais, decidir.

