---
name: 02-analysis
description: Conduz entrevistas iterativas de negócio (BRD) e arquitetura técnica (TRD), ou mapeia uma codebase existente.
---

# Protocolo 02: Análise e Modelagem do Software

## Objetivo
Eliminar todas as ambiguidades de negócio e arquitetura antes que qualquer plano ou código seja escrito.

## Caminho A: Projeto Novo
### Etapa 2.1 — Entrevista de Negócio (`docs/BRD.md`)
1. Peça ao usuário para descrever a ideia inicial (caso ainda não tenha descrito).
2. Analise as lacunas e faça de **4 a 6 perguntas objetivas e numeradas** cobrindo:
   - Problema central e público-alvo / usuário final.
   - Funcionalidades obrigatórias do MVP (Versão 1).
   - O que fica explicitamente **fora** do escopo (Não-Objetivos).
   - Regras de negócio críticas, estados e fluxos principais.
3. Repita o ciclo de perguntas curtas somente se houver pontos críticos em aberto.
4. Quando o escopo estiver fechado, gere `docs/BRD.md` (Visão Geral, Escopo MVP vs. Fora de Escopo, Requisitos Funcionais `RF01..RFN`, Regras de Negócio) e **peça aprovação explícita**.

### Etapa 2.2 — Entrevista Técnica (`docs/TRD.md` + `docs/CONTEXT.md`)
1. Após aprovação do `BRD.md`, faça de **4 a 6 perguntas técnicas** adaptadas ao domínio do projeto:
   - Linguagem, framework ou engine preferida (ou ofereça 2 opções recomendadas com prós e contras).
   - Persistência de dados (banco relacional, SQLite, arquivos locais, estado em memória).
   - Plataforma alvo (Linux, Windows, Web, Mobile), autenticação ou integrações externas.
   - Padrão arquitetural desejado (ex.: monolito modular, MVC, ECS, Clean Architecture).
2. Com as respostas, gere:
   - `docs/TRD.md`: Stack escolhida, árvore de diretórios do código-fonte, modelagem de dados/entidades, fluxos técnicos e tratamento de erros.
   - `docs/CONTEXT.md`: Resumo vivo da stack, arquitetura, comandos de build/test e convenções.
3. **Peça aprovação explícita** de `TRD.md` e `CONTEXT.md`.

## Caminho B: Projeto em Andamento
1. **Varredura Não-Destrutiva:** Leia a árvore de diretórios, arquivos de configuração/dependências e os módulos principais do código existente. **Não edite código.**
2. **Documentação Reversa:** Preencha `docs/CONTEXT.md` com stack real, arquitetura identificada, padrões adotados, comandos de build/test e pontos de atenção/débitos técnicos.
3. Apresente o resumo mapeado ao usuário, peça validação e pergunte qual **nova funcionalidade ou refatoração** ele deseja construir agora (gerando um mini-escopo em `docs/BRD.md` se necessário).

## Transição de Estado (Portão 2)
Somente após o usuário aprovar os documentos da análise:
- Atualize `docs/SESSION.md` para `Estado Atual: PLANNING`.
- Passe imediatamente para `.agents/protocols/03-planning/SKILL.md`.