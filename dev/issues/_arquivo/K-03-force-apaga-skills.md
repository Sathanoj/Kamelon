# K-03 — `--force` apaga `.agents/skills/` de terceiros (perda de dados)

- **Status:** corrigida (2026-12-09)
- **Severidade:** alto
- **Arquivos:** `lib/install.js` (`installOne` → `fs.rmSync(dst, { recursive: true })`), `install.sh` (`rm -rf "$DEST/$item"`), `install.ps1` (`Remove-Item -Recurse`)
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
O README instrui o usuário a instalar habilidades de terceiros em `.agents/skills/`. Um `kamelon init --force` seguinte **apaga tudo** que não pertence ao motor.

## Evidência
```
$ mkdir -p w1/.agents/skills/minha-skill && echo "…" > w1/.agents/skills/minha-skill/SKILL.md
$ cd w1 && node bin/kamelon.js init --force
    + .agents (force)

$ ls .agents/skills
README.md          # ← minha-skill desapareceu
```

## Causa
O "item" da instalação é o diretório inteiro (`.agents`). `compare()` compara o diretório todo; qualquer arquivo extra do usuário faz o diretório **divergir**; com `--force`, o diretório inteiro é removido e recopiado.

## Impacto
Perda irreversível de habilidades de terceiros e de customizações de protocolo. A regra de produto "camuflar, não invadir" vale para `.vscode/` mas **não** para a própria pasta do motor, que é justamente onde o README manda o usuário escrever.

## Opções de correção
- **A.** `--force` só sobrescreve os arquivos **do motor** (lista/manifest), nunca remove arquivos desconhecidos. Exige K-04.
- **B.** Backup automático (`issues-backup`/`.agents/.backup-<ts>/`) antes de qualquer `rm -rf`.
- **C.** Passar `.agents` de "tudo ou nada" para cópia **por arquivo** com 3 estados (novo / igual / divergente), perguntando ou pulando.
- **D.** Instalar o motor em subpasta própria (`.kamelon/`) e deixar `.agents/` só para skills — muda a arquitetura de integração (OpenCode/Claude apontariam para `.kamelon/`).

Recomendação: **C + B** (por arquivo, com backup), e a decisão de **D** fica acoplada a K-07 e K-04.

## Critério de aceite (observável)
1. Com `.agents/skills/minha-skill` presente, `init --force` **preserva** a skill e atualiza os arquivos do motor.
2. Se algum arquivo do motor foi editado pelo usuário, ele é preservado (ou salvo em backup) — nunca silenciosamente destruído.
3. Saída do CLI lista o que mudou por arquivo (`+ novo`, `= idêntico`, `! preservado`, `↻ atualizado`).

## Perguntas abertas
1. Arquivo do motor editado pelo usuário: **preservar**, **sobrescrever** ou **perguntar**?
2. Aceita backup automático (pasta extra no projeto) ou prefere só `--backup` explícito?
3. `--force` deveria deixar de existir e virar `--upgrade`, que só toca o que é do motor?

## Decisão
**Corrigido em 2026-12-09 (opção C + contagem de preservados; backup ficou para K-04).**

- Instalação passou de "diretório tudo-ou-nada" para **arquivo por arquivo**.
- `--force` sobrescreve **somente** arquivos divergentes do motor; arquivos desconhecidos nunca são tocados.
- Saída lista o que aconteceu e quantos arquivos do usuário foram preservados.

## Resultado (prova)
```
$ # projeto com .agents/skills/minha-skill + AGENTS.md modificado
$ node bin/kamelon.js init . --force
    ↻ AGENTS.md (1 atualizado(s))
    ↻ .agents (1 atualizado(s) · 9 idêntico(s))
      · 1 arquivo(s) seu(s) preservado(s) em .agents/

$ ls .agents/skills
minha-skill  README.md          # ← preservada
```
Teste automatizado: "`--force` atualiza arquivo do motor e PRESERVA skills de terceiros" (Node) e "install.sh --from instala e preserva skill do usuário" (bash).

## Ainda aberto
- Backup automático antes de sobrescrever (opção B) → acoplar em K-04 (`--backup`).


---
## Prova de fechamento
**Data:** 2026-12-09
**Versão:** v0.0.2/v0.0.3
**Método:** verificação por commit e teste. Commits: 7bcdf82 feat: auto-detecção do motor em Kamelon/ + npm publish v0.0.3;9dcc0df docs(readme): corrige o exemplo de release e a vitrine de projetos;81563df ci: fix validate workflow para nova estrutura Kamelon/;e552763 feat(k07): Modo B (subpasta) funcional — motor em <dir>/Kamelon/, produto na raiz;1fb8d99 feat(manifest): adiciona .agents/.manifest.json, doctor, upgrade, uninstall, status (K-04);
