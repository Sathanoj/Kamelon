# K-29 — MCP: adaptador não é instalável pelo usuário

- **Status:** em execução
- **Severidade:** alto
- **Arquivos:** `packages/mcp/package.json`, `packages/mcp/server.js`, `lib/install.js`, `integrations/kamelon.json`, `package.json`
- **Origem:** varredura do MVP MCP (2026-12-25) · release `v0.8.0`

## Sintoma
Hoje o MCP só funciona **neste repositório**: `packages/mcp` é privado, não entra no tarball do motor e não é copiado pelo `kamelon init`. A config gerada aponta para `Kamelon/packages/mcp/server.js`, arquivo que **não existe** no projeto do usuário.

## Evidência
```bash
$ node -e "const p=require('./packages/mcp/package.json'); console.log(p.private, p.bin)"
  true undefined                      # sem bin, sem publish

$ node -e "console.log(require('./package.json').files.includes('packages/'))"
  false                               # fora do tarball do motor

$ node bin/kamelon.js init /tmp/p >/dev/null && ls /tmp/p/Kamelon
  .agents  AGENTS.md  .claude-plugin  .github  .opencode  .vscode
  # não há lib/ nem packages/ no projeto instalado

$ ls /tmp/p/Kamelon/packages/mcp/server.js /tmp/p/Kamelon/lib/core/documents
  ls: cannot access ...: Arquivo ou diretório inexistente

$ npm pack --dry-run --json | grep -c packages/
  0                                   # e o SDK do MCP não existe no projeto
```

O `packages/mcp/server.js` também importa `@modelcontextprotocol/sdk` (dependência do pacote do adaptador) — num projeto instalado não há `node_modules` para isso.

## Causa (hipótese)
D3 decidiu "MCP em pacote separado com SDK oficial" mas nunca definiu **como o usuário obtém** o pacote nem como o servidor encontra o motor (`lib/core/documents`).

## Opções de correção
- **A.** Publicar `@kamelon/mcp` (tirar `private`, `bin: kamelon-mcp`, `files`) com dependência `kamelon`; o config do cliente chama `npx -y @kamelon/mcp --docs ...`; o servidor resolve o motor pelo pacote `kamelon` (não pelo diretório do projeto). *(recomendada — mantém D3)*
- **B.** Embutir o servidor no tarball do motor (`files` + `packages/mcp/`) — user teria SDK em `npx kamelon`? (dependência no pacote principal, fere D3)
- **C.** Servidor zero-dependência reimplementando o MCP (fere D3)

## Decisão (2026-12-25)
- `@kamelon/mcp` publicado no npm (pacote separado, mantém D3): tirar `private`, adicionar `bin`, `files`, dependência declarada de `kamelon` (resolver o motor via dependência, não por caminho absoluto).
- A config gerada aponta `npx -y @kamelon/mcp` em vez de arquivo local.
- O servidor resolve o motor instalado pelo pacote (require do motor, não mais `--motor`).

## Critério de aceite (observável)
Num projeto instalado (`kamelon init`), sem copiar nada à mão, o cliente (OpenCode ou Claude Code) inicia o servidor e as 3 ferramentas respondem com os documentos do projeto.
