# Habilidades (Skills) do Kamelon

Esta pasta guarda **habilidades reais** — capacidades específicas que o agente invoca sob demanda para tarefas pontuais (gerar um PDF, montar uma planilha, refatorar código, etc.).

## Diferença entre Protocolo e Habilidade

| | `protocols/` | `skills/` |
|---|---|---|
| **O que é** | Processo linear do ciclo de engenharia | Capacidade pontual e reutilizável |
| **Quando roda** | Sempre, em ordem (Setup → Execução) | Sob demanda, quando a tarefa pede |
| **Exemplo** | `02-analysis` (entrevista de escopo) | `pdf` (gerar documento do BRD) |

## Regras

1. **Opcionais:** o ciclo do Kamelon funciona sem nenhuma habilidade instalada.
2. **Invocação:** o protocolo chama a habilidade pelo nome da pasta (ex.: `.agents/skills/pdf/SKILL.md`).
3. **Ausência:** se a habilidade não existir, o protocolo segue sem ela.
4. **Formato:** toda habilidade segue o padrão aberto Agent Skills — pasta com `SKILL.md` e frontmatter (`name`, `description`).

## Instalação

Copie a pasta da habilidade desejada para cá. Exemplos de fontes: [anatelgovbr/ai-skills](https://github.com/anatelgovbr/ai-skills), [anthropics/skills](https://github.com/anthropics/skills).
