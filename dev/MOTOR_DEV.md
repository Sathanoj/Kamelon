# MOTOR_DEV — Oficina do Motor Kamelon

> Este diretório (`dev/`) **nunca embarca** nos artefatos do usuário.
> Está isolado por 3 comportas: `files[]` do npm, `.gitattributes export-ignore`, allowlist dos instaladores.

## Contrato de Desenvolvimento

Aqui o motor vira o **produto** e o protocolo Kamelon adapta-se a este repositório:

- O fluxo **Setup→Análise→Planejamento→Execução** é substituído por um ciclo mais leve: **Issue → Decisão → Etapa → Prova → Arquivamento**.
- `AGENTS.md` e `.agents/` **são** o produto — podem ser alterados **exclusivamente** sob etapa aprovada do `dev/PLAN.md`.
- Nada é implementado sem evidência ("você verá X" + comando + saída esperada).
- Nenhuma issue avança sem decisão registrada (breve, em `dev/context.md` ou no próprio arquivo da issue).

## Como usar

1. Leia `dev/SESSION.md` e `dev/PLAN.md` ao iniciar.
2. Verifique `dev/context.md` para ADRs antes de reabrir decisões.
3. Skills da oficina estão em `dev/skills/`. Use `read` para carregar uma skill específica (ex.: `dev/skills/find-issues/SKILL.md`).
4. Para propor mudança no motor, registre o sintoma, a evidência reproduzível e o critério de aceite.

## Skills da Oficina

| Skill | Descrição |
|---|---|
| `find-issues` | Auditoria crítica do motor: levanta problemas reais com evidência reproduzível |
| `release-verify` | Auditoria pré-release: integridade, português, consistência, versionamento |