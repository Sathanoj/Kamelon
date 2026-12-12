# K-14 — `validate` aprova instalação parcial e não valida as `source` do marketplace

- **Status:** corrigida (2026-12-12 — evidência em K-26)
- **Severidade:** médio
- **Arquivos:** `lib/validate.js`, `.github/scripts/validate.py`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
`validate` considera "✅ Motor íntegro" mesmo quando:
- falta `.opencode/opencode.json` (motor invisível para OpenCode);
- falta `.claude-plugin/marketplace.json`;
- o `marketplace.json` aponta `source` para arquivo inexistente;
- `.agents/protocols` está vazio (só então falha, por "nenhum SKILL.md");
- `AGENTS.md` ausente (não é checado!);
- a numeração dos protocolos tem buraco (01, 02, 04).

## Evidência
```js
for (const jf of JSON_FILES) {
  if (!fs.existsSync(p)) continue;   // ← ausência é aprovada
```
E nenhuma checagem de `AGENTS.md` ou das `source` do marketplace.

## Causa
O validador foi escrito para "checar o que existe", não para "garantir o contrato de instalação".

## Impacto
Um `kamelon init` interrompido (ou um `install.sh` que falhou no meio — ver K-01) produz um projeto **sem** integração, e o health-check dá sinal verde. O usuário descobre abrindo a ferramenta e não vendo nada.

## Opções
- **A.** Dois níveis: `validate --min` (núcleo: `AGENTS.md` + `.agents/protocols/{01..04}/SKILL.md` + assets referenciados) e `validate --full` (núcleo + integrações). Padrão = `--full` para instalação, `--min` para o repositório do motor.
- **B.** Um nível só, exigindo tudo; integrações ausentes viram `WARN` com `--ignore-integrations`.
- **C.** A + validar `source` de cada entrada de `.claude-plugin/marketplace.json` e os `paths` de `.opencode/opencode.json`.

Recomendação: **C**.

## Critério de aceite (observável)
1. Remover `.opencode/` → `validate` falha (ou avisa, conforme o nível).
2. Remover `AGENTS.md` → falha.
3. `marketplace.json` com `source` inexistente → falha apontando a entrada.
4. `.opencode/opencode.json` com path inexistente → falha.
5. Protocolo com numeração faltando (01, 02, 04) → falha.

## Perguntas abertas
1. Saída: humano (`✅/❌`) ou `--json` para CI (ver K-05)?
2. `WARN` deve existir como estado próprio, ou só `PASS`/`FAIL`?
3. `validate` deve também checar **a versão do motor instalado** contra o manifest (K-04)?

## Decisão
<!-- preencher -->
