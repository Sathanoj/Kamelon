# K-27 — `dev:health` só no papel: a varredura da oficina nunca rodou

- **Status:** em execução — entrega pronta (aguardando aceite)
- **Severidade:** médio
- **Arquivos:** `scripts/dev-health.js` (novo), `scripts/release-check.js`, `dev/skills/dev/health/SKILL.md`, `dev/MOTOR_DEV.md`, `dev/skills/README.md`, `test/kamelon.test.js`
- **Origem:** análise da oficina (2026-12-23) · etapa `E36`

## Sintoma
`dev/MOTOR_DEV.md` manda rodar `dev:health` antes de qualquer ação, mas a skill só descreve a varredura em texto — não existe comando executável. Nenhuma sessão do ciclo K-19 rodou a varredura. Além disso, o índice `dev/issues/README.md` acumulou divergência: K-20 a K-24 continuavam marcadas como `decidida` mesmo depois de arquivadas.

## Evidência
```bash
$ ls scripts/
release-check.js                 # não existe dev-health.js

$ rg -n "dev:health" dev/MOTOR_DEV.md dev/CONTEXT.md
dev/MOTOR_DEV.md:17: ... leia dev/skills/dev/health/SKILL.md e execute a varredura.
dev/CONTEXT.md:22: ... instrui a IA a rodar dev:health antes de qualquer ação ...

$ ls dev/issues/*.md | grep -c .    # índice vs _arquivo divergia (K-20..K-24)
```

## Causa (hipótese)
A skill nasceu como especificação (ADR-006). O `release-check` valida o manifesto (skills mortas/órfãs) mas não o índice de issues — então a oficina podia ficar "cega" sem que o gate acusasse.

## Impacto
O dono do motor deixa de perceber que a oficina está ativa: plano, sessão e issues existem, mas a varredura que os resume nunca é executada. Divergência de índice passa despercebida.

## Opções de correção
- **A.** `scripts/dev-health.js` (somente leitura) espelha a skill **e** o `release-check` verifica o índice de issues. *(recomendada)*
- **B.** transformar em comando `kamelon health` — fica no CLI do usuário, que não é a oficina.
- **C.** desistir da skill e viver sem varredura.

## Critério de aceite (observável)
`node scripts/dev-health.js` imprime skills vivas/mortas/órfãs, gate (com `--gate`), issues abertas e última ação; `--json` estável; `exit 0` mesmo com oportunidades; `release-check` acusa issue aberta fora do índice ou arquivada que ainda parece ativa.

## Decisão
**A** — `scripts/dev-health.js` executável + checagem de índice no gate. Etapa `E36`.
