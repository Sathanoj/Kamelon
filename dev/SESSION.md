# SESSION — Oficina do Motor Kamelon

**Estado Atual:** `DEV`
**Modo:** MOTOR_DEV
**Versão do Motor (package.json):** 0.8.2
**Último Commit Auditado:** main (HEAD)
**Última Ação:** **E41 (K-34)** entregue — **v0.8.2**: publicação congruente (tarball npm = tag `v0.8.2`).
**Prova:** `test` 91/0 (1 skip) · `validate` 45/0 · `release-check` 165/0 (173/0 com rede) · tag `v0.8.2`

---

## Backlog aberto

| ID | Título | Severidade | Status |
|---|---|---|---|
| K-28 | MCP: config gerada inválida e colide com o plugin do Claude | alto | corrigida (E37) |
| K-29 | MCP: adaptador não é instalável pelo usuário | alto | corrigida (E37) |
| K-30 | MCP: servidor não portável entre topologias + arestas de MVP | médio | corrigida (E37) |
| K-31 | MCP: documentação ausente (README/CHANGELOG) | médio | corrigida (E39) |
| K-32 | MCP: gate não cobre o adaptador; falta teste com cliente real | médio | corrigida (E38) |
| K-33 | Fechamento v0.8.0 (K-18 + K-19 + MCP MVP) | médio | corrigida (E40) |
| K-34 | Publicação congruente: tarball npm × tag (0.8.1) | baixo | corrigida (E41) |
| K-?? | (próximo ciclo) | — | — |
| K-20 | `kamelon report` v0 — baseline (E29) | médio | corrigida e arquivada |
| K-21 | Document Layer — extrair parsers (E30) | alto | corrigida e arquivada |
| K-22 | `kamelon audit` — escopo × Git (E31) | alto | corrigida e arquivada |
| K-23 | `kamelon context --for` (E32) | médio | corrigida e arquivada |
| K-24 | `step submit/approve/reject` (E33) | alto | corrigida e arquivada |
| K-25 | `@kamelon/mcp` leitura (E34) | médio | corrigida e arquivada |
| K-26 | MCP escrita `submit` (E35) | baixo | descartada e arquivada |
| K-27 | `dev:health` executável e índice verificado (E36) | médio | corrigida e arquivada |

**Corrigidas aguardando confirmação remota:** K-22 (CI × tag antiga), K-23 (ecossistema motor-dev).
**Arquivadas:** K-20, K-11, K-21 (v0.5.1) · K-18 (v0.8.0, E27).

## Log

- 2026-12-20 · Etapa 27 (K-18.1) [x] · validada — `render`, instaladores via gerador, ADR-009
- 2026-12-20 · Etapa 28 (K-19/E0) [x] · validada — decisões D1–D10 e roadmap E29–E35
- 2026-12-20 · Issues K-20 a K-26 criadas e indexadas · status `decidida`
- 2026-12-20 · Etapa 29 (K-20) [~] · entregue — `kamelon report` v0, baseline registrado (pingpong 853 linhas · kamelon-page 295 linhas)
- 2026-12-20 · Etapa 29 (K-20) [x] · validada
- 2026-12-20 · Etapa 30 (K-21) [~] · entregue — lib/core/documents/ com scanner + readers, 5 comandos refatorados, saída idêntica
- 2026-12-21 · Etapa 30 (K-21) [x] · validada — E31 liberada
- 2026-12-21 · Etapa 32 (K-23) [~] · entregue — kamelon context --for com RFs e ADRs
- 2026-12-21 · Etapa 32 (K-23) [x] · validada — E33 liberada
- 2026-12-22 · Etapa 33 (K-24) [~] · entregue — step submit/approve/reject com hash e conflito
- 2026-12-22 · Etapa 33 (K-24) [x] · validada — E34 liberada
- 2026-12-22 · Etapa 34 (K-25) [~] · entregue — @kamelon/mcp com 3 ferramentas, render target mcp
- 2026-12-22 · Etapa 34 (K-25) [x] · validada — E35 liberada
- 2026-12-23 · Etapa 36 (K-27) [~] · entregue — dev-health executável + índice de issues no gate
- 2026-12-23 · Etapa 36 (K-27) [x] · validada — E35 liberada
- 2026-12-23 · Etapa 35 (K-26) [~] · entregue — métricas do MCP; escrita não implementada (opção C)
- 2026-12-25 · Etapa 35 (K-26) [x] · validada — ciclo K-19 concluído
- 2026-12-25 · Varredura do MCP MVP — issues K-28 a K-33 abertas · status `aberta` · ADR-011 (v0.8.0)
- 2026-12-25 · K-28, K-29, K-30 decididas — ciclo MCP MVP iniciado (E37..E40)
- 2026-12-25 · E37 [~] · entregue — @kamelon/mcp público, config 2 clientes, render sem conflito, cliente MCP real smoke
- 2026-12-25 · E38 [~] · entregue — release-check valida schema × config, render sem conflito, leak packages/; teste MCP protocolo real
- 2026-12-25 · E38 [x] · validada — E39 liberada
- 2026-12-25 · E39 [~] · entregue — README com seção MCP, CHANGELOG 0.8.0
- 2026-12-25 · E40 [~] · entregue — bump v0.8.0, tag, gate 164/0
- 2026-12-25 · Correção pós-E40 [x] · validada — v0.8.1 alinhada, `release.yml` YAML válido, `@kamelonorg/mcp@0.1.1` (dep `kamelon ^0.8.0`, `loadMotor` via resolução do Node)
- 2026-12-25 · E41 (K-34) [~] · entregue — bump v0.8.2 (publicação congruente npm × tag), gate 165/0, tag local `v0.8.2`
