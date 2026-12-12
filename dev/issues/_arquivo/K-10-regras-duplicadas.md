# K-10 — Regras de qualidade duplicadas em 4 lugares

- **Status:** corrigida (2026-12-12 — evidência em K-26)
- **Severidade:** médio
- **Arquivos:** `AGENTS.md` §5, `.agents/protocols/03-planning/SKILL.md` (estados + anti-hedging), `.agents/protocols/04-execution/SKILL.md` (estados + anti-placeholder + dupla aprovação), `assets/PLAN.md`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
Os mesmos contratos aparecem copiados em pontos diferentes, com redações levemente distintas:
- lista de estados de etapa (`[ ]`, `[~]`, `[x]`) → protocolo 03 **e** 04 **e** template `PLAN.md`;
- dupla aprovação → `AGENTS.md` §5, protocolo 04 (Objetivo + Loop), template `SESSION.md`;
- anti-hedging → `AGENTS.md` §5 + protocolo 03 + protocolo 04.

## Evidência
`rg -n "Entrega pronta"` → 3 arquivos; `rg -n "Anti-Hedging|anti-hedging"` → 3 arquivos.
O protocolo 04 lista 6 contratos de qualidade implicitamente; o `AGENTS.md` numera 6 explicitamente — a numeração **não** corresponde.

## Causa
Cada endurecimento recente (commits "endurecer contratos…") foi aplicado no arquivo onde o problema apareceu, sem consolidar.

## Impacto
Divergência silenciosa: amanhã, mudar o significado de `[~]` num lugar cria dois comportamentos. Também infla tokens: o mesmo contrato é lido 3 vezes por sessão — exatamente o que o produto promete economizar.

## Opções
- **A.** Fonte única: `AGENTS.md` define os contratos (IDs: CQ-1..CQ-6); protocolos **referenciam** (`ver CQ-1`) em vez de reescrever.
- **B.** Fonte única em `.agents/contracts.md` incluída pelos protocolos (ninguém lê include automaticamente → pior).
- **C.** Deixar como está e adicionar teste de consistência que compara as listas (paliativo).

Recomendação: **A**. Protocolos ficam com 1 linha de referência + o que é específico do passo.

## Critério de aceite (observável)
1. Cada contrato tem **um** texto canônico; `rg` de uma frase-chave retorna 1 arquivo (fora dos templates).
2. Contagem de tokens do motor cai (medir `wc -w` antes/depois) sem perder regra.
3. `kamelon validate` falha se um protocolo citar `CQ-n` inexistente.

## Perguntas abertas
1. `AGENTS.md` é o lugar canônico, ou você prefere `.agents/CONTRACTS.md` (mais fácil de evoluir sem tocar no arquivo raiz)?
2. Aceita reescrever os 4 protocolos nessa consolidação (é uma edição grande em arquivos que a IA lê)?
3. Quer IDs (`CQ-1…`) ou nomes (`Dupla Aprovação`) como referência?

## Decisão
<!-- preencher -->
