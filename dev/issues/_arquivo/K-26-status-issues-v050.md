# K-26 — Status de K-09..K-15 congelado desde a v0.5.0

- **Status:** corrigida (2026-12-12 — vereditos registrados abaixo)
- **Severidade:** médio
- **Arquivos:** `dev/issues/K-09*.md`, `K-10*.md`, `K-13*.md`, `K-14*.md`, `K-15*.md`
- **Milestone:** v0.6.1

## Síntese
- Cinco issues da análise de 2026-12-07 ficaram com status `aberta`/`parcial` mesmo depois das entregas que as endereçavam (v0.5.0: contratos CQ, `validate` 45 checks, comunidade; v0.5.1: CI com instaladores).
- O índice chegou a afirmar que estavam arquivadas — o que escondeu o problema por duas releases.

## Evidência coletada em 2026-12-12

| Issue | Sintoma original | Evidência no disco hoje |
|---|---|---|
| K-09 | governança só em prosa | `kamelon validate` (45 checks) + `kamelon check-docs` (CQ-1..6) existem; "todo RFx coberto" continua prosa |
| K-10 | regras duplicadas em 4 lugares | `AGENTS.md` §5 é fonte única; protocolos 03/04 referenciam por ID (4 e 6 menções a CQ-N) |
| K-13 | CI não testa instaladores; 2 validadores | CI com jobs `release-check`, `motor`, `install`, `installer`, `install-sem-git`, `install-windows`; `validate.py` removido |
| K-14 | `validate` aprova instalação parcial | `lib/validate.js` exige `.opencode/opencode.json`, `.claude-plugin/marketplace.json` e schema |
| K-15 | licença indefinida, sem comunidade | `LICENSE`/`NOTICE` Apache-2.0, `CONTRIBUTING`, `SECURITY`, `CoC`, `CHANGELOG`, templates de issue/PR |

## Pendente
- Revisar cada uma com o dono do projeto e escrever o veredito (`corrigida` ou `aberta` com o que falta).
- Arquivar as corrigidas; reescrever o escopo das que continuarem abertas.

## Vereditos (2026-12-12)

| Issue | Veredito | Base |
|---|---|---|
| K-10 | **corrigida** — arquivada | `AGENTS.md` §5 é fonte única; protocolos 03/04 citam `CQ-N` por ID |
| K-13 | **corrigida** — arquivada | CI com `installer`, `install-sem-git`, `install-windows`; `validate.py` removido, validador único em Node |
| K-14 | **corrigida** — arquivada | `lib/validate.js` exige `.opencode/opencode.json`, `.claude-plugin/marketplace.json` e valida o schema |
| K-15 | **corrigida** — arquivada | `LICENSE`/`NOTICE` Apache-2.0, CONTRIBUTING, SECURITY, CoC, CHANGELOG, templates de issue/PR |
| K-09 | **aberta com escopo reduzido** | `check-docs` cobre 7 itens; restam cobertura `RFxx`, `[x]` sem Prova, `[x]` sem validação humana e CQ-6 por etapa |
