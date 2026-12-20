# DECISOES — Arquitetura Core do Kamelon

**Ciclo:** K-19 (Camada Documental e Core)
**Versão do documento:** 1.0 — decisões fechadas
**Data:** 20 de dezembro de 2026
**Status:** aprovado; governa `Kamelon_Arquitetura_Mestre_Proposta.md` e `DOCUMENT_LAYER_SPEC.md` onde houver conflito.
**Base analisada:** `v0.7.0` (tag) + E27 (`kamelon render`) no HEAD local.

> Este documento **não descreve uma arquitetura nova**. Ele registra o que foi decidido sobre a arquitetura proposta nos dois documentos acima, para que a implementação não reabra as mesmas perguntas.

---

## 0. Tese do ciclo

O Kamelon **já interpreta seus próprios documentos**. `check-docs`, `status`, `log rotate` e `cycle archive` leem `SESSION.md`, `PLAN.md` e `CONTEXT.md` com parsers próprios — 38 referências aos três arquivos, cinco implementações de leitura independentes.

O trabalho deste ciclo, portanto, não é *construir um motor novo*: é **centralizar o que já existe, medir o que já acontece e só então acrescentar capacidade**.

Consequência direta: o marco do ciclo **não** é "ter um MCP funcionando". É:

> O Kamelon consegue interpretar seus próprios documentos, conduzir o trabalho e verificar o que realmente aconteceu sem depender de o agente lembrar de todas as regras?

---

## 1. Decisões

### D1 — A Camada Documental é extração, não greenfield

**Decisão:** o primeiro incremento é um **section scanner** orientado ao formato atual (cabeçalhos, blocos `### `, campos `- **Campo:** valor`, `## Log`, posições de linha). Nada de AST Markdown genérico, nada de biblioteca de parsing.

**Porquê:** os formatos são regulares por contrato. Um AST (próprio ou via `remark`) resolve um problema que o projeto não tem, e o parser já existe em forma ad-hoc dentro de `bin/kamelon.js`.

**Consequência:** `lib/core/documents/` nasce com ~150–250 linhas e 0 dependências. AST só entra se aparecer necessidade medida — e aí como decisão própria.

**O que não fazemos:** não reescrevemos os documentos para caber no parser; o parser se adapta aos documentos.

---

### D2 — JavaScript + JSDoc; TypeScript só como ferramenta de desenvolvimento

**Decisão:** o pacote publicado continua JavaScript puro, sem build, `engines.node >= 18`. Tipagem por `// @ts-check` + `@typedef`. `typescript` entra em `devDependencies` com `checkJs`, `allowJs`, `noEmit`.

**Porquê:** type stripping nativo exige Node ≥22.6 — bumpar engines seria uma quebra de contrato com projetos instalados em troca de nada que o usuário final veja. E build step muda a distribuição, o release e o `files[]`.

**Consequência:** `tsc --noEmit` passa a fazer parte do gate (`npm run check`), mas nunca do pacote.

**Nota:** os exemplos em TypeScript do `DOCUMENT_LAYER_SPEC.md` descrevem **formas de dados**, não a linguagem de implementação.

---

### D3 — MCP é pacote separado com o SDK oficial

**Decisão:** `lib/core/` permanece zero-dependência. O adaptador MCP nasce como pacote separado (`@kamelon/mcp`) usando o SDK oficial.

**Porquê:** a especificação MCP evoluiu (modelo stateless, capacidades em `_meta`, formatos de resposta) — implementar JSON-RPC artesanalmente significaria manter compatibilidade de protocolo à mão, contra um alvo que se move. Três dependências no adaptador não ameaçam a leveza do motor principal; o que ameaça é dependência no core.

**Consequência:** quem quer MCP instala o adaptador. O motor continua instalável, auditável e testável sem ele.

**O que não fazemos:** não expomos aprovação como Tool (ver D6); não implementamos protocolo à mão como primeira opção.

---

### D4 — `PLAN.md` mantém o formato atual e ganha campos opcionais

**Decisão:** o bloco continua `### Etapa N: título` + bullets. Campos novos são **opcionais** e aditivos:

```markdown
### Etapa 1: Criar autenticação
- **Status:** `[ ] Pendente`
- **Objetivo:** Implementar autenticação.
- **Arquivos permitidos:**
  - src/auth/login.js
  - src/auth/session.js
- **Requisitos relacionados:**
  - RF01
- **Depende de:** Etapa 2
- **Dependências permitidas:**
  - bcrypt
- **Critérios de aceitação:**
  - Permitir autenticação.
  - Validar credenciais.
```

**Semântica fixada:** `Depende de` = relação **entre etapas**; `Dependências permitidas` = **software/bibliotecas**. Nunca misturar as duas.

**Porquê:** YAML por etapa quebraria todo projeto instalado, as 23 verificações do `check-docs` e as fixtures — e repetiria o erro da K-27 (template nasce reprovando).

**Consequência:** etapa sem os campos novos continua válida. Os campos novos habilitam auditoria e contexto; a ausência deles rebaixa a verificação para `PARTIAL` (D7), não para falha.

---

### D5 — IDs: legado posicional preservado, ID novo é persistido

**Decisão:**
1. Etapas antigas continuam identificadas por posição (`Etapa 3`).
2. Etapas novas **podem** receber ID explícito.
3. ID gerado automaticamente (slug) é **gravado no documento** e nunca recalculado porque o título mudou.

**Porquê:** o problema real é que "Etapa 3" muda de identidade quando o plano é reordenado. Mas derivar ID do título só troca um problema por outro: renomear "Criar autenticação" para "Implementar autenticação" mudaria o ID justamente quando se quer preservar a identidade.

**Consequência:** sem migração retroativa. Validação referencial só ocorre quando o ID é explícito.

---

### D6 — Aprovação humana é exclusiva da CLI

**Decisão:** `kamelon step approve <etapa>` é o único caminho que registra aprovação. Grava horário, etapa, hash do bloco de prova, `git HEAD` e origem. Exige **confirmação interativa** no terminal. Aprovação **não** é exposta como Tool MCP; o MCP apenas solicita e recebe `NEEDS_APPROVAL`.

**Porquê:** `approved: true` vindo do agente não vale nada. E, honestamente, um agente com acesso irrestrito ao terminal pode executar a CLI — então isto **não é barreira de segurança**, é trilha de auditoria e caminho único de escrita. A confirmação interativa existe para impedir aprovação acidental ou automatizada por engano, não para deter má-fé.

**Consequência:** os protocolos deixam de instruir o agente a editar `SESSION.md` à mão. Escrita de estado passa a ser operação semântica (D8).

---

### D7 — Auditoria Git vem antes do MCP, e admite `PARTIAL`

**Decisão:** `kamelon audit` compara o estado atual com uma **fotografia Git registrada no início da etapa** (não apenas `git diff --name-only`). Considera staged, unstaged, não rastreados, deletados e renomeações. Alterações pré-existentes à etapa são separadas das produzidas durante ela.

Quando a etapa não declara `Arquivos permitidos`:

```json
{ "status": "PARTIAL", "scope_validation": "NOT_AVAILABLE", "reason": "A etapa não declara arquivos permitidos." }
```

**Porquê:** o MCP não intercepta escrita de arquivo (§14.7 dos documentos). A auditoria é o único mecanismo que **verifica o que realmente aconteceu**, funciona com qualquer agente — inclusive os que não falam MCP — e custa zero dependência. É também a menor entrega que prova a tese do ciclo.

**Consequência:** nunca reportar "aprovado" quando faltam dados para validar. `PARTIAL` é resposta legítima.

---

### D8 — Baseline antes da refatoração

**Decisão:** `kamelon report` (v0) é implementado **antes** da extração da Camada Documental.

**Porquê:** sem fotografia do estado atual não é possível afirmar que a refatoração melhorou nada. É a mesma disciplina do ADR-008 (markdown vs SQLite decidido por medição de gzip).

**Consequência:** o relatório é terminal simples, só contagens sobre documentos existentes. Linhas e caracteres são **estimativas**, não tokens — o tokenizador varia por modelo e não será simulado.

---

### D9 — Context Engine começa como comando

**Decisão:** `kamelon context --for <etapa>` antes de qualquer Tool. Sem meta rígida de tamanho.

**Porquê:** comando é testável sem MCP, comparável com os documentos originais e custa zero tokens quando não usado. E um pacote de 70 linhas que omite uma restrição importante é pior que um de 150 linhas completo — a métrica é **suficiência + tamanho**, medida em projeto real, não um teto arbitrário.

**Consequência:** vira Tool só se a métrica de uso da E6 justificar.

---

### D10 — Contrato de compatibilidade

| Tipo de mudança | Comportamento |
|---|---|
| Campo novo opcional | Compatibilidade mantida |
| Campo desconhecido no documento | Ignorar, com aviso quando seguro |
| Metadado novo ausente em projeto legado | Aviso; nunca reprovar |
| Mudança incompatível em `PLAN.md`/`SESSION.md` | Versão **major** |
| Migração de documentos | Explícita, com diagnóstico e revisão |

**Invariante:** os contratos **CQ-1 a CQ-6 continuam obrigatórios**. Campos novos são opcionais; as exigências de qualidade existentes não viram aviso.

---

## 2. Roadmap do ciclo

Cada etapa entrega algo utilizável **sozinha**. O Kamelon fica melhor mesmo que o ciclo pare na E3.

| Etapa | Entrega | Você verá | Depende de |
|---|---|---|---|
| **E0** | Este documento + revisão dos dois documentos arquiteturais + fixtures reais | decisões fechadas; nenhuma linha de código de produto | — |
| **E1** | `kamelon report` v0 (baseline) | tabela com etapas, provas, placeholders, referências e tamanho dos docs dos projetos reais | E0 |
| **E2** | `lib/core/documents/` — scanner + leitores; `bin` vira dispatcher | 50 testes verdes sem alteração de comportamento; `bin/kamelon.js` encolhe | E1 |
| **E3** | `kamelon audit` (fotografia Git × escopo) | lista de arquivos fora do escopo, com `PARTIAL` quando não há escopo declarado | E2 |
| **E4** | `kamelon context --for <etapa>` | pacote de contexto com etapa, requisitos e ADRs citados; números comparados ao baseline | E2 |
| **E5** | `step submit/approve/reject` — hash otimista, escrita atômica, conflito detectado | `[x]` só com aprovação registrada na CLI | E3 |
| **E6** | `@kamelon/mcp` leitura (`status`, `step`, `context`) + `render --target mcp` | agente consulta estado sem ler quatro arquivos | E4, E5 |
| **E7** | MCP escrita (`submit`) | só depois de medir uso real das ferramentas de leitura | E6 |

**Ordem inegociável:** baseline → refatoração → auditoria → contexto → escrita → MCP. A inversão em relação aos documentos originais é intencional.

---

## 3. Fora de escopo da v1

MAP.md · cache/índice · watcher de filesystem · AST por linguagem · embeddings · Token Budgeter · GUI · transporte MCP remoto · modo time · i18n · YAML no `PLAN.md` · migração de Markdown para banco · aprovação como Tool MCP.

---

## 4. Emendas aplicadas aos documentos

- `Kamelon_Arquitetura_Mestre_Proposta.md`: nota de decisões no topo; §21 (plano de evolução) marcado como superado pelo roadmap acima; §20 (TS) remetido à D2.
- `DOCUMENT_LAYER_SPEC.md`: nota de decisões no topo; §1/§2 deixam de afirmar TypeScript como linguagem de implementação; §11.5 (biblioteca de parsing) remetida à D1; §8 (termo "Scope Guard" indefinido) corrigido; referência a `MASTER_ARCHITECTURE.md` corrigida para o nome real; §22 (plano incremental) remetido ao roadmap acima.

---

## 5. Pendências abertas (não bloqueiam a E0)

1. **Fixtures reais:** quais documentos de `pingpong` e `kamelon-page` entram em `test/fixtures/` — copiados, sem caminho pessoal e sem dado de cliente.
2. **`docs/adr/` no produto:** hoje é convenção da oficina. Promover a contrato do motor exige template e verificação própria.
3. **Migração de projetos instalados:** quando o `PLAN.md` ganhar campos novos, o `doctor` precisa de um diagnóstico que diga o que está ausente — sem reprovar.
4. **E27 (K-18.1):** fechar `E27b` (install.sh/ps1) e `E27c` antes de abrir a E1, para não haver dois ciclos escrevendo em `bin/kamelon.js` ao mesmo tempo.
