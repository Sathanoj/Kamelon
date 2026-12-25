# K-31 — MCP: documentação ausente (README/CHANGELOG)

- **Status:** aberta
- **Severidade:** médio
- **Arquivos:** `README.md`, `CHANGELOG.md`
- **Origem:** varredura do MVP MCP (2026-12-25) · release `v0.8.0`

## Sintoma
O MCP não existe para quem lê a documentação: nenhuma menção a "mcp" no README; o comando `render` é documentado sem o target `mcp`; o CHANGELOG não tem a seção 0.8.0 (nem K-18 `render`, nem K-19).

## Evidência
```bash
$ grep -rn -i "mcp" README.md CHANGELOG.md
# nenhuma linha

$ grep -n "render" README.md
116: | `kamelon render [--target t]` | gera integrações (OpenCode, Claude, VS Code, GitHub) a partir de `integrations/kamelon.json` |
# falta 'mcp'

$ grep -n "0\.8\.0" CHANGELOG.md
# vazio — última seção é [0.7.0]
```

## Opções de correção
- **A.** Seção "MCP" no README (o que é, como ativar em cada cliente, exemplo de pergunta que o agente faz) + `render` com `mcp` + entrada 0.8.0 no CHANGELOG. *(recomendada)*
- **B.** Só CHANGELOG até a K-29 definir o passo de instalação.

## Critério de aceite (observável)
README documenta target `mcp` e como um cliente real conecta; `release-check` continua verde; CHANGELOG com `## [0.8.0]` cobrindo K-18, K-19 e MCP.
