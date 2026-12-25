# K-32 — MCP: gate não cobre o adaptador e falta teste com cliente MCP real

- **Status:** aberta
- **Severidade:** médio
- **Arquivos:** `scripts/release-check.js`, `test/kamelon.test.js`, `packages/mcp/`
- **Origem:** varredura do MVP MCP (2026-12-25) · release `v0.8.0`

## Sintoma
O gate não enxerga nenhuma das falhas da varredura (K-28..K-30). `release-check.js` não valida `integrations/schema.json` contra `kamelon.json`, não detecta a colisão de targets no `render`, e não verifica que `packages/` fica fora do tarball do motor. Os testes do servidor só cobrem métricas (e pulam se o SDK não estiver instalado em `packages/mcp/node_modules`); o protocolo em si nunca foi exercitado por um cliente MCP no gate — só à mão.

## Evidência
```bash
$ grep -n "render\|mcp\|schema.json" scripts/release-check.js
233: "pacote npm inclui integrations/kamelon.json (fonte do 'kamelon render')"
# nada sobre schema, target mcp ou colisão

$ grep -n "mcp:" test/kamelon.test.js
# 2 testes: métricas de uso; nenhum com Client/StdioClientTransport

$ grep -n "for (const prefix of" -A1 scripts/release-check.js
  for (const prefix of ["dev/", "test/", ".github/", "scripts/"]) {   # falta "packages/"
```

## Opções de correção
- **A.** Checks no `release-check.js` (schema × config, `render --target all` sem conflito em diretório temp, `packages/` fora do tarball) + teste de protocolo com `Client`/`StdioClientTransport` (skip claro se o SDK não existir). *(recomendada)*
- **B.** Só adicionar o teste de cliente e deixar o resto para depois do MVP.

## Critério de aceite (observável)
O gate falha se `render --target all` colidir ou se `packages/` vazar no tarball; `npm test` executa `listTools` e uma chamada de ferramenta por um cliente MCP de verdade.
