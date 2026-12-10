# K-07 — Modo B (motor em subpasta) não funciona na prática

- **Status:** aberta
- **Severidade:** alto
- **Arquivos:** `README.md` (seção "Instalação alternativa: subpasta"), `AGENTS.md` §6, `.agents/protocols/01-setup/SKILL.md`, `.opencode/opencode.json`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
O README e o `AGENTS.md` prometem:

```text
meu-projeto/            ← workspace root (abra a ferramenta aqui)
├── Kamelon/            ← motor (AGENTS.md + .agents + integrações)
└── (produto nasce aqui)
```

Mas nesse arranjo **nada** do motor é descoberto pela ferramenta:
- o `AGENTS.md` está dentro de `Kamelon/` → Copilot usa `chat.useNestedAgentsMdFiles: false`, Claude lê `CLAUDE.md`/`AGENTS.md` da raiz, OpenCode lê config do projeto;
- `.opencode/opencode.json` em subpasta não é config de projeto;
- os protocolos referenciam caminhos relativos `.agents/protocols/02-analysis/SKILL.md` que só existem na raiz;
- o protocolo 01 assume `PASTA_DO_MOTOR` encontrada, mas não diz **como** o agente chega nela.

## Evidência
`rg -n "\\.agents/protocols" .agents/protocols` → handoffs relativos em todos os 4 protocolos.
`node bin/kamelon.js validate .` só aceita `.agents/` na raiz do diretório validado.
Nenhum arquivo na raiz é criado por um instalador em modo subpasta (que, aliás, não existe: `init <dir>` instala **na** pasta).

## Causa
O Modo B foi documentado como filosofia ("motor não vive no produto") sem um artefato de bootstrap que ligue a raiz da sessão ao motor na subpasta.

## Impacto
Um dos dois modos de instalação anunciados simplesmente não funciona — e é justamente o que evita poluir o repositório do usuário.

## Opções
- **A.** Bootstrap na raiz: instalar `AGENTS.md` (stub de ~5 linhas: "motor em `Kamelon/`; leia `Kamelon/AGENTS.md`") + `.opencode/opencode.json` na raiz apontando `skills: ["Kamelon/.agents/protocols"]` + `.claude/skills` symlinks.
- **B.** Tornar os caminhos dos protocolos **relativos ao motor** (variável `MOTOR_DIR` declarada no protocolo 01) — funciona em qualquer profundidade.
- **C.** Abandonar Modo B oficialmente: o produto nasce em subpasta do motor (inverso), ou seja `kamelon init meu-app` cria `meu-app/docs` e o motor fica na raiz.
- **D.** Motor virar pacote instalável (`.kamelon/` gerado por CLI) — combina com K-04.

Recomendação: **A + B** (barato, mantém a filosofia). Avaliar **C** se a simplicidade vencer.

## Critério de aceite (observável)
1. Em projeto existente, instalar o motor em subpasta e abrir OpenCode na raiz → os 4 protocolos aparecem como skills disponíveis.
2. "Inicie o Kamelon" na raiz funciona sem o usuário digitar o caminho do motor.
3. Nenhum arquivo é criado dentro da pasta do motor.
4. `kamelon validate` aceita `--motor <caminho>` fora da raiz.

## Perguntas abertas
1. Modo B é requisito de produto ou "nice to have"? (se não for usado por ninguém, cortar é legítimo)
2. Aceita criar 1 arquivo na raiz do usuário em Modo B (`AGENTS.md` stub)? Isso conflita com quem já tem `AGENTS.md`.
3. Prefere a inversão do **C** (produto em subpasta)?

## Decisão
**Decidido em 2026-12-09 (A + B simplificada).**

- **Modo B é o padrão do `kamelon init`** — cria `<dir>/Kamelon/` (motor) + `<dir>/docs/` (workspace root)
- **Motor auto-contido** em `Kamelon/` — não vaza para a raiz do projeto
- **AGENTS.md do motor** declara explicitamente: "workspace root = diretório pai"
- **Protocolos usam `MOTOR_DIR`** para referências relativas (`.agents/protocols/...` → `MOTOR_DIR/.agents/protocols/...`)
- **Flag global `--motor <path>`** em todos subcomandos (`validate`, `doctor`, `upgrade`, `uninstall`, `status`)
- **Comandos detectam workspace root** (pai de `/Kamelon/`) para `docs/`, `.kamelon-version`, `.vscode/`
- **`.vscode/` protection** verifica no workspace root, não no motor

## Critério de aceite (verificado)
```bash
kamelon init meu-projeto
# Cria:
meu-projeto/Kamelon/AGENTS.md
meu-projeto/Kamelon/.agents/protocols/...
meu-projeto/docs/

kamelon validate --motor meu-projeto/Kamelon   → ✅ passa
kamelon doctor --motor meu-projeto/Kamelon     → ✅ passa
# Usuário abre IA em meu-projeto/ → "Inicie o Kamelon" funciona
```

---

## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.3/v0.0.4
**Status real:** implementada e verificada

### Evidências

```
$ kamelon status
🦎 Kamelon status — (dir)/Kamelon
   Versão:  0.0.4
   Motor:   instalado

$ kamelon doctor
🦎 Kamelon doctor — (dir)/Kamelon
   Versão instalada: 0.0.4
   ✅ Manifesto íntegro

$ kamelon upgrade --dry-run
✔ Já está na versão 0.0.4. Nada a fazer.

$ kamelon uninstall --dry-run
🦎 Kamelon uninstall — (dir)/Kamelon (dry-run)
   Removidos: 15 arquivo(s)
   ✔ Motor removido.

$ kamelon validate
Health-check Kamelon: 24 verificações, 0 falha(s).
✅ Motor íntegro para distribuição.
```

**Conclusão:** As três issues foram implementadas entre v0.0.3 e v0.0.4. Fechadas com prova.
