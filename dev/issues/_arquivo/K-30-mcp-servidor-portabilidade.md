# K-30 — MCP: servidor não é portável entre topologias e tem arestas de MVP

- **Status:** em execução
- **Severidade:** médio
- **Arquivos:** `packages/mcp/server.js`, `packages/mcp/metrics.js`, `bin/kamelon.js`, `integrations/kamelon.json`
- **Origem:** varredura do MVP MCP (2026-12-25) · release `v0.8.0`

## Sintoma
O servidor funciona com `--motor`/`--docs` absolutos (testado com cliente MCP real), mas:
1. a config gerada grava **caminho absoluto da máquina** → mover o projeto quebra;
2. `resolveDirs` assume motor numa subpasta `Kamelon/`; no Modo A (embutido) e sem `--docs` o default (`motorDir/docs`) aponta para o lugar errado;
3. `loadMotor` exige `lib/core/audit`, `lib/core/context`, `lib/core/step` sem usá-los (só `documents` é usado) — motor mais antigo falha com erro genérico;
4. as ferramentas já se chamam `kamelon_status|context|report` e o servidor se chama `kamelon` → no OpenCode o nome vira `kamelon_kamelon_status` (prefixo duplo);
5. `metrics.js` grava `.usage.jsonl` dentro do pacote (se instalado por npm/global pode ser read-only).

## Evidência
```bash
$ node bin/kamelon.js render --target mcp --out /tmp/x >/dev/null; grep -A4 args /tmp/x/.../plugin.json
  "args": ["Kamelon/packages/mcp/server.js", "--motor", "/tmp/x/Kamelon", "--docs", "/tmp/x/docs"]

$ grep -n "resolveDirs" -A5 packages/mcp/server.js
  const wsRoot = motorDir.endsWith("/Kamelon") ? motorDir.replace(/\/Kamelon$/, "") : motorDir;
  return { wsRoot, docsDir: wsRoot + "/docs" };

$ grep -n "req(" packages/mcp/server.js
  req("./lib/core/documents"); req("./lib/core/audit"); req("./lib/core/context"); req("./lib/core/step");
  # audit/context/step nunca aparecem no corpo do handler
```

Funciona hoje (smoke com o cliente SDK oficial):
```
$ node --input-type=module -e '<Client + StdioClientTransport>...'
tools: kamelon_status, kamelon_context, kamelon_report
status ok: true | **Fase:** EXECUTION
```

## Opções de correção
- **A.** Resolver o motor pelo pacote `kamelon` (via dependência, ver K-29), aceitar `--docs` só quando fugir do default, carregar apenas `documents`, renomear Tools para `status|context|report` (o cliente prefixa com o nome do servidor) e mover métricas para caminho do usuário/env. *(recomendada)*
- **B.** Manter flags e só trocar paths absolutos por relativos ao `cwd`, documentando as duas topologias.

## Decisão (2026-12-25)
- Tools renomeadas para `status`, `context`, `report` (sem prefixo `kamelon_`; o cliente prefixa com o nome do servidor).
- `metrics.js` grava para `KAMELON_MCP_USAGE` (ou STDER em 2ª opção).
- `loadMotor` carrega só `documents` (remove audit/context/step que nunca são usados).

## Critério de aceite (observável)
Projeto em Modo A e Modo B funcionam sem flag nenhuma (ou só `--docs` quando não-padrão); nomes de tool sem prefixo duplo; erro claro quando o motor instalado é anterior à Camada Documental; teste com cliente MCP real no gate.
