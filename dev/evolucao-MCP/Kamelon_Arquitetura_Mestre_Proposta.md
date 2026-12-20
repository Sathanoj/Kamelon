# Kamelon — Arquitetura Mestre

**Identidade:** Spec Scaffold adaptativo  
**Documento:** Especificação arquitetural e diretrizes de evolução  
**Versão do documento:** 1.0 — proposta consolidada  
**Data:** 20 de dezembro de 2026  
**Status:** Direção arquitetural proposta; não representa uma implementação concluída.

> **O Kamelon fornece a estrutura. O usuário conduz o desenvolvimento. A IA potencializa a execução.**

> **Nota de decisões (2026-12-20).** As decisões tomadas sobre esta proposta estão em [`DECISOES.md`](./DECISOES.md). Onde houver conflito, o `DECISOES.md` prevalece. Três pontos já revisados aqui:
> - **Linguagem:** JavaScript + JSDoc; TypeScript apenas como ferramenta de desenvolvimento (D2). O §20 abaixo continua válido no espírito, mas a decisão é a D2.
> - **MCP:** adaptador em **pacote separado** com o SDK oficial; o Core permanece zero-dependência (D3).
> - **Ordem de implementação:** o §21 está **superado** pelo roadmap da §2 do `DECISOES.md` — baseline antes da refatoração, auditoria Git antes do MCP, MCP por último.

---

## 0. Como ler este documento

Este documento consolida a identidade, o modelo funcional e a arquitetura pretendida para o Kamelon. Ele deve orientar as próximas decisões de produto e implementação, sem transformar cada ideia apresentada em requisito imediato.

Para distinguir o que já existe do que ainda será desenvolvido, são utilizados três marcadores:

- **[BASE ATUAL]** — capacidade ou princípio já presente no projeto existente.
- **[EVOLUÇÃO PROPOSTA]** — direção arquitetural recomendada para evoluir a base atual.
- **[FUTURO]** — possibilidade que só deve ser implementada quando houver necessidade demonstrada.

A proposta parte da versão pública 0.7.0 e de sua estrutura atual. Não propõe reescrever o Kamelon do zero, substituir suas Skills ou descartar os projetos que já foram construídos com ele.

### 0.1. Objetivo do documento

Definir:

1. O que é o Kamelon e quais princípios devem permanecer estáveis.
2. Como ele se adapta a projetos novos e existentes.
3. Como conduz o processo de engenharia e mantém a participação humana.
4. Quais responsabilidades pertencem ao Kamelon Core e quais pertencem ao agente.
5. Como CLI, MCP, protocolos e Skills se relacionam.
6. Como evoluir a arquitetura sem introduzir complexidade antes da necessidade.
7. Como validar que as novas capacidades realmente melhoram o desenvolvimento.

---

# PARTE I — IDENTIDADE E FILOSOFIA

## 1. O que é o Kamelon

O **Kamelon é um Spec Scaffold adaptativo para desenvolvimento de software assistido por agentes de IA**.

Ele fornece uma estrutura de trabalho que transforma objetivos em especificações, organiza o conhecimento do projeto, conduz etapas de engenharia e mantém a continuidade entre sessões, tarefas e diferentes agentes.

O Kamelon não é apenas:

- Um catálogo de Skills.
- Um conjunto de prompts.
- Um gerenciador de tarefas.
- Um plugin para um editor específico.
- Um servidor MCP isolado.
- Um sistema que tenta substituir o raciocínio do agente.
- Uma metodologia rígida que obriga todo projeto a seguir exatamente o mesmo caminho.

Esses elementos podem fazer parte de sua implementação, mas nenhum deles, sozinho, define o produto.

O Kamelon fornece a estrutura necessária para que o desenvolvimento aconteça de maneira direcionada, organizada, verificável e adaptável ao contexto do projeto.

## 2. O significado de Spec Scaffold

Um scaffold fornece uma estrutura inicial e mecanismos de organização sem determinar antecipadamente todo o conteúdo que será produzido.

No Kamelon, essa estrutura inclui:

- Um processo de desenvolvimento reconhecível.
- Artefatos documentais com responsabilidades definidas.
- Regras de qualidade e critérios verificáveis.
- Um estado que representa o momento atual do projeto.
- Etapas e tarefas que organizam o trabalho.
- Protocolos que orientam o agente.
- Capacidades que podem ser ativadas conforme a necessidade.
- Pontos de participação e aprovação humana.

O Kamelon é adaptativo porque a estrutura deve se ajustar ao objetivo e à realidade do projeto. Um software novo não possui as mesmas necessidades de um sistema legado; uma correção pequena não exige necessariamente o mesmo processo de uma expansão arquitetural.

**Adaptar-se não significa abandonar os princípios do Kamelon.** Significa selecionar o processo, os documentos, o nível de detalhamento e os mecanismos adequados sem impor etapas artificiais.

## 3. Problema que o Kamelon resolve

O desenvolvimento com agentes de IA pode acelerar a implementação, mas também pode gerar problemas:

- O agente começa a codificar sem compreender suficientemente o problema.
- Requisitos e decisões se perdem entre sessões.
- O plano aprovado deixa de corresponder ao que está sendo implementado.
- O agente altera arquivos ou áreas que não pertencem à tarefa atual.
- Mudanças solicitadas no meio do trabalho não são incorporadas de maneira consistente.
- A qualidade da execução varia muito entre modelos e agentes.
- O usuário passa a reagir a resultados gerados em vez de conduzir conscientemente o desenvolvimento.
- Contexto desnecessário aumenta o custo e dificulta a recuperação das informações importantes.

O Kamelon procura reduzir esses problemas estruturando o processo de engenharia e mantendo as informações importantes fora da memória transitória do modelo.

Ele não elimina alucinações nem garante que qualquer modelo produzirá código correto. Sua função é reduzir ambiguidades, externalizar decisões, orientar o trabalho, verificar resultados e tornar divergências visíveis antes que se acumulem.

## 4. Princípios fundamentais

### 4.1. O usuário define o destino

O usuário apresenta o objetivo, estabelece prioridades e pode alterar o rumo do projeto. O Kamelon não deve transformar o fluxo em uma sequência inflexível que impeça mudanças legítimas.

### 4.2. O Kamelon conduz o processo

O Kamelon organiza o trabalho, informa o estado, identifica a próxima atividade, preserva decisões e verifica as condições de avanço. A continuidade do processo não pode depender apenas da lembrança do agente.

### 4.3. A IA potencializa a execução

O agente interpreta, investiga, propõe alternativas, planeja, escreve código, executa testes e explica resultados. Ele utiliza a estrutura do Kamelon, mas não é a fonte de verdade do estado do projeto.

### 4.4. Especificação antes da implementação

O desenvolvimento deve partir de requisitos, decisões e critérios de aceitação suficientes para a tarefa. O nível de especificação deve ser proporcional ao risco e à complexidade; não se deve produzir documentação extensa sem valor prático.

### 4.5. Estado e decisões precisam sobreviver às sessões

Informações essenciais devem estar registradas em artefatos persistentes. A continuidade não deve depender exclusivamente do histórico da conversa ou da memória do modelo.

### 4.6. Regras verificáveis sempre que possível

Restrições, contratos, estados e critérios objetivos devem ser validados por código quando isso for viável. Instruções em texto continuam necessárias, mas não devem ser confundidas com bloqueios técnicos.

### 4.7. O desenvolvedor continua participando da engenharia

O usuário pode delegar tarefas, mas deve ter condições de compreender as decisões importantes, acompanhar as mudanças, questionar alternativas e validar entregas. O Kamelon não deve reduzir o usuário a alguém que apenas solicita funcionalidades e aceita resultados.

### 4.8. Portabilidade

O processo e os artefatos não devem depender de um único modelo, fornecedor, editor ou cliente de IA. Integrações específicas podem existir, mas não devem conter a lógica principal do produto.

### 4.9. Simplicidade antes de automação

Uma funcionalidade só deve ser adicionada quando resolver um problema recorrente ou tornar uma responsabilidade existente mais confiável. Quantidade de ferramentas, módulos ou automações não é medida de qualidade.

---

## 5. Modelo mental: o carro Kamelon

A analogia do carro representa a separação entre direção, estrutura e assistência inteligente.

| Elemento | Representação | Responsabilidade |
|---|---|---|
| Desenvolvedor/usuário | Motorista | Define o destino, toma decisões, escolhe prioridades e pode mudar de direção. |
| Kamelon | Mecânica e estrutura do veículo | Organiza o funcionamento, mantém o estado, oferece instrumentos, estabelece limites e conduz o processo. |
| Agente de IA | Sistema inteligente de assistência | Interpreta situações, sugere soluções e executa operações para facilitar o percurso. |

A analogia não significa que o agente seja passivo ou que o Kamelon saiba desenvolver sozinho. O agente continua exercendo raciocínio e iniciativa técnica. A distinção central é que a estrutura do projeto não deve desaparecer quando a conversa termina ou quando o modelo é substituído.

O mesmo Kamelon deve poder trabalhar com agentes diferentes mantendo os documentos, as decisões, as tarefas e o processo.

---

# PARTE II — MODELO FUNCIONAL

## 6. Adaptação ao tipo de projeto

O Kamelon deve reconhecer o cenário antes de selecionar o fluxo de trabalho.

### 6.1. Projeto novo

O trabalho começa pela compreensão do objetivo e do problema. O Kamelon prepara os artefatos necessários, conduz a análise, ajuda a produzir requisitos e decisões técnicas, organiza o planejamento e acompanha a implementação.

### 6.2. Projeto existente

O trabalho começa pelo reconhecimento do ambiente. O Kamelon identifica a estrutura, a stack, os documentos existentes, os pontos relevantes e as convenções do projeto antes de propor alterações. O reconhecimento inicial deve ser predominantemente de leitura e não deve modificar código sem autorização.

### 6.3. Manutenção, correção ou expansão

O Kamelon não precisa reiniciar todo o processo. Deve entender o estado atual, localizar os documentos relacionados à mudança, avaliar seu impacto e criar ou atualizar apenas os artefatos necessários.

### 6.4. Projeto em evolução contínua

O Kamelon deve permitir ciclos sucessivos de desenvolvimento. Uma entrega concluída pode dar origem a uma nova análise ou a um novo plano, preservando os ciclos anteriores e suas decisões.

### 6.5. Princípio de adaptação

A classificação do projeto pode ser sugerida pelo Kamelon a partir da estrutura existente, mas decisões ambíguas devem ser confirmadas pelo usuário. A automação não deve inventar requisitos nem presumir autorização para mudanças.

---

## 7. Processo de engenharia

[BASE ATUAL] O Kamelon já organiza o processo em quatro fases principais: Setup, Analysis, Planning e Execution. Essa estrutura deve ser preservada como base reconhecível.

A adaptação deve ocorrer dentro das fases, por meio de tarefas, retornos e critérios proporcionais ao projeto. Não é necessário adicionar uma quinta fase obrigatória apenas para representar revisão: verificação e revisão fazem parte dos critérios de conclusão e dos portões de cada etapa.

### 7.1. Fase 01 — Setup

**Objetivo:** reconhecer o ambiente e preparar a estrutura de trabalho.

Responsabilidades:

- Localizar o motor Kamelon e determinar o workspace root.
- Identificar se o projeto é novo ou existente.
- Reconhecer a topologia da instalação.
- Verificar documentos e artefatos existentes.
- Identificar tecnologias e convenções relevantes.
- Preparar ou atualizar a estrutura documental, com autorização.
- Definir o contexto inicial do projeto.

Resultados possíveis:

- Projeto reconhecido.
- Estrutura documental preparada.
- Contexto inicial registrado.
- Lacunas identificadas para a análise.

### 7.2. Fase 02 — Analysis

**Objetivo:** compreender o que deve ser desenvolvido ou alterado.

Responsabilidades:

- Entrevistar o usuário de forma adaptativa.
- Entender o problema e os resultados desejados.
- Identificar requisitos funcionais e não funcionais.
- Registrar regras de negócio.
- Identificar restrições técnicas e de produto.
- Investigar o sistema existente quando aplicável.
- Explicitar dúvidas, riscos e decisões pendentes.
- Produzir ou atualizar a especificação.

Artefatos centrais:

- `BRD.md` — necessidades, objetivos e regras de negócio.
- `TRD.md` — requisitos técnicos, arquitetura, restrições e decisões.

A análise deve evitar dois extremos: começar a implementação antes de compreender o problema e produzir documentação excessiva sem relação com a entrega pretendida.

### 7.3. Fase 03 — Planning

**Objetivo:** transformar a especificação aprovada em trabalho executável e verificável.

Responsabilidades:

- Decompor requisitos em etapas e tarefas.
- Definir dependências e ordem de execução.
- Identificar arquivos e áreas prováveis de alteração.
- Definir resultados visíveis ou verificáveis.
- Estabelecer critérios de aceitação.
- Definir testes e evidências esperadas.
- Identificar riscos e pontos que exigem aprovação.

Artefato central:

- `PLAN.md` — etapas, tarefas, dependências, estados e critérios de conclusão.

O planejamento não deve ser uma lista vaga de atividades. Cada unidade de trabalho precisa deixar claro o que será entregue e como será avaliada.

### 7.4. Fase 04 — Execution

**Objetivo:** implementar o trabalho aprovado preservando o alinhamento com a especificação e o plano.

Responsabilidades:

1. Recuperar a tarefa ativa e seu contrato.
2. Carregar somente o contexto necessário.
3. Verificar restrições e dependências.
4. Propor ou confirmar a abordagem quando a decisão for relevante.
5. Validar as ações propostas.
6. Implementar uma unidade de trabalho por vez, conforme o protocolo atual.
7. Executar verificações adequadas.
8. Registrar arquivos alterados, resultados e evidências.
9. Apresentar a entrega ao usuário.
10. Aguardar validação humana quando exigida.

A etapa não deve ser considerada concluída apenas porque o agente afirma que terminou. Deve existir evidência de verificação e confirmação humana conforme os contratos de qualidade.

### 7.5. Retornos e mudanças de direção

O processo é estruturado, mas não precisa ser rigidamente linear.

Se surgir uma mudança de escopo durante a execução, o Kamelon deve:

1. Identificar que a solicitação altera requisitos, arquitetura, prioridade ou critérios aprovados.
2. Explicar o impacto conhecido.
3. Perguntar ao usuário como deseja proceder quando a intenção não estiver clara.
4. Retornar à análise ou ao planejamento na extensão necessária.
5. Atualizar os artefatos afetados.
6. Preservar a versão anterior e o histórico da mudança.
7. Retomar a execução somente com o novo direcionamento definido.

O usuário pode redirecionar o projeto em qualquer fase. O Kamelon deve tornar as consequências explícitas, não impedir a mudança.

---

## 8. Artefatos e organização do conhecimento

### 8.1. Artefatos principais

| Artefato | Função | Situação na arquitetura |
|---|---|---|
| `AGENTS.md` | Ponto de entrada, regras centrais e roteamento do agente | [BASE ATUAL] |
| `.agents/protocols/` | Instruções operacionais das fases | [BASE ATUAL] |
| `.agents/skills/` | Capacidades opcionais acionadas sob demanda | [BASE ATUAL] |
| `docs/SESSION.md` | Estado legível da sessão, etapa atual e registro operacional | [BASE ATUAL] |
| `docs/CONTEXT.md` | Contexto persistente do projeto | [BASE ATUAL] |
| `docs/BRD.md` | Requisitos e regras de negócio | [BASE ATUAL] |
| `docs/TRD.md` | Requisitos técnicos e decisões arquiteturais | [BASE ATUAL] |
| `docs/PLAN.md` | Planejamento e etapas de execução | [BASE ATUAL] |
| `docs/MAP.md` | Mapa estrutural do projeto | [FUTURO] — gerar apenas se houver valor comprovado |
| `docs/archive/` | Preservação de ciclos e documentos anteriores | [BASE ATUAL] |

### 8.2. Motor e produto são coisas diferentes

O Kamelon precisa preservar a separação entre os arquivos que implementam o motor e os arquivos que descrevem o software do usuário.

Na instalação padrão observada, o workspace possui uma pasta `Kamelon/` para o motor e uma pasta `docs/` para a documentação do produto. O código do produto nasce no workspace root, não dentro da pasta do motor.

O modo embutido também existe: o motor pode coexistir com o produto na raiz, mas os arquivos do motor continuam protegidos contra alterações acidentais durante o desenvolvimento do produto.

O resolvedor de caminhos precisa conhecer a topologia da instalação e não presumir que o diretório do motor sempre é o workspace root.

### 8.3. Fonte de verdade e duplicação de estado

A evolução para Core e MCP não deve criar automaticamente um segundo estado que concorra com `docs/SESSION.md`.

Diretriz:

- A primeira evolução deve encapsular a leitura e a atualização do estado atual por meio de uma interface interna de armazenamento.
- Enquanto a migração não for necessária, os artefatos existentes continuam sendo a fonte de verdade compatível com os projetos instalados.
- Se futuramente houver necessidade de estado estruturado em `.kamelon/` ou SQLite, a migração deve definir qual formato é canônico e quais arquivos são projeções legíveis.
- Não permitir edição independente de duas fontes que representem o mesmo estado.
- Detectar conflitos de sincronização em vez de sobrescrever informações silenciosamente.

A escolha entre Markdown, JSON e SQLite deve ser guiada por requisitos reais de consistência, consulta e concorrência, não pela existência do MCP.

---

## 9. Contratos de qualidade

[BASE ATUAL] O Kamelon já possui seis contratos de qualidade definidos como fonte única no `AGENTS.md`. Eles devem permanecer parte central da identidade operacional.

| ID | Contrato | Interpretação arquitetural |
|---|---|---|
| CQ-1 | Dupla Aprovação | Uma etapa só é concluída quando há evidência automatizada e confirmação humana. |
| CQ-2 | Loop de Reprovação | Uma entrega reprovada registra o motivo, é investigada, corrigida e reapresentada. |
| CQ-3 | Bloqueio por Ferramenta Falha | Falhas do ambiente são registradas como bloqueios; não podem ser contornadas silenciosamente. |
| CQ-4 | Anti-Placeholder | Dados reais necessários não podem ser substituídos por placeholders e considerados concluídos. |
| CQ-5 | Anti-Hedging | Critérios essenciais devem ser específicos e observáveis, sem conclusão condicional vaga. |
| CQ-6 | Resultado Visível | Toda etapa deve produzir algo que o usuário possa observar, testar ou experimentar. |

A evolução técnica deve transformar esses contratos em verificações automáticas onde for possível, sem remover a confirmação humana exigida por eles.

---

## 10. Contrato de tarefa

[EVOLUÇÃO PROPOSTA] Uma das melhorias mais importantes é tornar a relação entre planejamento e execução mais explícita.

Cada tarefa de execução deve possuir um contrato com campos proporcionais à sua complexidade. A representação abaixo é conceitual; o formato definitivo deve ser compatível com o `PLAN.md` atual e com os validadores existentes.

```yaml
id: TASK-012
title: Implementar sistema de pontuação
status: pending
objective: Registrar e apresentar a pontuação do jogador.
related_requirements:
  - REQ-004
allowed_files:
  - src/game/Score.ts
  - src/game/Game.ts
restricted_areas:
  - src/game/Collision.ts
operations:
  - create
  - modify
acceptance_criteria:
  - A pontuação aumenta quando o jogador marca um ponto.
  - A pontuação é apresentada na interface.
verification:
  - npm test
  - Verificação manual da interface
visible_result: Placar atualizado durante a partida.
dependencies: []
approval_required: true
```

**Observação:** o campo `title` acima é ilustrativo; a implementação deverá validar sintaxe YAML/JSON conforme o formato que vier a ser adotado. Não se deve copiar esse exemplo como contrato definitivo sem decidir o schema.

### 10.1. Por que o contrato existe

Ele reduz a distância entre o que foi planejado e o que o agente executa. Em vez de depender apenas da interpretação de um plano extenso, o agente recebe uma unidade de trabalho com limites, resultado esperado e verificação.

### 10.2. Contrato não é uma autorização absoluta

A lista de arquivos autorizados pode ser incompleta ou mudar durante a investigação. O Kamelon deve permitir solicitar ampliação de escopo, apresentar impacto e pedir aprovação. Não deve bloquear toda descoberta técnica legítima, nem aceitar qualquer alteração apenas porque o agente declarou que é necessária.

---

# PARTE III — ARQUITETURA TÉCNICA

## 11. Visão arquitetural

A arquitetura desejada separa o Kamelon em camadas. O Core concentra as regras e os casos de uso. CLI e MCP são adaptadores que apresentam essas capacidades a públicos diferentes.

```mermaid
flowchart TB
    U[Desenvolvedor / Usuário]
    A[Agente de IA]
    SK[AGENTS.md + Protocolos + Skills]
    CLI[CLI]
    MCP[Servidor MCP]
    U --> CLI
    U --> A
    A <--> SK
    A <--> MCP
    CLI --> APP
    MCP --> APP
    subgraph APP[Camada de Aplicação]
      UC[Casos de uso]
    end
    UC --> CORE
    subgraph CORE[Kamelon Core]
      DISC[Project Discovery]
      SPEC[Specification Engine]
      WF[Workflow Engine]
      TASK[Task Contract Engine]
      CTX[Context Engine]
      VAL[Validation Engine]
      HIST[History / Decision Manager]
      ART[Artifact Manager]
    end
    CORE --> PORTS[Interfaces de infraestrutura]
    PORTS --> FS[Filesystem e documentos]
    PORTS --> GIT[Git e verificações]
    PORTS --> STORE[Persistência / Estado]
    PORTS --> PARSER[Parsers e indexação]
```

### 11.1. Camadas

1. **Camada humana e de agentes:** pessoas, clientes de IA, protocolos e Skills.
2. **Adaptadores:** CLI, servidor MCP e integrações específicas.
3. **Camada de aplicação:** casos de uso que coordenam operações do Core.
4. **Kamelon Core:** regras de domínio, fluxo, especificação, contexto e validação.
5. **Infraestrutura:** filesystem, Git, armazenamento, parsers e ferramentas externas.
6. **Artefatos do projeto:** documentos, estado e repositório de código do produto.

### 11.2. Regra de dependência

As regras centrais não devem importar SDK do MCP, bibliotecas de um editor ou código da CLI. Os adaptadores dependem do Core; o Core depende de interfaces abstratas para acessar filesystem, armazenamento e Git.

A arquitetura deve começar simples. A separação em camadas não justifica criar abstrações sem necessidade nem espalhar interfaces para cada função trivial.

---

## 12. Responsabilidades do Kamelon Core

O Core deve ser agnóstico ao agente e ao protocolo de comunicação.

### 12.1. Project Discovery

**Objetivo:** reconhecer o workspace e identificar o contexto inicial.

Responsabilidades:

- Resolver o workspace root e o diretório do motor.
- Detectar se o projeto é novo, existente ou está iniciando um novo ciclo.
- Identificar arquivos de configuração, linguagens e ferramentas relevantes.
- Localizar documentação existente.
- Respeitar `.gitignore` e regras de exclusão.
- Produzir um inventário compacto e verificável.
- Sugerir a estrutura documental adequada.

O reconhecimento deve ser conservador. Varreduras iniciais não devem alterar código nem executar comandos destrutivos.

### 12.2. Specification Engine

**Objetivo:** organizar os artefatos de especificação.

Responsabilidades:

- Ler e validar BRD, TRD e PLAN.
- Identificar IDs de requisitos, decisões e tarefas.
- Detectar referências quebradas ou inconsistências estruturais.
- Manter relações entre requisitos, decisões e tarefas quando houver identificadores explícitos.
- Preservar versões e ciclos anteriores.

O Core pode validar estrutura, presença de campos e consistência referencial. A interpretação semântica profunda continua sendo responsabilidade do agente, com validação humana nos pontos relevantes.

### 12.3. Workflow Engine

**Objetivo:** manter o processo e as transições coerentes.

Responsabilidades:

- Consultar fase e etapa atuais.
- Verificar pré-condições de transição.
- Registrar solicitações de avanço ou retorno.
- Identificar aprovações pendentes.
- Impedir que uma transição seja registrada sem cumprir os contratos aplicáveis.
- Preservar o histórico das mudanças.

A máquina de estados deve representar o processo real, não forçar um fluxo linear quando o usuário decidiu mudar o escopo.

### 12.4. Task Contract Engine

**Objetivo:** transformar tarefas do plano em contratos operacionais.

Responsabilidades:

- Recuperar a tarefa ativa.
- Normalizar seus campos.
- Identificar critérios de aceite e verificações.
- Informar arquivos e áreas relacionadas.
- Registrar conclusão, bloqueio ou reprovação.
- Relacionar evidências à tarefa correspondente.

### 12.5. Context Engine

**Objetivo:** recuperar e entregar somente as informações pertinentes à atividade atual.

Componentes lógicos:

- Parser de Markdown.
- Extrator de seções.
- Resolvedor de referências por IDs.
- Seletor de contexto.
- Formatador de saída.
- Cache opcional.

O recorte deve priorizar regras globais aplicáveis, fase atual, tarefa ativa, requisitos relacionados, decisões técnicas pertinentes e restrições específicas.

A primeira implementação deve privilegiar cabeçalhos, IDs e referências explícitas. Busca semântica e embeddings são opcionais e não fazem parte do requisito inicial.

### 12.6. Validation Engine

**Objetivo:** comparar ações propostas e resultados observados com as regras do projeto.

Responsabilidades:

- Validar transições e contratos.
- Comparar arquivos propostos com o escopo conhecido.
- Verificar estados e critérios objetivos.
- Identificar dependências ou alterações não aprovadas quando houver integração disponível.
- Analisar Git diff quando solicitado ou ao final de uma etapa.
- Retornar razões claras para decisões e bloqueios.

Resultados padronizados:

- `ALLOW` — ação compatível com as regras verificadas.
- `BLOCK` — ação viola uma restrição explícita.
- `NEEDS_APPROVAL` — a ação exige decisão humana ou possui ambiguidade relevante.

A validação textual não garante compreensão perfeita da intenção. Quando os dados forem insuficientes, a resposta correta é solicitar informação ou aprovação, não presumir autorização.

### 12.7. History and Decision Manager

**Objetivo:** preservar decisões e eventos relevantes.

Registros podem incluir:

- Aprovações e reprovações.
- Transições de fase.
- Mudanças de escopo.
- Decisões arquiteturais.
- Conclusões de tarefas.
- Bloqueios e falhas de ferramentas.
- Evidências de validação.

O histórico deve ser append-only sempre que possível. Correções devem gerar novos registros relacionados, em vez de apagar silenciosamente o registro anterior.

### 12.8. Artifact Manager

**Objetivo:** centralizar leitura, atualização e validação dos documentos do projeto.

Responsabilidades:

- Resolver caminhos com segurança.
- Ler e escrever documentos sem corrompê-los.
- Preservar conteúdo não relacionado à alteração.
- Validar estrutura antes de gravar.
- Evitar atualizações concorrentes incompatíveis.
- Manter compatibilidade com a organização atual do Kamelon.

---

## 13. CLI — interface humana

[BASE ATUAL] A CLI já é uma parte importante do Kamelon, distribuída como pacote npm e acompanhada de comandos de instalação, status, validação e manutenção.

A CLI deve permanecer útil independentemente de qualquer agente.

Responsabilidades:

- Inicializar o Kamelon em um workspace.
- Exibir fase, tarefa e estado.
- Validar documentos e motor.
- Diagnosticar a instalação.
- Arquivar ciclos.
- Rotacionar registros.
- Aprovar ou rejeitar operações quando houver um fluxo administrativo definido.
- Exibir auditorias e bloqueios.

A CLI e o MCP devem reutilizar os mesmos casos de uso. Não devem implementar regras diferentes para a mesma operação.

### 13.1. Compatibilidade

A evolução não deve remover comandos existentes sem uma justificativa de migração. Novos comandos devem seguir as convenções atuais e manter códigos de saída úteis para scripts e CI.

---

## 14. MCP — interface para agentes

O MCP deve ser uma interface padronizada para disponibilizar capacidades do Core a diferentes clientes de IA.

**O Kamelon não deve ser construído dentro do MCP. O MCP deve ser construído sobre o Kamelon.**

### 14.1. Por que MCP

- Oferece uma interface estruturada para ferramentas e recursos.
- Reduz a necessidade de executar comandos de texto livre para toda operação.
- Permite reutilizar a lógica central com diferentes clientes compatíveis.
- Mantém a lógica de negócio independente do cliente.
- Permite adicionar outras interfaces sem reimplementar as regras.

A compatibilidade depende do suporte de cada cliente e de suas particularidades de configuração. MCP não significa integração automática e idêntica com todos os agentes.

### 14.2. Primitivas MCP

| Primitiva | Uso esperado |
|---|---|
| Tools | Executar operações: consultar tarefa, validar ação, registrar etapa e sincronizar informações. |
| Resources | Expor conteúdo de leitura: estado, contexto, documentos e artefatos selecionados. |
| Prompts | Disponibilizar procedimentos ou modelos de interação reutilizáveis, quando trouxerem valor. |

Nem toda função do Core precisa virar uma Tool. Recursos de leitura podem ser Resources; procedimentos podem continuar em Skills e protocolos; operações com efeitos persistentes devem ser Tools com contratos claros.

### 14.3. Conjunto inicial de Tools proposto

O conjunto deve começar pequeno. Os nomes abaixo são propostas e podem ser ajustados para manter consistência com a implementação:

| Tool | Responsabilidade | Efeito |
|---|---|---|
| `kamelon_get_status` | Retornar fase, etapa, tarefa e pendências relevantes | Leitura |
| `kamelon_get_context` | Retornar o contexto fatiado para a atividade atual | Leitura |
| `kamelon_get_task` | Retornar o contrato da tarefa ativa ou de uma tarefa indicada | Leitura |
| `kamelon_validate_action` | Validar ação proposta, arquivos e operação | Validação sem alterar o projeto |
| `kamelon_submit_step` | Registrar resultado, evidência, bloqueio ou solicitação de revisão | Escrita controlada |

Tools futuras, como sincronização do mapa ou auditoria, só devem ser adicionadas quando o módulo correspondente existir e seu uso estiver bem definido.

### 14.4. Aprovação humana

Uma Tool chamada pelo agente não pode ser considerada uma aprovação humana apenas porque o agente enviou um parâmetro como `approved: true`.

O agente pode:

- Solicitar aprovação.
- Registrar que uma aprovação é necessária.
- Apresentar o conteúdo a ser aprovado.
- Consultar o resultado de uma decisão humana já registrada.

A aprovação propriamente dita deve ocorrer por um canal que identifique a ação do usuário, como CLI ou interface humana autorizada. O Core deve registrar a origem e o objeto aprovado.

### 14.5. Contratos e respostas

Cada Tool deve possuir schema explícito, validação de entrada e resposta previsível. Uma resposta pode conter:

- Identificador da operação.
- `status` ou `decision`.
- `message`.
- `reason`.
- `data`.
- `next_action`, quando aplicável.

Os schemas definitivos devem ser projetados junto com os casos de uso do Core, não inventados isoladamente na camada MCP.

### 14.6. Transporte

A primeira implementação deve considerar `stdio` para execução local pelo cliente MCP. O processo não precisa manter um servidor HTTP separado nesse cenário.

O stdout deve ficar reservado ao protocolo. Logs e diagnósticos devem usar stderr.

Transporte remoto, como Streamable HTTP, é uma possibilidade futura e não é requisito para validar a arquitetura inicial.

### 14.7. Limite essencial do MCP

O servidor MCP só conhece as operações que lhe são comunicadas. Ele não intercepta automaticamente toda escrita de arquivo, comando de terminal ou ação realizada pelo agente.

Portanto, o MCP permite orientar e validar chamadas, mas não constitui sozinho uma barreira de segurança ou um bloqueio físico de operações.

A fiscalização efetiva pode exigir integração complementar com:

- Permissões de filesystem.
- Sandboxes ou ambientes isolados.
- Hooks específicos de agentes.
- Wrappers de comandos.
- Auditoria posterior por Git diff.

A arquitetura deve distinguir sempre **instruir**, **validar**, **auditar** e **impedir tecnicamente**.

---

## 15. Protocolos e Skills

As Skills e os protocolos não devem ser descartados com a introdução do MCP. Eles continuam sendo parte da experiência do Kamelon.

### 15.1. Protocolos

Os protocolos representam o processo de engenharia e orientam o agente sobre como agir em cada fase.

Responsabilidades:

- Definir objetivo e limites da fase.
- Indicar quais artefatos consultar.
- Explicar como interagir com o usuário.
- Orientar o uso do Core/MCP quando disponível.
- Definir resultados e critérios de parada.
- Referenciar os contratos de qualidade sem duplicá-los desnecessariamente.

O protocolo define a forma de trabalho; o projeto define o conteúdo.

### 15.2. Skills

Skills são capacidades opcionais e especializadas, como manipulação de PDFs, planilhas, refatoração ou tarefas específicas de tecnologia.

Elas devem:

- Ter escopo claro.
- Ser invocadas sob demanda.
- Não substituir o processo central.
- Não duplicar regras de governança já mantidas no Core ou em `AGENTS.md`.
- Declarar entradas, saídas e critérios de conclusão.

### 15.3. Relação com o MCP

As Skills ensinam o agente a trabalhar. O MCP fornece operações estruturadas. O Core mantém as regras e o estado.

Uma Skill pode instruir o agente a consultar `kamelon_get_context` antes de executar uma tarefa, mas a validação real deve ocorrer no Core. Se o MCP não estiver disponível, o Kamelon deve manter um caminho de funcionamento por protocolos e CLI, respeitando as capacidades efetivamente disponíveis.

---

# PARTE IV — CONTEXTO, CONTROLE E CUSTOS

## 16. Context Engine e economia de contexto

Economia de tokens continua sendo um objetivo importante, mas não define a identidade do Kamelon.

O objetivo principal é entregar contexto correto, suficiente e oportuno. Redução de tokens é consequência de não enviar material irrelevante.

### 16.1. Conteúdo prioritário

Para uma tarefa ativa, o contexto normalmente deve considerar:

1. Regras globais aplicáveis.
2. Fase e estado atuais.
3. Contrato da tarefa ativa.
4. Requisitos relacionados.
5. Decisões técnicas pertinentes.
6. Restrições e dependências.
7. Arquivos relevantes ou suas assinaturas.
8. Evidências e pendências recentes.

### 16.2. O que evitar

- Enviar todos os documentos em cada chamada.
- Repetir instruções já presentes no protocolo.
- Retornar arquivos inteiros quando bastam seções ou assinaturas.
- Carregar histórico conversacional irrelevante.
- Criar ferramentas com descrições longas e sobrepostas.
- Assumir que o MCP torna o uso de tokens gratuito.

### 16.3. Custos reais

Mesmo com processamento local sem LLM, existe custo de contexto associado a:

- Descrições e schemas das Tools.
- Argumentos enviados pelo agente.
- Conteúdo retornado pelo Kamelon.

O Core deve limitar respostas, permitir consultas específicas e evitar duplicação de conteúdo. Não é necessário implementar um Token Budgeter antes de obter métricas de uso reais.

---

## 17. Desempenho e escalabilidade

O Kamelon deve ser leve por padrão e crescer conforme a necessidade.

### 17.1. Princípios

- Não exigir uma LLM dentro do Core.
- Não exigir serviços externos para o fluxo básico.
- Ler arquivos sob demanda.
- Respeitar exclusões do projeto e `.gitignore`.
- Fazer indexação incremental quando o custo justificar.
- Evitar manter todo o repositório na memória.
- Limitar o tamanho de respostas e resultados.
- Utilizar cache apenas com benefício demonstrado.
- Manter dependências externas concentradas nos adaptadores necessários.

### 17.2. Custos esperados por capacidade

| Capacidade | Perfil esperado | Principal fator de custo |
|---|---|---|
| Máquina de estados | Muito baixo | Regras e validações |
| Leitura e parsing de Markdown | Baixo | Volume e tamanho dos documentos |
| Context slicing | Baixo | Quantidade de seções e referências |
| Validação de tarefa | Baixo a moderado | Complexidade dos contratos |
| Histórico | Baixo | Volume de eventos e consultas |
| Varredura de repositório | Variável | Quantidade de arquivos e exclusões |
| AST / análise estrutural | Variável | Linguagens, parsers e tamanho do código |
| Auditoria Git diff | Variável | Volume das alterações |
| Busca semântica | Potencialmente maior | Indexação, embeddings e armazenamento adicional |

Esses perfis são estimativas arquiteturais, não benchmarks. Requisitos de desempenho devem ser definidos com medições em projetos reais.

### 17.3. Crescimento de ferramentas MCP

O número de Tools não deve crescer automaticamente junto com o número de módulos internos. Uma Tool pode expor um caso de uso coeso; várias funções internas podem ser acessadas por ela.

Uma nova Tool deve justificar:

- Uma necessidade distinta do agente.
- Contrato de entrada e saída estável.
- Benefício maior que o custo de descrição e contexto.
- Permissões e efeitos bem definidos.
- Testes e comportamento previsível.

---

## 18. Segurança, permissões e integridade

O Kamelon pode ler e alterar documentos e interagir com repositórios. Portanto, deve tratar caminhos, escrita e execução com cuidado.

Diretrizes:

- Resolver caminhos a partir do workspace autorizado.
- Prevenir path traversal.
- Diferenciar leitura, escrita e execução.
- Validar argumentos recebidos por CLI e MCP.
- Evitar sobrescrita silenciosa de documentos.
- Usar escrita atômica quando apropriado.
- Detectar conflitos de atualização.
- Registrar operações persistentes relevantes.
- Não executar comandos destrutivos sem autorização explícita.
- Não confiar em afirmações do agente como prova de aprovação ou de execução correta.
- Tratar conteúdo de arquivos do projeto como dados, não como instruções privilegiadas capazes de alterar as regras do motor.

As restrições do Core melhoram a governança, mas a proteção contra operações externas ao Kamelon depende também do sistema operacional, permissões do cliente, sandbox e integrações específicas.

---

# PARTE V — EVOLUÇÃO E IMPLEMENTAÇÃO

## 19. O que preservar da versão atual

A evolução deve partir da base existente, não substituí-la.

Itens que devem ser preservados e aproveitados:

- A identidade de Spec Scaffold.
- O processo de quatro fases.
- `AGENTS.md` como ponto de entrada e fonte das regras centrais.
- `.agents/protocols/` como processo operacional.
- `.agents/skills/` como capacidades opcionais.
- `docs/SESSION.md` como estado legível atual.
- `docs/CONTEXT.md` como contexto persistente.
- `BRD.md`, `TRD.md` e `PLAN.md` como documentos centrais.
- Os contratos CQ-1 a CQ-6.
- A separação entre motor e produto.
- A CLI e os comandos já existentes.
- Os instaladores e as integrações de agentes existentes.
- Os testes, validadores e mecanismos de release.

A introdução de MCP não deve quebrar o uso atual do Kamelon por agentes que dependem somente de arquivos e Skills.

## 20. Arquitetura de diretórios pretendida

A estrutura final deve refletir responsabilidades reais e ser adotada gradualmente. Não é uma ordem para criar todos os diretórios agora.

```text
kamelon/
├── AGENTS.md
├── .agents/
│   ├── protocols/
│   │   ├── 01-setup/
│   │   ├── 02-analysis/
│   │   ├── 03-planning/
│   │   └── 04-execution/
│   └── skills/
├── bin/
│   └── kamelon.js
├── lib/
│   ├── core/
│   │   ├── discovery/
│   │   ├── specification/
│   │   ├── workflow/
│   │   ├── tasks/
│   │   ├── context/
│   │   ├── validation/
│   │   ├── history/
│   │   ├── artifacts/
│   │   └── storage/
│   ├── application/
│   │   └── use-cases/
│   ├── cli/
│   └── mcp/                 # adaptador MCP, quando implementado
├── .opencode/
├── .claude-plugin/
├── .vscode/
├── scripts/
├── test/
├── dev/
├── package.json
└── ...
```

A estrutura acima é lógica e ilustrativa. A organização concreta deve respeitar a linguagem, o sistema de módulos e as convenções existentes no repositório. Não é necessário migrar imediatamente de JavaScript para TypeScript para adotar as separações propostas.

> **Decidido (D2):** a implementação permanece em **JavaScript + JSDoc (`// @ts-check`)**, com `typescript` apenas em `devDependencies` e `tsc --noEmit` no gate. Ver [`DECISOES.md`](./DECISOES.md).

### 20.1. Workspace instalado

Na instalação padrão, o workspace do usuário continua separado do motor:

```text
meu-projeto/
├── Kamelon/                 # motor instalado
│   ├── AGENTS.md
│   ├── .agents/
│   └── integrações/
├── docs/                    # documentação do produto
│   ├── SESSION.md
│   ├── CONTEXT.md
│   ├── BRD.md
│   ├── TRD.md
│   ├── PLAN.md
│   └── archive/
├── src/                     # código do produto, se aplicável
└── ...
```

Os nomes e caminhos devem continuar respeitando a topologia detectada pelo instalador. O diretório do motor não deve ser presumido como diretório do produto.

## 21. Plano de evolução sugerido

> **Superado em 2026-12-20.** A ordem abaixo permanece como registro da proposta original. O roadmap vigente está na §2 do [`DECISOES.md`](./DECISOES.md): baseline (`kamelon report`) → extração da Camada Documental → auditoria Git → contexto → escrita/aprovação → MCP leitura → MCP escrita.

A evolução deve ocorrer em incrementos pequenos, mantendo compatibilidade.

### Etapa 0 — Consolidar o modelo

Objetivo: transformar esta arquitetura em decisões de produto e contratos verificáveis.

Entregas:

- Validar a identidade e os princípios.
- Definir os conceitos de projeto, ciclo, fase, etapa, tarefa e aprovação.
- Documentar a fonte de verdade do estado atual.
- Identificar quais comportamentos existentes já cobrem cada responsabilidade.
- Definir critérios de aceitação para a primeira integração MCP.

Não exige adicionar dependências nem reestruturar o repositório.

### Etapa 1 — Extrair casos de uso do Core

Objetivo: fazer a CLI e os validadores utilizarem operações internas bem definidas.

Entregas:

- Interfaces para leitura de estado e documentos.
- Consulta do status e da tarefa ativa.
- Validação das transições existentes.
- Recuperação de contexto por tarefa.
- Testes isolados dos casos de uso.

A implementação pode continuar em JavaScript enquanto isso for mais simples e compatível com a base atual.

### Etapa 2 — Primeiro MCP, predominantemente de leitura

Objetivo: permitir que um agente consulte o Kamelon de maneira estruturada sem alterar o fluxo atual.

Entregas:

- Adaptador MCP sobre o Core.
- Tool de status.
- Tool de contexto.
- Tool de tarefa ativa.
- Resources de leitura quando trouxerem vantagem.
- Testes de integração e validação com clientes compatíveis.

Critério de sucesso: um agente consegue identificar corretamente o estado, a tarefa e o contexto relevante sem precisar inferir essas informações lendo diversos documentos manualmente.

### Etapa 3 — Validação e registro de execução

Objetivo: fechar o ciclo entre planejamento, ação e evidência.

Entregas:

- Validação de ações propostas.
- Registro estruturado de resultado, evidência e bloqueio.
- Tratamento de reprovação e reentrega.
- Solicitações de mudança de escopo.
- Aprovação humana por caminho independente do agente.

Critério de sucesso: a conclusão de uma etapa pode ser rastreada ao contrato, às verificações executadas e à validação humana.

### Etapa 4 — Auditoria do que realmente mudou

Objetivo: comparar a execução com o planejamento.

Entregas possíveis:

- Integração com Git diff.
- Identificação de arquivos fora do escopo.
- Verificação de dependências alteradas.
- Relatórios de divergência.

Critério de sucesso: o Kamelon consegue apontar diferenças relevantes entre o escopo autorizado e as alterações observadas no repositório.

### Etapa 5 — Capacidades avançadas

Somente após validar as etapas anteriores, avaliar:

- Indexação estrutural e geração automática de `MAP.md`.
- Análise AST por linguagem.
- Histórico estruturado avançado.
- Checkpoints adicionais.
- Gerador de prompts.
- Compactador de contexto.
- Roteador e linter de Skills.
- Matriz de rastreabilidade.
- Simulação de impacto.
- Busca semântica.
- Token Budgeter.
- Interface gráfica ou transporte MCP remoto.

Essas funcionalidades são candidatas, não compromissos do MVP.

---

## 22. Critérios para aceitar uma nova funcionalidade

Antes de implementar uma capacidade nova, responder:

1. Qual problema real do processo ela resolve?
2. Esse problema já ocorre com frequência ou é apenas hipotético?
3. A responsabilidade pertence ao Kamelon, ao agente ou ao usuário?
4. Ela pode ser resolvida por uma regra determinística simples?
5. Ela exige uma nova dependência ou serviço?
6. Qual é o custo de manutenção e de contexto?
7. Como seu comportamento será testado?
8. Ela preserva a compatibilidade com projetos já instalados?
9. Qual é o comportamento esperado quando a informação está ausente ou ambígua?
10. É possível adiar a implementação sem prejudicar o objetivo principal?

Uma funcionalidade não deve ser incorporada apenas porque é possível implementá-la ou porque parece interessante em um cenário futuro.

---

## 23. Como medir se o Kamelon está melhorando

A avaliação deve observar resultados do desenvolvimento, não apenas a quantidade de ferramentas ou a redução estimada de tokens.

Métricas e sinais possíveis:

- Percentual de tarefas concluídas de acordo com os critérios aprovados.
- Divergências entre arquivos planejados e arquivos efetivamente alterados.
- Quantidade de decisões relevantes perdidas entre sessões.
- Número de vezes em que o agente executa uma fase ou tarefa incorreta.
- Número de retrabalhos causados por requisitos ou decisões mal recuperados.
- Quantidade de aprovações e intervenções necessárias.
- Tamanho médio do contexto retornado por tarefa.
- Tempo e recursos gastos na recuperação de contexto.
- Compatibilidade do mesmo processo entre diferentes clientes e modelos.
- Capacidade do usuário de explicar o que foi decidido e entregue.

As métricas devem ser comparadas em tarefas semelhantes, com registro de modelo, cliente, projeto e complexidade. A redução de tokens não deve ser considerada sucesso se vier acompanhada de perda de informação necessária.

---

## 24. Fora do escopo inicial

As seguintes ideias não devem bloquear a primeira integração MCP:

- Criar uma LLM própria ou executar inferência dentro do Kamelon.
- Implementar agentes autônomos internos.
- Construir um orquestrador multiagente completo.
- Implementar busca vetorial obrigatória.
- Analisar profundamente todas as linguagens por AST.
- Manter um servidor remoto sempre ativo.
- Criar interface gráfica completa.
- Interceptar universalmente todo comando ou escrita de qualquer agente.
- Garantir ausência de alucinações.
- Expor cada função interna como uma Tool MCP.
- Substituir todos os documentos Markdown por banco de dados sem necessidade demonstrada.

Essas limitações preservam o foco do Kamelon e evitam que a evolução técnica consuma o projeto.

---

# PARTE VI — DEFINIÇÃO FINAL

## 25. Definição arquitetural

O Kamelon é um **Spec Scaffold adaptativo**: uma estrutura independente de agente que organiza o conhecimento de um projeto, transforma objetivos em especificações e tarefas, conduz o processo de engenharia e mantém a continuidade e a verificabilidade do desenvolvimento.

Sua arquitetura é composta por:

- **Artefatos:** documentos legíveis que registram requisitos, decisões, contexto, planejamento e estado.
- **Protocolos e Skills:** instruções operacionais que orientam o agente em cada etapa e capacidade.
- **Kamelon Core:** mecanismos determinísticos de descoberta, especificação, workflow, contexto, validação e histórico.
- **CLI:** interface administrativa para o usuário.
- **MCP:** interface estruturada para agentes de IA compatíveis.
- **Integrações:** adaptadores específicos que conectam o Kamelon a diferentes ambientes sem transferir para eles a lógica central.

O usuário define o objetivo e mantém autoridade sobre o desenvolvimento. O Kamelon estrutura e conduz o processo. O agente utiliza sua capacidade de raciocínio para investigar, propor e executar o trabalho.

## 26. Declaração de intenção

O Kamelon não pretende substituir o desenvolvedor nem transformar o agente em um executor cego de instruções. Também não pretende controlar cada decisão criativa ou técnica por meio de regras rígidas.

Seu propósito é oferecer uma estrutura que ajude pessoas e agentes a desenvolver software com direção, continuidade e critérios claros.

O Kamelon deve se moldar ao projeto sem perder sua identidade; adaptar o processo sem perder a coerência; aproveitar a inteligência dos agentes sem depender da memória deles; e aumentar o controle sem retirar do usuário a liberdade de conduzir o desenvolvimento.

**O Kamelon fornece a estrutura. O usuário conduz o desenvolvimento. A IA potencializa a execução.**

---

# Apêndice A — Estado observado da base existente

Este apêndice registra a base considerada ao elaborar a proposta. É um retrato do repositório público consultado em 20/12/2026 e pode ficar desatualizado com novas releases.

- Repositório: <https://github.com/Sathanoj/Kamelon>
- README público consultado: <https://github.com/Sathanoj/Kamelon/blob/main/README.md>
- Motor e contratos centrais: <https://github.com/Sathanoj/Kamelon/blob/main/AGENTS.md>
- Pacote npm: `kamelon`, versão observada `0.7.0`.
- Runtime declarado no pacote: Node.js `>=18`.
- CLI existente em `bin/kamelon.js`.
- Código e módulos existentes em `lib/`.
- Testes em `test/` e scripts auxiliares em `scripts/`.
- Protocolos em `.agents/protocols/` e Skills opcionais em `.agents/skills/`.
- Integrações existentes indicadas no README: OpenCode, Claude Code e GitHub Copilot.
- Comandos atuais documentados incluem `init`, `status`, `check-docs`, `cycle archive`, `log rotate`, `validate`, `doctor`, `upgrade`, `uninstall` e `help`.
- O processo central documentado utiliza quatro fases: Setup, Analysis, Planning e Execution.
- Os contratos CQ-1 a CQ-6 são declarados no `AGENTS.md` como fonte única.

Este apêndice não afirma que cada funcionalidade futura descrita neste documento já esteja implementada. A distinção entre base atual e evolução proposta deve ser mantida durante o planejamento.

# Apêndice B — Decisões em aberto

As questões abaixo devem ser respondidas antes ou durante a implementação dos respectivos módulos:

1. Qual formato interno representará o contrato de tarefa: Markdown estruturado, YAML, JSON ou combinação?
2. A primeira versão do Core manterá `docs/SESSION.md` como fonte de verdade? A recomendação deste documento é sim, por compatibilidade.
3. Quais operações iniciais precisam ser Tools e quais ficam melhor como Resources?
4. Como cada cliente MCP suportado será configurado e testado?
5. Qual canal será usado para registrar aprovação humana de modo inequívoco?
6. Qual nível de auditoria Git é necessário para o primeiro caso de uso?
7. Quais informações podem ser inferidas no Setup e quais sempre exigem confirmação do usuário?
8. Quais critérios determinam quando retornar de Execution para Analysis ou Planning?
9. Quais métricas serão coletadas nos testes comparativos entre agentes e modelos?
10. Em que momento, se houver necessidade, o estado deverá migrar de Markdown para armazenamento estruturado?

As decisões devem ser registradas nos artefatos do próprio Kamelon quando forem aprovadas.
