# K-34 — Publicação congruente: tarball npm × tag (v0.8.1)

- **Status:** corrigida
- **Severidade:** baixo
- **Arquivos:** `package.json`, `.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json`, `CHANGELOG.md`, `README.md`, `dev/SESSION.md`, `dev/PLAN.md`
- **Origem:** auditoria pós-push do release v0.8.1 (2026-12-25)

## Sintoma
O tarball `kamelon@0.8.1` publicado no npm foi gerado a partir do commit `b00185d` (antes das correções que entraram no tag `v0.8.1`, `a4457d5`): o comentário em `lib/install.js` ainda cita `@kamelon/mcp` e o `CHANGELOG.md` do pacote não contém os itens da 0.8.1 (fix do `release.yml`, publish idempotente, `@kamelonorg/mcp@0.1.1`).

## Evidência
```bash
$ npm view kamelon@0.8.1 gitHead
b00185d08995a3969c268d8a90b160ea68c6704f
$ git rev-parse v0.8.1^{commit}
a4457d5fcaf225f0254f89411a9d48ba331b43bf
$ grep -n "@kamelon/mcp" node_modules/kamelon/lib/install.js   # num install do npm
331: * Instala o adaptador MCP @kamelon/mcp para o usuário atual.
```

## Causa
Publicação manual antes do commit final do tag; o `release.yml` já tinha a versão no npm e pulou o publish (idempotente), então o conteúdo do npm não foi atualizado.

## Impacto
Apenas cosmético: código funcional e referências ativas (`integrations/kamelon.json`, CLI, configs) já estão com `@kamelonorg/mcp`; o que diverge é um comentário e o texto do CHANGELOG no pacote npm.

## Correção
Bump PATCH `0.8.2` com o conteúdo idêntico ao tag `v0.8.2`: publicar via `npm publish` (tag `v0.8.2` aciona o release workflow, que pula o publish se a versão já existir) e conferir o tarball publicado contra o repositório no tag.

## Critério de aceite (observável)
`kamelon@0.8.2` no npm com `gitHead`/conteúdo do tag `v0.8.2` · `lib/install.js` publicado cita `@kamelonorg/mcp` · `CHANGELOG.md` publicado tem `## [0.8.2]` e os itens da 0.8.1 · `npm run check` verde na versão 0.8.2.

## Decisão
Decidida em 2026-12-25: republicar como 0.8.2 (PATCH) para deixar tarball npm = tag.
