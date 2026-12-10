# PLAN — Plano da Oficina

## Legenda
- `[ ]` — pendente
- `[~]` — em execução
- `[x]` — concluída (com prova)

---

## Etapas

### E1 — Estrutura da oficina (MOTOR_DEV)
**Dependências:** nenhuma
**Descrição:** Criar `dev/` com MOTOR_DEV.md, SESSION.md, CONTEXT.md, PLAN.md e skills + ajustar comportas anti-vazamento + AGENTS.md.
**Critério de aceite:** `validate` 24/0 · `npm pack --dry-run --json` sem `dev/` · `git archive` sem `dev/` · `AGENTS.md` roteia para `MOTOR_DEV`
**Prova:**
```bash
# validate
$ node bin/kamelon.js validate .
Health-check Kamelon: 24 verificações, 0 falha(s).
✅ Motor íntegro para distribuição.

# npm test
$ npm test
ℹ pass 33  ℹ fail 0  ℹ skip 1 (rede)

# npm pack sem dev/
$ node -e "const c=require('child_process');const j=JSON.parse(c.execSync('npm pack --dry-run --json 2>/dev/null',{encoding:'utf8'}));const l=(Array.isArray(j)?j:(j.files||[])).filter(f=>f.filename&&f.filename.startsWith('dev/'));process.exit(l.length||0)"
✅ Nenhum arquivo dev/ no npm pack

# git archive sem dev/
$ git archive --format=tar HEAD dev/ | tar -t 2>/dev/null || echo "✅ dev/ não existe em HEAD (export-ignore)"

# AGENTS.md roteia para MOTOR_DEV
$ grep -A2 "MOTOR_DEV" AGENTS.md
### Modo especial: MOTOR_DEV
Se dev/SESSION.md existir e declarar "Modo: MOTOR_DEV", ignore o protocolo abaixo e leia dev/MOTOR_DEV.md
```
✅ Aceite verificado.

**Proposta skill find-issues** — Criar `dev/skills/` com README + `find-issues/SKILL.md` conforme contrato definido.
**Critério de aceite:** `dev/skills/README.md` com índice · `dev/skills/find-issues/SKILL.md` com frontmatter válido · `validate` 24/0

---

### E2 — Verificar K-04 (upgrade), K-06 (marketplace), K-07 (subpasta)
**Dependências:** E1
**Descrição:** As três foram implementadas na v0.0.3/v0.0.4. Rodar prova de que funcionam, registrar, arquivar.
**Critério:** cada uma com comando + saída que comprove que o motor se comporta conforme a issue pedia.
**Prova:** `npm test` · `validate` 24/0 · kamelon status --motor <dir> com subpasta · upgrade --dry-run · doctor

---

## Backlog — Issues abertas (pendentes)

| ID | Título | Severidade | Depende |
|---|---|---|---|
| (E2) K-04 | Upgrade/manifest/doctor/uninstall/status | alto | E1 |
| (E2) K-06 | Marketplace schema `plugins[]` | médio | E1 |
| (E2) K-07 | Modo B subpasta `Kamelon/` + auto-detecção | alto | E1 |
| K-09 | Governança não verificável por máquina | alto | K-10 |
| K-10 | Regras duplicadas (AGENTS.md × protocolos) | médio | — |
| K-11 | Sem checkpoint de git por etapa (rollback) | médio | — |
| K-13 | Validadores divergentes + CI sem instaladores | médio | — |
| K-14 | validate aprova instalação parcial | médio | — |
| K-15 | Arquivos de comunidade faltando (CONTRIBUTING etc.) | médio | — |
| K-17 | Histórico de docs destrutível | médio | — |
| K-18 | Gerador de integrações | futuro | — |