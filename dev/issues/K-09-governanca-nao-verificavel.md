# K-09 — Governança não é verificável por máquina (só por prosa)

- **Status:** aberta
- **Severidade:** alto
- **Arquivos:** `AGENTS.md` §5, `.agents/protocols/03-planning/SKILL.md`, `.agents/protocols/04-execution/SKILL.md`, `lib/validate.js`, templates em `assets/`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
Todo o diferencial do Kamelon é contratual e **só o LLM pode cumprir**:
- dupla aprovação (`[~]` → `[x]`) é texto em markdown;
- anti-placeholder (`<!-- ... -->` restante) não é detectado por ninguém;
- "todo `RFx` do BRD coberto por ao menos uma etapa" é auto-checagem textual;
- "critério observável, sem 'quando suportado'" é promessa;
- estado da sessão vive em `docs/SESSION.md` (texto livre, sem schema).

Nenhum comando responde: *este projeto está em conformidade com o protocolo?*

## Evidência
`lib/validate.js` valida **apenas o motor** (JSONs, frontmatter dos `SKILL.md`, referências). Não existe comando que leia `docs/` de um projeto.
`rg -n "RF\\d|PLAN.md" lib bin` → nada fora de `validate` de assets.

## Impacto
As três promessas comerciais do produto ("disciplina de processo", "prova registrada", "resultado visível") dependem da boa-fé de um modelo probabilístico. Um humano não tem como auditar em segundos, e um projeto gerado pode parecer em conformidade estando vazio.

## Proposta
1. **Status legível por máquina** no `PLAN.md`: `- **Status:** [~]` já ajuda; padronizar prefixo fixo (`Status: [x]`) e etapa (`### Etapa N:`), ou migrar para `docs/plan.json` com render markdown.
2. **`kamelon check`** (ou `check-docs`) no projeto do usuário, validando:
   - `docs/` tem `CONTEXT.md`, `SESSION.md`, `BRD.md`, `TRD.md`, `PLAN.md` com as seções obrigatórias;
   - `Estado Atual` ∈ {ANALYSIS, PLANNING, EXECUTION, DONE} e `Etapa Ativa` coerente;
   - todo `RFxx` do BRD citado em pelo menos uma etapa;
   - nenhuma etapa `[x]` sem campo **Prova** preenchido;
   - nenhum `<!--` sobrando nos campos essenciais (anti-placeholder);
   - nenhuma etapa `[~]`/`[x]` sem **Critério de Aceite** não-vago (blacklist: "quando suportado", "se necessário", "ou similar");
   - `[x]` exige `Validação Humana: validada` no `SESSION.md`.
3. **Hook opcional** (pre-commit ou step de CI no projeto do usuário) rodando `kamelon check`.

## Opções de formato
- **A.** Continuar markdown puro e parsear com regex (frágil, mas zero fricção).
- **B.** Markdown com **frontmatter YAML** por etapa (robusto, ainda legível).
- **C.** `docs/plan.yaml` + render de `PLAN.md` (mais robusto, dobra a superfície).
- **D.** `docs/state.json` mantido pela CLI (`kamelon step start|done|reject`), com `PLAN.md` como view.

Recomendação: **B** agora (compatível com o que existe), evoluindo para **D** quando houver CLI de verdade.

## Critério de aceite (observável)
1. `kamelon check` em projeto conforme → `✅ 0 problemas`.
2. No projeto "pingpong" (exemplo real), `kamelon check` aponta qualquer inconsistência real.
3. Marcando uma etapa como `[x]` sem prova → `check` falha com mensagem que aponta a linha.
4. Removendo um `RFxx` da cobertura → `check` falha.

## Perguntas abertas
1. Quem é a autoridade de estado: `SESSION.md` (hoje) ou um `state.json` gerado?
2. `check` deve ser **bloqueante** (impede a IA de avançar) ou só diagnóstico?
3. Quer que o motor instrua a IA a rodar `kamelon check` antes de cada entrega (protocolo 04, passo 3.5)?
4. Isso entra antes ou depois do K-04 (upgrade)?

## Decisão
<!-- preencher -->
