# K-28 — MCP: config gerada é inválida e colide com o plugin do Claude

- **Status:** em execução
- **Severidade:** alto
- **Arquivos:** `bin/kamelon.js`, `lib/install.js`, `integrations/kamelon.json`, `integrations/schema.json`, `test/kamelon.test.js`
- **Origem:** varredura do MVP MCP (2026-12-25) · release `v0.8.0`

## Sintoma
`kamelon render --target mcp` gera um `plugin.json` do Claude com um campo `server` que nenhum cliente lê. Pior: ele escreve no **mesmo arquivo** do target `claude`, então `render --target all` acusa conflito e `--force` **destrói o manifesto do plugin do Claude**.

## Evidência
```bash
$ node bin/kamelon.js render --target all --out /tmp/x
  !! conflito: .claude-plugin/plugins/kamelon/.claude-plugin/plugin.json — use --force para atualizar
  → 8 novo(s) · 0 atualizado(s) · 0 idêntico(s) · 1 conflito(s)

$ node bin/kamelon.js render --target all --force --out /tmp/x   # clobber
  $ head -5 /tmp/x/.claude-plugin/plugins/kamelon/.claude-plugin/plugin.json
  { "name": "kamelon-mcp", "description": "MCP adaptador ...", "server": { ... } }
  # skills da Claude e version 0.7.0 sumiram

$ node bin/kamelon.js render --target mcp --out /tmp/y
  # conteúdo gerado:
  { "name": "kamelon-mcp", "description": "...",
    "server": { "command": "node", "args": ["Kamelon/packages/mcp/server.js",
      "--motor", "/tmp/y/Kamelon", "--docs", "/tmp/y/docs"] } }
```

Formatos reais (doc oficial, 2026-12-25):
- **Claude Code (plugin)** — `.mcp.json` na raiz do plugin (`{"mcpServers": {"kamelon": {"command": ..., "args": [...]}}}`) **ou** `mcpServers` inline no `plugin.json`. `server` não existe; `${CLAUDE_PLUGIN_ROOT}` é substituído.
- **OpenCode (V2)** — `opencode.jsonc` → `mcp.servers.kamelon = { "type": "local", "command": ["node", "..."] }` (array; nomes **não** ficam soltos sob `mcp`; `protocol: "legacy"` evita o probe 2026-07-28).
- **VS Code** — `.vscode/mcp.json` → `{"servers": {"kamelon": {"type": "stdio", "command": "node", "args": [...]}}}` (chave `servers`).

Além disso: `lib/install.js` (`renderIntegrations`) tem só opencode/claude/vscode/github — **`kamelon init` nunca gera nada de MCP**; e `integrations/schema.json` não declara o target `mcp`.

## Causa (hipótese)
O target `mcp` foi colado no render (E34) sem destino próprio nem consulta ao formato dos clientes; o instalador (`lib/install.js`) tem outro gerador que não foi atualizado.

## Opções de correção
- **A.** Target `mcp` com saída própria e formato nativo por cliente: `.mcp.json` no plugin do Claude, `mcp.servers` no `opencode.json`, `.vscode/mcp.json`; `renderIntegrations` e `schema.json` atualizados. *(recomendada)*
- **B.** Só um cliente no MVP (ex.: OpenCode) e os demais em etapa seguinte.
- **C.** Tirar `mcp` do render e documentar config manual.

## Decisão (2026-12-25)
- **2 clientes no MVP:** OpenCode (V2, `mcp.servers.<n>`, `type:"local"`, `command` array, `protocol: "legacy"`) + Claude Code (plugin, `.mcp.json`/`mcpServers` inline no `plugin.json`, `${CLAUDE_PLUGIN_ROOT}`).
- VS Code fica para etapa posterior.
- Target `mcp` ganha saída **própria** em vez de colidir com o target `claude`.

## Critério de aceite (observável)
`kamelon render --target all` sai com 0 conflito e o `plugin.json` do Claude intacto (com `skills`); cada cliente recebe o formato dele; `kamelon init --dry-run` lista o grupo MCP; `schema.json` aceita `mcp`; teste cobre `render --target all` sem colisão.
