# MOTOR_DEV — Oficina do Motor Kamelon

> Este diretório (`dev/`) **nunca embarca** nos artefatos do usuário.
> Está isolado por 3 comportas: `files[]` do npm, `.gitattributes export-ignore`, allowlist dos instaladores.

## Contrato de Desenvolvimento

Aqui o motor vira o **produto** e o protocolo Kamelon adapta-se a este repositório:

- O fluxo **Setup→Análise→Planejamento→Execução** é substituído por um ciclo mais leve: **Issue → Decisão → Etapa → Prova → Arquivamento**.
- `AGENTS.md` e `.agents/` **são** o produto — podem ser alterados **exclusivamente** sob etapa aprovada do `dev/PLAN.md`.
- Nada é implementado sem evidência ("você verá X" + comando + saída esperada).
- Nenhuma issue avança sem decisão registrada (breve, em `dev/CONTEXT.md` ou no próprio arquivo da issue).
- **Toda entrega traz um roteiro "Como validar"** — passos concretos do que o humano deve testar, ver ou mexer para validar (comando para rodar + o que esperar). Sem roteiro, a entrega está incompleta.

## Como usar

1. **Diagnóstico automático:** antes de qualquer ação, execute `node scripts/dev-health.js` (leia `dev/skills/dev/health/SKILL.md` para o formato). O resultado mostra skills vivas, gate, issues pendentes e a última ação. Se houver oportunidades, apresente-as antes de prosseguir.
2. Leia `dev/SESSION.md` e `dev/PLAN.md` para entender o estado atual.
3. Verifique `dev/CONTEXT.md` para ADRs antes de reabrir decisões.
4. Skills da oficina estão em `dev/skills/`. Use `read` para carregar uma skill específica (ex.: `dev/skills/find-issues/SKILL.md`).
5. Para propor mudança no motor, registre o sintoma, a evidência reproduzível e o critério de aceite.

## Skills da Oficina

Skills vivas (ver `dev/manifest.json` para o inventário completo):

| Nome | Descrição |
|---|---|
| `dev:health` | Varredura automática do ecossistema na abertura da sessão |
| `find-issues` | Auditoria crítica do motor: levanta problemas reais com evidência reproduzível |
| `release-verify` | Auditoria pré-release executável com `node scripts/release-check.js` |