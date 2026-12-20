# Kamelon — Document Layer Specification

**Documento:** Especificação da Camada Documental  
**Nome sugerido do arquivo:** `DOCUMENT_LAYER_SPEC.md`  
**Versão do documento:** 0.1 — proposta arquitetural  
**Status:** Proposta para avaliação; não representa uma implementação concluída.
**Relacionamento:** Complementa `Kamelon_Arquitetura_Mestre_Proposta.md` e detalha a integração entre os artefatos documentais e o Kamelon Core.

> **Nota de decisões (2026-12-20).** As decisões sobre esta especificação estão em [`DECISOES.md`](./DECISOES.md). Onde houver conflito, o `DECISOES.md` prevalece. Quatro pontos já revisados aqui:
> - **Linguagem:** a implementação é **JavaScript + JSDoc** (D2). Os exemplos em TypeScript deste documento descrevem **formas de dados**, não a linguagem do código.
> - **Parser:** o primeiro incremento é um **section scanner** orientado ao formato atual, sem AST e sem dependência (D1). A §11.5 fica remetida a essa decisão.
> - **Escopo:** a Camada Documental **já existe** em forma ad-hoc dentro de `bin/kamelon.js` (`check-docs`, `status`, `log rotate`, `cycle archive`). Este ciclo **extrai** essa lógica; não constrói capacidade nova.
> - **Ordem:** a §22 está **superada** pelo roadmap da §2 do `DECISOES.md` — baseline antes da refatoração, auditoria Git antes do MCP.

> **Os documentos preservam o conhecimento do projeto. A Camada Documental torna esse conhecimento acessível e manipulável pelo Kamelon.**

---

## 0. Como ler esta especificação

Esta especificação define como o Kamelon deve ler, interpretar, validar e atualizar seus documentos Markdown por meio de código (JavaScript + JSDoc, conforme D2 — os exemplos em TypeScript abaixo são ilustrativos de forma de dados).

Ela detalha uma parte da arquitetura maior, não substitui a especificação mestre e não define sozinha o funcionamento de todo o Core.

Para distinguir decisões de implementação de diretrizes ainda abertas, são utilizados os seguintes marcadores:

- **[DIRETRIZ]** — princípio que deve orientar qualquer implementação.
- **[PROPOSTA]** — solução recomendada para a primeira implementação, sujeita a validação técnica.
- **[FUTURO]** — capacidade que não deve ser antecipada sem necessidade demonstrada.
- **[EM ABERTO]** — decisão que precisa ser tomada antes de fechar o contrato correspondente.

A especificação parte de três premissas:

1. O Kamelon já utiliza documentos Markdown como parte central de sua metodologia.
2. A evolução da implementação não deve substituir essa abordagem, mas permitir que o programa trabalhe com os documentos de maneira estruturada.
3. Os formatos e contratos existentes precisam ser preservados durante a evolução. Nenhum exemplo deste documento deve ser interpretado como autorização para migrar ou reescrever todos os arquivos atuais.

---

# PARTE I — PROPÓSITO E RESPONSABILIDADES

## 1. O que é a Camada Documental

A **Camada Documental** (*Document Layer*) é o subsistema do Kamelon responsável pela comunicação entre os artefatos documentais do projeto e as estruturas utilizadas pelo Kamelon Core.

Ela permite que o programa:

- localize e leia documentos;
- reconheça sua estrutura Markdown;
- extraia informações que possuam contratos conhecidos;
- transforme essas informações em modelos tipados;
- valide estrutura, campos e referências;
- aplique alterações pontuais sem destruir conteúdo não relacionado;
- detecte conflitos e mudanças externas;
- preserve a compatibilidade com documentos existentes.

A Camada Documental é uma parte da mecânica do Kamelon: permite que a estrutura documental, que antes era utilizada principalmente por meio das instruções dadas ao agente, também possa ser consultada e operada diretamente pelo programa.

## 2. Objetivo principal

Permitir que o Kamelon Core utilize os documentos como uma fonte persistente e legível de conhecimento, sem depender de o agente reler e interpretar manualmente todos os arquivos a cada operação.

O programa deve conseguir, por exemplo:

1. identificar a tarefa ativa referenciada pelo estado atual;
2. localizar essa tarefa no planejamento;
3. extrair seus critérios de aceitação e referências relacionadas;
4. verificar se os campos obrigatórios estão presentes;
5. entregar um objeto estruturado ao Workflow Engine ou ao Context Engine;
6. atualizar apenas o trecho documental necessário quando uma operação autorizada alterar o estado da tarefa.

## 3. O que a Camada Documental não é

A Camada Documental não deve:

- substituir Markdown por JSON ou por um banco de dados;
- obrigar todo conteúdo dos documentos a seguir um schema rígido;
- decidir sozinha o significado de requisitos ambíguos;
- substituir o raciocínio do agente na análise de problemas;
- definir por conta própria o fluxo de engenharia;
- decidir se uma mudança de escopo é aceitável sem consultar as regras do Core;
- funcionar como interface MCP ou CLI;
- executar código, comandos ou instruções encontrados dentro de documentos;
- presumir que todo documento pode ser reescrito integralmente com segurança.

**A Camada Documental interpreta estrutura e conteúdo conhecido. O Core utiliza essas informações para executar regras e casos de uso.**

## 4. Princípios de projeto

### 4.1. Markdown continua sendo um formato de primeira classe

Os documentos devem permanecer legíveis e editáveis por pessoas, agentes e ferramentas convencionais. O programa não deve exigir que o usuário abandone Markdown para utilizar o Kamelon.

### 4.2. Estrutura explícita onde houver necessidade operacional

Informações que precisam ser processadas de forma determinística — como IDs, estados, dependências e critérios — devem possuir uma representação consistente. Texto explicativo pode continuar livre.

### 4.3. Compatibilidade antes de migração

A primeira implementação deve ler os formatos que o Kamelon já utiliza. Mudanças nos contratos existentes devem ser graduais, versionadas e acompanhadas de validação de compatibilidade.

### 4.4. Leitura não implica reescrita

Ler, interpretar ou validar um documento não deve modificá-lo. Escritas precisam ser operações explícitas, autorizadas e limitadas ao trecho necessário.

### 4.5. Preservação do conteúdo original

Uma atualização de campo não deve reformatar o documento inteiro, alterar a ordem de seções sem necessidade ou remover comentários, exemplos e texto que não pertençam à operação.

### 4.6. Fonte de verdade definida

Cada informação persistente deve ter um local canônico. Representações derivadas, caches e índices não podem competir silenciosamente com a fonte original.

### 4.7. Determinismo e rastreabilidade

Uma mesma entrada documental, sob o mesmo contrato e versão de parser, deve produzir o mesmo resultado estruturado. Erros e alterações precisam ser localizáveis e explicáveis.

### 4.8. Segurança do workspace

A Camada Documental só deve acessar caminhos autorizados do workspace e nunca deve executar conteúdo encontrado nos documentos.

---

# PARTE II — MODELO DOCUMENTAL

## 5. Tipos de conteúdo

Nem todo o conteúdo de um arquivo Markdown precisa ser interpretado da mesma maneira. A Camada Documental deve distinguir três níveis de tratamento.

### 5.1. Conteúdo livre

Texto destinado principalmente à leitura humana: explicações, contexto, justificativas, observações, exemplos e decisões narradas.

O parser pode identificar sua posição e seus cabeçalhos, mas não deve tentar converter cada parágrafo em um objeto de domínio.

### 5.2. Estrutura Markdown reconhecível

Elementos cuja estrutura pode ser identificada sem inferir seu significado completo:

- títulos e subtítulos;
- listas ordenadas e não ordenadas;
- tabelas;
- links;
- blocos de código;
- citações;
- metadados frontmatter, quando presentes.

Essa estrutura permite localizar e recortar conteúdo, mesmo quando ele não possui um schema operacional.

### 5.3. Dados estruturados com contrato

Informações que o Core precisa consumir ou modificar de forma previsível, por exemplo:

- identificadores de requisitos e tarefas;
- status;
- prioridade;
- dependências;
- arquivos relacionados;
- critérios de aceitação;
- referências a decisões;
- fase ou etapa associada.

Esses dados devem possuir regras de validação próprias. Sua representação pode utilizar frontmatter, campos textuais padronizados, tabelas ou blocos delimitados, conforme o contrato do documento.

**[DIRETRIZ]** Não se deve escolher um formato único para todos os documentos sem avaliar os formatos que já existem no Kamelon.

## 6. Catálogo de documentos

O catálogo identifica o papel de cada artefato e o nível de interpretação esperado. A tabela abaixo é a referência inicial; os contratos concretos devem ser reconciliados com os arquivos atuais do repositório antes da implementação.

| Artefato | Responsabilidade | Tratamento esperado | Observação |
|---|---|---|---|
| `AGENTS.md` | Ponto de entrada e regras centrais para agentes | Leitura e validação estrutural | Não é um banco de estado operacional. |
| `.agents/protocols/` | Instruções operacionais das fases | Leitura e identificação de seções | O conteúdo continua sendo instrução textual. |
| `.agents/skills/` | Capacidades especializadas | Leitura e validação de metadados quando aplicável | Skills não substituem regras do Core. |
| `docs/SESSION.md` | Estado legível da sessão e etapa atual | Extração estruturada dos campos operacionais definidos | Compatível com o formato atual; não duplicar estado sem migração. |
| `docs/CONTEXT.md` | Contexto persistente do projeto | Leitura, busca por seção e recorte | Pode conter texto livre. |
| `docs/BRD.md` | Necessidades, requisitos e regras de negócio | Extração de IDs e seções relacionadas | O significado semântico continua sujeito à análise humana/agente. |
| `docs/TRD.md` | Requisitos técnicos, restrições e decisões | Extração de IDs, decisões e seções | Não presumir que todo parágrafo é uma decisão formal. |
| `docs/PLAN.md` | Etapas, tarefas, dependências e critérios | Extração tipada de tarefas | Deve ser a referência documental das definições do plano. |
| `docs/MAP.md` | Mapa estrutural do projeto | Leitura e/ou geração | Se automatizado, deve ser tratado como artefato derivado. |
| `docs/archive/` | Histórico de ciclos e documentos anteriores | Leitura histórica | Não deve ser alterado por operações comuns. |

### 6.1. Catálogo extensível

O Core deve reconhecer tipos de documento por um catálogo ou registro de contratos, em vez de espalhar verificações de nomes de arquivos pelo código.

Cada definição de documento pode declarar:

- identificador do tipo;
- nomes e caminhos padrão;
- se é obrigatório ou opcional em determinado perfil;
- estratégia de parsing;
- schema de dados extraídos;
- regras de validação;
- permissões de leitura e escrita;
- política de versionamento;
- se é canônico, derivado ou histórico.

A ausência de um documento opcional não deve ser tratada automaticamente como corrupção do projeto.

## 7. Fonte de verdade e responsabilidades por artefato

A Camada Documental deve impedir que o mesmo dado seja mantido de forma independente em vários lugares.

Diretriz inicial:

| Informação | Fonte canônica proposta | Representações relacionadas |
|---|---|---|
| Requisitos e regras de negócio | `BRD.md` | Contextos e recortes são derivados. |
| Decisões e restrições técnicas | `TRD.md` | Contextos e recortes são derivados. |
| Definição de tarefas e critérios | `PLAN.md` | Objetos tipados são projeções em memória. |
| Fase atual e referência à tarefa ativa | `SESSION.md`, enquanto esse for o contrato atual | Status resumido em CLI/MCP é derivado. |
| Contexto curado do projeto | `CONTEXT.md` | Trechos recuperados são derivados. |
| Estrutura real do repositório | Filesystem/Git | `MAP.md` e índices são derivados, quando gerados automaticamente. |
| Histórico de decisões e transições | Artefato histórico canônico definido pelo Kamelon | Relatórios e resumos são derivados. |

**[EM ABERTO]** O contrato atual de `SESSION.md`, `PLAN.md` e histórico deve ser verificado no repositório antes de fixar quais campos são canônicos. Esta especificação não autoriza mover o estado atual para JSON ou SQLite.

### 7.1. Estado estruturado futuro

Um armazenamento interno em `.kamelon/`, JSON ou SQLite poderá ser introduzido se houver necessidade demonstrada de transações, consultas, concorrência ou histórico estruturado.

A adoção exige uma decisão de migração que defina:

1. qual formato passa a ser canônico para cada dado;
2. quais documentos passam a ser projeções legíveis;
3. como projetos existentes serão migrados;
4. como conflitos serão detectados;
5. como a migração poderá ser revertida ou recuperada.

Até essa decisão, não deve existir um segundo estado operacional independente dos artefatos atuais.

---

# PARTE III — ARQUITETURA INTERNA

## 8. Posição da Camada Documental na arquitetura

A Camada Documental pertence à infraestrutura interna do Kamelon Core. Ela é utilizada pelos casos de uso do Core, mas não deve conter a lógica de negócio do Workflow Engine, do Validation Engine (escopo de arquivos) ou do Specification Engine.

Visão simplificada:

```text
CLI ───────┐
           ├──> Application / Use Cases ───> Kamelon Core
MCP ───────┘                                  │
                                              ▼
                                    Document Layer
                                              │
                         ┌────────────────────┼───────────────────┐
                         ▼                    ▼                   ▼
                    Filesystem             Parsers          Document Contracts
                         │                    │                   │
                         └────────────────────┴───────────────────┘
                                              │
                                              ▼
                                   Markdown / YAML opcional
```

O MCP e a CLI não devem ler ou modificar documentos diretamente. Eles chamam casos de uso do Core, que utilizam a Camada Documental quando necessário.

## 9. Componentes lógicos

Os componentes abaixo representam responsabilidades. Não é obrigatório que cada um corresponda a um arquivo ou pacote separado na primeira versão.

### 9.1. Workspace Resolver

Resolve os diretórios relevantes:

- raiz do workspace do produto;
- diretório do motor Kamelon;
- raiz documental;
- diretórios permitidos para leitura e escrita.

A implementação deve considerar as topologias de instalação já suportadas pelo Kamelon. Não deve presumir que `process.cwd()` seja sempre a raiz do produto nem que a pasta do motor seja a raiz documental.

### 9.2. Document Reader

Responsável por ler arquivos e devolver o conteúdo original junto de metadados úteis, como caminho resolvido, tamanho, hash e horário de modificação, quando disponíveis.

O Reader não interpreta o significado do documento e não altera seu conteúdo.

### 9.3. Markdown Parser

Transforma o texto Markdown em uma representação estrutural navegável.

Deve identificar, no mínimo, cabeçalhos, parágrafos, listas, tabelas, links, blocos de código e frontmatter opcional.

O parser não deve remover ou executar conteúdo. Blocos de código são conteúdo documental, não comandos.

### 9.4. Document Extractor

Extrai entidades e campos previstos nos contratos registrados, como tarefas, requisitos, decisões, dependências e status.

A extração deve ser baseada em identificadores e padrões explícitos. Não deve inferir silenciosamente um dado ausente a partir de texto ambíguo.

### 9.5. Document Contract Registry

Mantém a definição dos tipos de documentos suportados e suas regras de interpretação.

Exemplos:

- formato reconhecido;
- campos obrigatórios;
- enums válidos;
- IDs e padrões de identificação;
- referências permitidas;
- regras de unicidade;
- política de edição.

### 9.6. Document Validator

Executa validações determinísticas sobre o resultado do parsing e sobre as relações entre documentos.

Deve devolver erros e avisos com localização sempre que possível — arquivo, seção, linha ou identificador afetado.

### 9.7. Document Writer / Patcher

Aplica alterações autorizadas a um documento.

Sempre que possível, deve modificar apenas o trecho correspondente ao campo ou bloco solicitado, preservando o restante do conteúdo original.

### 9.8. Document Repository

Oferece uma interface consistente para os casos de uso do Core acessarem documentos sem conhecer detalhes do filesystem, parser ou biblioteca Markdown utilizada.

### 9.9. Cache e Indexação

**[FUTURO]** Cache e índices podem reduzir leituras e acelerar recuperação de seções, mas não devem ser introduzidos antes de medições demonstrarem benefício.

Todo cache deve ser descartável e reconstruível a partir das fontes canônicas.

---

## 10. Representação interna dos documentos

O Kamelon não deve trabalhar diretamente com strings em todos os seus módulos. Após a leitura e o parsing, a Camada Documental deve disponibilizar modelos internos tipados.

Há duas representações distintas:

1. **Representação estrutural:** árvore ou coleção de nós Markdown, com informações de posição no texto original.
2. **Modelo de domínio extraído:** objetos tipados, como `Task`, `Requirement`, `Decision` e `SessionState`, construídos a partir de contratos reconhecidos.

Não se deve confundir a árvore Markdown com os modelos de domínio. Uma seção intitulada “Tarefas” não é automaticamente uma entidade `Task`; ela só será convertida quando seu formato cumprir o contrato registrado.

### 10.1. Exemplo conceitual de modelo de tarefa

O exemplo abaixo é ilustrativo e não define o formato obrigatório do `PLAN.md` atual.

```ts
export type TaskStatus = "PENDING" | "ACTIVE" | "BLOCKED" | "DONE";

export interface Task {
  id: string;
  title: string;
  objective?: string;
  status: TaskStatus;
  allowedFiles?: string[];
  dependencies: string[];
  acceptanceCriteria: string[];
  source: {
    documentPath: string;
    headingId?: string;
    startLine?: number;
    endLine?: number;
  };
}
```

O campo `source` permite rastrear a origem do objeto no documento e localizar o trecho correto em uma atualização ou mensagem de validação.

### 10.2. Ausência de campos

O parser não deve preencher automaticamente dados ausentes com valores que alterem o significado do documento.

Exemplos:

- tarefa sem status: erro ou aviso conforme o contrato, não `DONE` por padrão;
- tarefa sem critérios: documento pode ser parseável, mas tarefa pode ser considerada incompleta;
- dependência com ID inexistente: referência não resolvida;
- arquivo não encontrado: aviso ou erro conforme a operação que depende dele.

Valores padrão só podem ser aplicados quando forem explicitamente definidos pelo contrato e não criarem uma falsa indicação de aprovação ou conclusão.

---

## 11. Estratégia de parsing

A estratégia deve equilibrar compatibilidade, robustez e simplicidade.

### 11.1. Parsing em níveis

**Nível 0 — Conteúdo opaco**

O arquivo é lido e preservado como texto. Não há extração de entidades. Útil para documentos livres ou tipos ainda não suportados.

**Nível 1 — Estrutura Markdown**

O parser identifica cabeçalhos, parágrafos, listas, tabelas, links e blocos de código. Permite busca por seção, navegação e context slicing.

**Nível 2 — Extração tipada**

Um contrato específico transforma regiões reconhecidas em entidades do domínio. Esse nível exige schema e validações definidos.

Um documento pode ser parcialmente estruturado: algumas seções são extraídas como entidades, enquanto o restante permanece texto livre.

### 11.2. Frontmatter

Frontmatter YAML pode ser útil para metadados de documentos ou tarefas, mas não deve ser imposto retroativamente a todos os arquivos.

Antes de adotá-lo como formato oficial, é necessário:

- avaliar os documentos atuais;
- definir quais tipos realmente precisam dele;
- validar o suporte dos editores e agentes utilizados;
- definir limites e regras de parsing YAML;
- decidir como migrar documentos existentes.

Campos operacionais podem também permanecer em formatos já utilizados pelo Kamelon. A escolha deve ser feita por contrato documental, não por preferência isolada de implementação.

### 11.3. Identificadores

Entidades que precisam ser relacionadas entre documentos devem possuir identificadores estáveis, por exemplo `REQ-001`, `DEC-004` ou `TASK-012`.

Regras propostas:

- IDs são únicos dentro do escopo definido pelo contrato;
- IDs não devem depender do número da linha;
- renomear o título não deve alterar o ID;
- referências devem ser verificadas;
- IDs removidos ou substituídos precisam deixar histórico suficiente para rastreabilidade.

### 11.4. Posições no texto

O parser deve preservar, quando suportado pela biblioteca escolhida, posições de origem dos nós: linhas, offsets ou intervalos equivalentes.

Essas posições permitem:

- apontar erros com precisão;
- extrair seções sem reler o arquivo inteiro;
- aplicar patches localizados;
- preservar conteúdo não relacionado.

### 11.5. Biblioteca de parsing

> **Decidido (D1):** o primeiro incremento **não usa biblioteca de parsing nem AST**. É um *section scanner* orientado ao formato atual (cabeçalhos, blocos `### `, campos `- **Campo:** valor`, `## Log`, posições de linha), escrito no próprio repositório, zero dependência. A avaliação de biblioteca abaixo fica para o caso de um AST ser justificado por necessidade medida.

**[FUTURO]** Se um AST Markdown se mostrar necessário, a biblioteca deve ser avaliada considerando:

- manutenção e compatibilidade com Node.js suportado;
- preservação de posições de origem;
- suporte a extensões Markdown realmente utilizadas;
- estabilidade do AST;
- tamanho e dependências;
- facilidade de testar round-trip e patches.

A arquitetura deve esconder a biblioteca concreta atrás de uma interface interna. A Camada Documental não deve expor tipos específicos de uma biblioteca para todo o Core.

---

# PARTE IV — VALIDAÇÃO E INTEGRIDADE

## 12. Tipos de validação

As validações devem ser separadas para que o usuário entenda qual tipo de problema foi encontrado.

### 12.1. Validação sintática

Verifica se o formato pode ser interpretado:

- Markdown malformado em extensões que exigem fechamento;
- frontmatter YAML inválido, quando utilizado;
- metadados com tipo incompatível;
- blocos estruturados incompletos.

Markdown comum é deliberadamente permissivo; nem todo uso incomum de sintaxe deve ser considerado erro.

### 12.2. Validação estrutural

Verifica a organização prevista pelo contrato:

- seções obrigatórias;
- campos requeridos;
- IDs em formato válido;
- valores de enum permitidos;
- elementos duplicados;
- listas ou blocos em posições esperadas.

### 12.3. Validação referencial

Verifica relações entre documentos:

- tarefa referenciando requisito inexistente;
- dependência apontando para tarefa inexistente;
- decisão citada por ID inválido;
- ID duplicado;
- referência para artefato ausente.

### 12.4. Validação operacional

Verifica se o conteúdo permite executar uma operação específica.

Exemplo: uma tarefa pode estar estruturalmente válida, mas não estar pronta para execução porque não possui critérios de aceitação ou depende de outra tarefa ainda não concluída.

### 12.5. Limite da validação semântica

A Camada Documental consegue validar regras explícitas. Ela não consegue provar, apenas por parsing, que uma especificação descreve corretamente a necessidade do usuário ou que duas decisões em linguagem natural não se contradizem semanticamente.

O agente pode ajudar a identificar possíveis contradições, mas essas observações devem ser apresentadas como análise ou sugestão, não como validação determinística. Decisões importantes continuam sujeitas à participação humana.

## 13. Resultado de validação

Os resultados devem ser estruturados e localizáveis.

Exemplo conceitual:

```ts
export type ValidationSeverity = "ERROR" | "WARNING" | "INFO";

export interface DocumentIssue {
  code: string;
  severity: ValidationSeverity;
  message: string;
  documentPath: string;
  entityId?: string;
  line?: number;
  relatedPath?: string;
}

export interface DocumentValidationResult {
  valid: boolean;
  issues: DocumentIssue[];
}
```

A propriedade `valid` deve ser calculada conforme a política do contrato: avisos não necessariamente tornam o documento inválido; erros bloqueantes, sim.

## 14. Códigos de erro

Os erros devem ser identificáveis e não depender apenas de mensagens em texto.

| Código sugerido | Significado |
|---|---|
| `DOCUMENT_NOT_FOUND` | Documento não encontrado. |
| `DOCUMENT_READ_FAILED` | Falha de leitura. |
| `DOCUMENT_PARSE_FAILED` | Falha no parser. |
| `DOCUMENT_SCHEMA_INVALID` | Conteúdo não cumpre o contrato. |
| `DOCUMENT_REFERENCE_NOT_FOUND` | Referência não resolvida. |
| `DOCUMENT_DUPLICATE_ID` | Identificador duplicado. |
| `DOCUMENT_WRITE_FAILED` | Falha de escrita. |
| `DOCUMENT_WRITE_CONFLICT` | Documento foi alterado desde a leitura. |
| `DOCUMENT_PATH_OUTSIDE_WORKSPACE` | Caminho fora das raízes autorizadas. |
| `DOCUMENT_PERMISSION_DENIED` | Operação não permitida. |
| `DOCUMENT_UNSUPPORTED_FORMAT` | Formato ainda não suportado. |

As mensagens devem explicar o problema e, quando possível, indicar uma correção. Não devem ocultar a causa original da falha.

---

# PARTE V — ESCRITA, SINCRONIZAÇÃO E SEGURANÇA

## 15. Estratégia de escrita

A escrita é mais sensível que a leitura. Um parser pode ler um documento sem alterá-lo; um writer mal projetado pode destruir conteúdo válido.

### 15.1. Preferência por patches localizados

Quando a operação for alterar um campo ou bloco conhecido, o Writer deve modificar somente a região correspondente.

Exemplos:

- atualizar o status de uma tarefa;
- adicionar um registro a uma seção de histórico;
- atualizar um campo de sessão;
- inserir uma nova tarefa em uma região definida.

Não reserializar o documento inteiro para atualizar um único campo se isso alterar formatação ou conteúdo não relacionado.

### 15.2. Operações de escrita explícitas

O Core deve expor operações semânticas, como `updateTaskStatus`, em vez de permitir que qualquer módulo manipule strings e caminhos livremente.

A operação precisa:

1. identificar o documento e a entidade;
2. validar a operação e a autorização;
3. confirmar que a entidade existe e é única;
4. verificar se o conteúdo não mudou desde a leitura;
5. aplicar a alteração localizada;
6. validar o resultado atualizado;
7. persistir a mudança;
8. devolver o resultado e a evidência da alteração.

### 15.3. Escrita atômica

**[PROPOSTA]** Para arquivos locais, usar escrita temporária seguida de substituição atômica quando suportada pelo sistema operacional e filesystem.

A implementação deve considerar diferenças entre plataformas e não prometer atomicidade onde ela não for garantida.

### 15.4. Controle de concorrência

Duas operações não devem sobrescrever silenciosamente alterações uma da outra.

**[PROPOSTA]** Utilizar controle otimista:

- calcular hash do conteúdo lido;
- antes da escrita, verificar se o conteúdo atual ainda possui o hash esperado;
- se mudou, cancelar a escrita e retornar `DOCUMENT_WRITE_CONFLICT`;
- reler, revalidar e reaplicar a operação quando isso for seguro.

Um lock por caminho pode ser utilizado para coordenar operações do mesmo processo. Locks entre processos só devem ser implementados se houver cenário real de múltiplas instâncias concorrentes.

### 15.5. Histórico de alterações

Atualizações relevantes devem produzir um evento no mecanismo de histórico do Kamelon. A Camada Documental não deve criar um segundo histórico independente.

O evento pode registrar:

- documento afetado;
- operação realizada;
- entidade ou seção;
- hash anterior e posterior, quando útil;
- origem da operação;
- horário;
- resultado.

## 16. Sincronização e alterações externas

Os documentos podem ser modificados por editores, agentes, Git ou outras ferramentas fora do processo atual do Kamelon.

Por isso:

- caches não podem ser considerados fonte de verdade;
- o Core deve detectar alterações antes de operações sensíveis;
- hashes ou metadados podem ajudar a invalidar resultados em cache;
- conflitos devem ser reportados, não sobrescritos silenciosamente;
- o Kamelon deve conseguir reconstruir seus modelos a partir dos arquivos canônicos.

**[FUTURO]** Um watcher de filesystem pode acelerar a detecção de mudanças, mas não é necessário para o MVP. Verificação sob demanda é suficiente para começar.

## 17. Segurança e limites de acesso

### 17.1. Resolução de caminhos

Toda leitura e escrita deve passar por um resolvedor que conheça as raízes permitidas do workspace e do motor Kamelon.

Regras mínimas:

- normalizar caminhos;
- rejeitar path traversal;
- verificar se o caminho final está dentro da raiz autorizada;
- definir uma política explícita para symlinks;
- não confiar em caminhos arbitrários recebidos de uma tool MCP;
- separar caminhos do motor e caminhos do produto.

### 17.2. Conteúdo não confiável

Documentos podem conter instruções, links, comandos ou exemplos fornecidos por usuários e agentes.

A Camada Documental deve tratá-los como dados. Não deve executar blocos de código, comandos shell, scripts ou conteúdo incorporado.

A decisão de apresentar trechos ao agente pertence ao Context Engine e aos protocolos correspondentes. O parser não deve converter texto documental em autorização de execução.

### 17.3. Limites de parsing

Definir limites razoáveis para:

- tamanho máximo de arquivo processado;
- profundidade de estruturas;
- quantidade de entidades extraídas;
- tamanho de frontmatter, quando utilizado;
- tempo de processamento de documentos anormais.

Os limites concretos devem ser definidos por configuração e testes, não inventados sem medir os projetos que o Kamelon precisa suportar.

---

# PARTE VI — INTERFACES INTERNAS

## 18. Contrato interno sugerido

A Camada Documental deve ser acessada por interfaces internas. O exemplo abaixo ilustra responsabilidades e não deve ser tratado como API pública final.

```ts
export interface DocumentSnapshot {
  path: string;
  content: string;
  contentHash: string;
}

export interface DocumentRepository {
  read(path: string): Promise<DocumentSnapshot>;
  validate(path: string): Promise<DocumentValidationResult>;
  findTask(id: string): Promise<Task | null>;
  updateTaskStatus(
    id: string,
    status: TaskStatus,
    expectedHash?: string
  ): Promise<DocumentWriteResult>;
}

export interface DocumentWriteResult {
  path: string;
  updated: boolean;
  previousHash?: string;
  currentHash?: string;
}
```

A interface definitiva deve ser derivada dos casos de uso reais. Não é necessário incluir métodos genéricos para qualquer operação imaginável.

### 18.1. Separação de responsabilidades

- `DocumentRepository`: acesso a documentos e operações documentais.
- `MarkdownParser`: estrutura sintática.
- `DocumentExtractor`: extração de entidades reconhecidas.
- `DocumentValidator`: validação de contratos.
- `Workflow Engine`: regras de fase e transição.
- `Specification Engine`: relações entre requisitos e especificações.
- `Validation Engine`: autorização e verificação de ações.

A Camada Documental não deve decidir se uma tarefa está autorizada a começar apenas porque consegue encontrá-la no `PLAN.md`. Essa é uma decisão do Core, com base em estado, aprovação e regras do processo.

## 19. Relação com CLI e MCP

CLI e MCP não devem implementar parser, writer ou regras de documentos de forma independente.

Exemplo de fluxo:

1. O agente chama uma tool MCP para consultar a tarefa ativa.
2. O adaptador MCP valida os argumentos.
3. O caso de uso consulta o Workflow Engine.
4. O Workflow Engine obtém a referência da tarefa.
5. O Document Repository recupera e extrai a tarefa do `PLAN.md`.
6. O Core reúne tarefa, estado, restrições e contexto relacionado.
7. O adaptador MCP serializa o resultado.

A CLI deve utilizar o mesmo caso de uso e obter o mesmo resultado funcional.

---

# PARTE VII — TESTES E EVOLUÇÃO

## 20. Estratégia de testes

A Camada Documental deve possuir testes independentes do MCP e da CLI.

### 20.1. Testes de parsing

- Markdown simples;
- documentos com múltiplos níveis de cabeçalho;
- listas e tabelas;
- blocos de código;
- frontmatter válido e inválido, se suportado;
- documentos parcialmente estruturados;
- caracteres acentuados e conteúdo em português;
- arquivos vazios ou grandes;
- formatos antigos do Kamelon.

### 20.2. Testes de extração

- tarefa válida;
- requisito válido;
- ID duplicado;
- campo opcional ausente;
- campo obrigatório ausente;
- status desconhecido;
- referência inexistente;
- entidades com títulos semelhantes, mas IDs diferentes.

### 20.3. Testes de escrita

- atualizar um status sem alterar seções vizinhas;
- inserir registro sem apagar histórico;
- preservar quebras de linha e acentuação;
- rejeitar escrita em caminho externo;
- detectar alteração concorrente;
- recuperar-se de falha de escrita sem deixar arquivo parcial;
- validar novamente o documento depois da atualização.

### 20.4. Testes de compatibilidade

Manter fixtures reais e representativas de documentos das versões existentes do Kamelon. A evolução da Camada Documental não deve exigir migração inesperada ou alterar silenciosamente o significado desses arquivos.

### 20.5. Testes de integração

Após a camada funcionar isoladamente, testar os casos de uso do Core que a utilizam. Só depois integrar esses casos de uso à CLI e ao MCP.

## 21. Critérios de qualidade

A implementação poderá ser considerada adequada quando:

1. Ler os documentos atuais sem exigir reestruturação geral.
2. Identificar a estrutura Markdown necessária para navegação e recorte.
3. Extrair entidades somente quando houver contrato reconhecido.
4. Validar campos e referências com resultados localizáveis.
5. Atualizar trechos específicos sem reescrever conteúdo não relacionado.
6. Detectar conflitos de escrita.
7. Restringir acesso às raízes autorizadas.
8. Tratar documentos como dados, sem executar seu conteúdo.
9. Ser utilizável pelo Core sem dependência do MCP ou da CLI.
10. Possuir testes de compatibilidade com documentos reais.

## 22. Plano de implementação incremental

> **Superado em 2026-12-20.** As etapas abaixo permanecem como registro da proposta original. O roadmap vigente está na §2 do [`DECISOES.md`](./DECISOES.md): `E0` decisões → `E1` baseline → `E2` extração da camada → `E3` auditoria Git → `E4` contexto → `E5` escrita/aprovação → `E6` MCP leitura → `E7` MCP escrita.

A Camada Documental deve ser construída em etapas pequenas. Não é necessário implementar parsing, AST, cache, indexação, banco de dados e escrita avançada de uma só vez.

### Etapa 1 — Inventário e contratos existentes

- Reunir exemplos reais dos documentos atuais.
- Identificar variações de formato.
- Mapear quais campos são realmente utilizados pelo Kamelon.
- Definir o contrato mínimo de `SESSION.md` e `PLAN.md`.
- Criar fixtures de teste.

**Saída:** inventário documental e contratos mínimos aprovados.

### Etapa 2 — Leitura e parsing estrutural

- Implementar resolução segura de workspace.
- Ler arquivos sem modificá-los.
- Adotar parser Markdown.
- Identificar cabeçalhos e posições de origem.
- Expor navegação por seção.

**Saída:** documentos podem ser carregados e consultados estruturalmente.

### Etapa 3 — Extração e validação tipadas

- Definir modelos internos para as entidades necessárias.
- Implementar extração de campos explícitos.
- Validar schemas e referências.
- Retornar erros e avisos localizáveis.

**Saída:** o Core consegue consumir tarefas e estado em estruturas tipadas por JSDoc.

### Etapa 4 — Escrita segura

- Implementar operações semânticas pontuais.
- Preservar trechos não relacionados.
- Adicionar controle otimista de concorrência.
- Validar documentos após a escrita.
- Registrar alterações no histórico existente.

**Saída:** o Core consegue atualizar documentos sem depender de reescrita integral.

### Etapa 5 — Integração com o Core

- Conectar Workflow Engine, Task Contract Engine e Context Engine ao repositório documental.
- Remover leituras documentais duplicadas dos módulos.
- Preservar compatibilidade com comandos existentes.

**Saída:** os casos de uso centrais utilizam uma única camada de acesso documental.

### Etapa 6 — Exposição por CLI e MCP

- Disponibilizar casos de uso já testados pela CLI.
- Expor operações apropriadas como Tools ou Resources MCP.
- Testar respostas e erros nos clientes suportados.

**Saída:** os agentes acessam capacidades documentais por MCP sem duplicar regras.

---

# PARTE VIII — DECISÕES EM ABERTO

## 23. Decisões que precisam ser tomadas

As seguintes questões devem ser resolvidas com base nos documentos e no código reais do Kamelon antes da implementação definitiva.

| Questão | Por que importa | Direção recomendada |
|---|---|---|
| Quais formatos atuais de `SESSION.md` e `PLAN.md` precisam ser suportados? | Evita projetar o parser sobre exemplos que não correspondem à prática. | Inventariar fixtures reais primeiro. |
| Quais entidades precisam de parsing tipado no MVP? | Evita construir um parser genérico sem necessidade. | Começar por estado atual e tarefa ativa. |
| Frontmatter YAML será utilizado? | Afeta formato e compatibilidade dos documentos. | Não exigir na primeira versão sem validação. |
| Como os status de tarefas são representados hoje? | Evita duplicar ou migrar estado indevidamente. | Preservar o contrato atual e formalizar depois. |
| `MAP.md` será manual ou gerado? | Define política de escrita e fonte de verdade. | Se gerado, tratar como artefato derivado. |
| Qual biblioteca Markdown será adotada? | Afeta AST, posições e patches. | Avaliar por testes de preservação. |
| Qual política de symlinks será utilizada? | Afeta segurança e instalações existentes. | Restringir por padrão; documentar exceções necessárias. |
| Como o histórico será integrado? | Evita criar dois logs concorrentes. | Reutilizar o mecanismo canônico do Kamelon. |

## 24. Decisões que não devem ser antecipadas

Não fazem parte do primeiro incremento, salvo necessidade demonstrada:

- embeddings e busca semântica;
- banco SQLite obrigatório;
- watcher permanente de filesystem;
- parser AST de código-fonte para várias linguagens;
- reescrita automática de todos os documentos;
- migração obrigatória de Markdown para YAML/JSON;
- sincronização bidirecional entre vários formatos canônicos;
- edição concorrente entre múltiplos agentes e processos;
- geração automática de documentos por LLM dentro da Camada Documental.

Essas possibilidades podem ser avaliadas depois que os contratos e operações básicas estiverem estáveis.

---

# 25. Diretriz final

A Camada Documental existe para permitir que o Kamelon trabalhe diretamente com a estrutura de conhecimento que sustenta o desenvolvimento.

Markdown continua sendo o formato humano e documental. Código JavaScript (tipado por JSDoc) fornece os mecanismos para ler, estruturar, validar e atualizar informações com previsibilidade. O Kamelon Core utiliza essas capacidades para conduzir o processo. CLI e MCP apenas disponibilizam os casos de uso às pessoas e aos agentes.

A evolução não deve transformar os documentos em detalhes internos de um programa nem obrigar o usuário a abandonar sua transparência. O objetivo é preservar o que já fez o Kamelon funcionar e acrescentar uma camada operacional capaz de reduzir dependência da memória do agente, manter continuidade e tornar o processo verificável.

**Os documentos descrevem o projeto. A Camada Documental os torna operacionais. O Core conduz o processo. O usuário mantém a direção. A IA potencializa o trabalho.**
