# K-19 — Camada Documental e Core: centralizar o que já existe, medir antes de evoluir

- **Status:** corrigida — ciclo encerrado em 2026-12-25
- **Severidade:** alto
- **Arquivos:** `lib/core/documents/`, `bin/kamelon.js`, `dev/evolucao-MCP/`, `test/`
- **Origem:** análise da arquitetura proposta em `dev/evolucao-MCP/` (2026-12-20)

## Sintoma
Os documentos do Kamelon são interpretados por **cinco implementações independentes**: `check-docs` (linhas 573–760), `status` (1085–1130), `log rotate` (830–880) e `cycle archive` (781) leem os mesmos três arquivos com regex e splits próprios. Capacidade nova (auditoria, contexto, escrita) nasceria como um sexto parser.

Além disso, a arquitetura proposta nos documentos de `dev/evolucao-MCP/` assume TypeScript, contrato de tarefa em YAML e MCP como primeira entrega — três decisões que quebrariam projetos instalados ou a identidade zero-dependência do pacote.

## Evidência
```bash
$ rg -n "SESSION.md|PLAN.md|CONTEXT.md" bin/kamelon.js lib/*.js | wc -l
38

$ git show v0.7.0:bin/kamelon.js | wc -l
984     # base pública; HEAD local está em 1157 após a E27 (kamelon render)
```

## Causa (hipótese)
Cada comando cresceu lendo o documento que precisava, sem uma camada comum. A ausência de medição do problema tornou urgente "construir um motor novo" quando a maior parte do motor já existia.

## Impacto
- Cada formato novo de documento precisa ser ensinado a N comandos.
- Erros divergem entre comandos (um aceita, outro reprova).
- Sem baseline, não é possível provar que qualquer evolução melhorou algo.

## Opções de correção
- **A.** Extrair a Camada Documental como biblioteca interna, medindo antes (`kamelon report`) e sem mudar comportamento dos comandos.
- **B.** Construir o Core/MCP do zero conforme os documentos originais, em TypeScript, com contrato YAML.
- **C.** Manter os parsers duplicados e só adicionar `audit`/`context` como novos parsers.

Recomendação: **A**, com a ordem do roadmap registrado em `dev/evolucao-MCP/DECISOES.md`.

## Critério de aceite (observável)
Um único módulo `lib/core/documents/` alimenta `check-docs`, `status`, `log rotate` e `cycle archive`; os 50 testes existentes continuam verdes sem alteração de comportamento; `kamelon report` existe e foi rodado nos projetos reais antes da extração.

## Perguntas abertas
1. Quais documentos de `pingpong` e `kamelon-page` entram em `test/fixtures/` (copiados, sem caminho pessoal)?
2. Quando `docs/adr/` passa a ser contrato do motor (template + verificação)?
3. Como o `doctor` diagnostica campos ausentes em projetos legados sem reprovar?
4. Fechar E27b/E27c (K-18.1) antes de abrir a E1?

## Decisão
**2026-12-20 — aprovada a direção da análise.** Decisões fechadas em `dev/evolucao-MCP/DECISOES.md`:

| # | Decisão |
|---|---|
| D1 | Camada Documental é **extração** com section scanner, sem AST |
| D2 | JavaScript + JSDoc; TypeScript só como ferramenta de desenvolvimento |
| D3 | MCP em **pacote separado** com SDK oficial; core zero-dependência |
| D4 | `PLAN.md` mantém o formato atual, com campos opcionais (`Depende de` ≠ `Dependências permitidas`) |
| D5 | IDs legados posicionais preservados; ID novo é gravado e nunca recalculado |
| D6 | Aprovação humana exclusivamente pela CLI, com confirmação interativa |
| D7 | Auditoria Git antes do MCP; `PARTIAL` quando não há escopo declarado |
| D8 | `kamelon report` (baseline) antes da refatoração |
| D9 | Context Engine como comando antes de Tool |
| D10 | Contrato de compatibilidade: aditivo em v0.x; quebra em PLAN/SESSION = major |

**Marco do ciclo:** o Kamelon interpreta seus próprios documentos, conduz o trabalho e verifica o que realmente aconteceu sem depender de o agente lembrar das regras. **MCP não é o marco.**

Etapas: `E0` decisões (esta issue) → `E1` baseline → `E2` camada → `E3` auditoria → `E4` contexto → `E5` escrita/aprovação → `E6` MCP leitura → `E7` MCP escrita.

## Resultado (2026-12-25)
Ciclo concluído — E28 (decisões) → E29 (`report`) → E30 (Camada Documental) → E31 (`audit`) → E32 (`context`) → E33 (`step`) → E34 (`@kamelon/mcp` leitura) → E35 (MCP escrita avaliada e não implementada, opção C) → E36 (`dev:health` executável). O motor lê seus próprios documentos por um único módulo (`lib/core/documents/`), mede, audita, fatia contexto e registra prova/aprovação pela CLI. `kamelon report` rodou em `pingpong` (853 linhas) e `kamelon-page` (295 linhas) antes e depois da extração, sem divergência.
