# K-23 — `kamelon context --for <etapa>`: pacote fatiado em vez de leitura integral

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** médio
- **Arquivos:** `bin/kamelon.js`, `lib/core/context/` (novo), `test/kamelon.test.js`
- **Origem:** análise da arquitetura Core (2026-12-20) · etapa `E32`

## Sintoma
Para executar uma etapa, o agente lê os documentos inteiros. O protocolo 04 manda ler `CONTEXT.md`, `SESSION.md` e `PLAN.md`; numa oficina com 36 etapas isso significa carregar todo o histórico para executar uma única etapa.

## Evidência
```bash
$ wc -l dev/PLAN.md dev/CONTEXT.md dev/SESSION.md .agents/protocols/04-execution/SKILL.md
804 dev/PLAN.md
 56 dev/CONTEXT.md
 22 dev/SESSION.md
 74 .agents/protocols/04-execution/SKILL.md

$ rg -n "Leitura de Contexto" .agents/protocols/04-execution/SKILL.md
14:1. **Leitura de Contexto:** Leia `docs/CONTEXT.md`, `docs/SESSION.md` e `docs/PLAN.md`...
```

## Causa (hipótese)
Não existe recorte: a única forma de "ter contexto" era ler tudo. A seleção fica inteiramente a cargo do modelo, que varia entre execuções.

## Impacto
- Custo de contexto cresce com o histórico do projeto, não com a etapa.
- Dois modelos diferentes recebem recortes diferentes do mesmo projeto.

## Opções de correção
- **A.** `kamelon context --for <etapa>` imprime um pacote (etapa + requisitos citados + ADRs referenciados + estado). *(recomendada)*
- **B.** Tool MCP desde o início (depende do adaptador, que ainda não existe).
- **C.** Instruir o agente a recortar sozinho (já é o que acontece, e é o que falha).

## Critério de aceite (observável)
O pacote contém a etapa pedida, seus critérios, os requisitos citados e os ADRs referenciados; **exclui** etapas não relacionadas; o tamanho é medido e comparado ao baseline da `E29`. Não há teto rígido de linhas — suficiência e tamanho são medidos juntos (D9).

## Perguntas abertas
1. Formato: markdown pronto para colar no agente, ou JSON para consumo por script?
2. Quando a etapa cita `RF01`, o pacote traz a linha do BRD ou a seção inteira?
3. ADRs: o pacote segue `docs/adr/NNN-*.md` (convenção da oficina) — o motor precisa promovê-la a contrato antes (ver pendência 2 do `DECISOES.md`)?
4. Etapa sem referências explícitas: pacote mínimo (etapa + estado) ou aviso de que a rastreabilidade está incompleta?

## Decisão
**D9** — comando antes de Tool; sem meta rígida de tamanho. Etapa `E32`; depende da `E30`.
