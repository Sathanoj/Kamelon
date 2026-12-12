# K-17 — Histórico de ciclos/docs é destrutível e o contexto não tem teto

- **Status:** corrigida (2026-12-12 — E21..E25, corrigida (2026-12-12 — aceite humano E21..E26))
- **Severidade:** médio
- **Arquivos:** `.agents/protocols/01-setup/SKILL.md`, `.agents/protocols/02-analysis/SKILL.md`, `assets/SESSION.md`, `assets/CONTEXT.md`, `AGENTS.md` §7
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
1. **Protocolo 01 materializa sem guarda**: copia `assets/SESSION.md`/`assets/CONTEXT.md` para `docs/` sem verificar se já existem. Retomar uma sessão é seguro (o `AGENTS.md` manda ler o `SESSION.md` primeiro), mas um `/setup` manual ou uma reexecução pode zerar estado validado.
2. **Ciclo de feedback destrutivo**: `AGENTS.md` §7 manda voltar a `/brd` para novas melhorias — nada diz o que fazer com o `BRD.md`/`TRD.md`/`PLAN.md` anteriores (v2 sobrescreve v1?).
3. **`SESSION.md` sem histórico**: só campos "última ação"; sem data, sem log append-only. Sessão interrompida = perda do raciocínio.
4. **`CONTEXT.md` sem teto**: "resumo vivo" cresce indefinidamente. Em projeto de 6 meses, cada sessão paga o custo em tokens — contradiz a promessa de economia.
5. **Sem digest de retomada**: não há como reconstruir contexto barato (`kamelon status`).

## Evidência
`rg -n "archive|histórico|history|append" .agents AGENTS.md` → nada.
`assets/CONTEXT.md` tem 20 linhas de template e nenhuma instrução de poda/limite.

## Impacto
Perda de documentação aprovada pelo cliente (caro: BRD é decisão de negócio) e degradação da economia de tokens justamente em projetos longos — o cenário em que o motor deveria brilhar.

## Proposta
- **Guarda de setup**: se `docs/SESSION.md` existe, protocolo 01 **não** sobrescreve; retoma e pergunta se quer reiniciar o ciclo.
- **`docs/archive/<AAAA-MM-DD>-<fase>.md`** ao iniciar novo ciclo; `PLAN.md` mantém apenas o ciclo ativo (link para o arquivo).
- **`SESSION.md` como diário**: `## Log` append-only (`- 2026-12-07 14:20 · Etapa 3 [~] · prova: npm test (12 pass)`).
- **Teto de `CONTEXT.md`** (ex.: ≤120 linhas) + regra de poda: decisões antigas vão para `docs/adr/NNN-titulo.md`.
- **`kamelon status`**: imprime estado + etapas + última prova em ≤ 15 linhas (digest para nova sessão).

## Decisão (2026-12-12)
Cinco etapas; todas as escolhas abaixo confirmadas pelo dono do projeto:

| Item | Decisão | Etapa |
|---|---|---|
| Guarda de setup | protocolo 01 só materializa em `docs/` vazio; com `SESSION.md` presente, retoma e pergunta | E21 |
| Arquivo do ciclo | `docs/archive/<AAAA-MM-DD>-<nome>/` com BRD/TRD/PLAN; comando `kamelon cycle archive <nome>` | E22 |
| Diário no SESSION | `## Log` append-only, uma linha por etapa; rotação em **40 entradas** (`kamelon log rotate`) | E23/E26 |
| Formato do arquivo morto | **markdown**, não SQLite — medido: 5,9 KB gzip × 13,1 KB do `.db`, sem diff no git, `sqlite3` ausente, `node:sqlite` exige Node ≥22.5 | E26 |
| Teto do CONTEXT | **200 linhas**, meta **120** (200 ≈ 3,9k tokens, menos que o PLAN real de 4,5k) | E24/E26 |
| ADRs | `docs/adr/NNN-titulo.md` para decisão com alternativas; linha de índice para decisão de uma frase | E24 |
| `kamelon status` | corrigido: lê o campo real e conta por etapa; digest ≤ 15 linhas | E25 |

## Progresso
- [~] E21 — guarda de setup (protocolo 01)
- [~] E22 — `kamelon cycle archive` + §7 do `AGENTS.md` + guarda de ciclo no protocolo 02
- [~] E25 — `status` corrigido
- [~] E23 — log append-only no `SESSION.md`
- [~] E24 — teto do CONTEXT + `docs/adr/`
- [~] E26 — rotação do diário em 40 + teto de 200 (ADR-008)

## Critério de aceite (observável)
1. Rodar setup com `docs/` existente não altera nenhum arquivo (prova: `git status` limpo / hashes iguais).
2. Iniciar segundo ciclo cria `docs/archive/…` com os documentos anteriores preservados.
3. `SESSION.md` acumula log com data por etapa.
4. `CONTEXT.md` acima do teto → aviso (na IA e/ou no `check` de K-09).

## Perguntas abertas
1. Arquivar por **data** ou por **ciclo** (`docs/archive/v2/…`)? → **data** (`docs/archive/<AAAA-MM-DD>-<nome>/`).
2. Teto de `CONTEXT.md`: 100, 120 ou 200 linhas? → **200**, meta 120.
3. O log do `SESSION.md` deve crescer para sempre ou ser resumido a cada N etapas? → **rotaciona em 40 entradas**, excedente em `docs/archive/log-<ano>.md`.
4. `docs/adr/` já agora ou ADR continua uma seção do `CONTEXT.md`? → **`docs/adr/`** para decisão com alternativas; índice de uma linha para decisão curta.
5. SQLite para o arquivo morto? → **não**: medido em 2.000 entradas, o `.db` ocupa 2,2× mais comprimido, não tem diff e exige ferramenta. Ver ADR-008 em `dev/CONTEXT.md`.

## Decisão
Registrada em [Decisão (2026-12-12)](#decisão-2026-12-12); as quatro perguntas acima estão respondidas ali. E23 e E24 seguem abertas.
