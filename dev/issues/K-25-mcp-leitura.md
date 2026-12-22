# K-25 — `@kamelon/mcp` leitura: estado e contexto sem ler quatro arquivos

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** médio
- **Arquivos:** `packages/mcp/` (novo pacote), `integrations/kamelon.json`, `lib/install.js`, `test/kamelon.test.js`, `scripts/release-check.js`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E34`

## Sintoma
Para saber o estado do projeto, o agente lê `CONTEXT.md`, `SESSION.md` e `PLAN.md` inteiros. Não existe interface de consulta: toda leitura é leitura total, e cada modelo decide sozinho o que extrair.

## Evidência
```bash
$ rg -n -i "\bmcp\b" package.json lib/ bin/
# nenhuma ocorrência: o motor não fala MCP e não há adaptador

$ node -e "console.log(require('./package.json').files)"
[ 'bin/', 'lib/', 'integrations/', 'AGENTS.md', ... ]   # nenhum pacote separado

$ node bin/kamelon.js render --dry-run --target all
# targets existentes: opencode, claude, vscode, github — nenhum 'mcp'
```

## Causa (hipótese)
A entrega anterior nunca precisou de protocolo: bastava o agente ler arquivos. O MCP foi tratado como objetivo do ciclo, não como consequência de uma medição — o que a D3/D9 corrigem.

## Impacto
- Custo de contexto por etapa cresce com o histórico do projeto.
- Ferramentas de terceiros (Claude Desktop, IDEs com MCP) não conseguem consultar o Kamelon.
- Sem leitura via protocolo, a E35 (escrita) nasceria sem medir se o protocolo é sequer usado.

## Opções de correção
- **A.** Pacote separado `@kamelon/mcp` com SDK oficial, expondo `status`, `step` e `context` em modo leitura; `render --target mcp` gera a configuração. *(recomendada — D3)*
- **B.** Implementar JSON-RPC à mão dentro do pacote principal (protocolo móvel mantido à mão; quebra a zero-dependência do core).
- **C.** Não fazer MCP: só `kamelon context`/`status` na CLI (perde a integração com IDEs, mas não bloqueia nada).

## Critério de aceite (observável)
Um cliente MCP conectado ao adaptador consulta o estado de um projeto real e recebe etapa ativa, status e pacote de contexto **sem ler os quatro arquivos**, com o mesmo conteúdo que `kamelon status` e `kamelon context` imprimem. O motor principal continua instalável e testável **sem** o pacote MCP instalado; `npm run release-check` garante que o adaptador não entra no tarball do motor.

## Perguntas abertas
1. Monorepo (`packages/mcp/`) ou repositório separado? (afeta `files[]`, CI e versionamento independente)
2. `context` como Tool já na E6, ou só depois de medir o uso das ferramentas de leitura? (D9 condiciona a Tool à métrica)
3. `render --target mcp` escreve onde — `.mcp.json`, `opencode.json`, ambos?
4. O adaptador declara a versão do motor que suporta? Como falha quando o motor instalado é antigo (D10)?
5. Ferramenta de leitura precisa de confirmação, ou leitura é sempre livre? (D6 só restringe aprovação)

## Decisão
**D3** + **D9** + **D6** — MCP em pacote separado, leitura antes de escrita, aprovação nunca como Tool. Etapa `E34`; depende da `E32` (contexto) e da `E33` (escrita/aprovação). O ciclo **não** se encerra aqui: o marco é o motor interpretar seus próprios documentos, não ter MCP.
