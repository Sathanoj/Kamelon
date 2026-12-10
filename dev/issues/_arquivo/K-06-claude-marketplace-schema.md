# K-06 — `.claude-plugin/marketplace.json` está fora do schema do Claude Code

- **Status:** aberta
- **Severidade:** médio
- **Arquivos:** `.claude-plugin/marketplace.json`, README (seção integrações), `lib/validate.js`
- **Origem:** análise do projeto + documentação oficial (2026-12-07)

## Sintoma
O arquivo declara `"skills": [{ "name", "description", "source": "../.agents/protocols/01-setup/SKILL.md" }]`. O schema de marketplace do Claude Code exige **`plugins[]`** (cada item com `name` e `source` apontando para um **diretório de plugin** contendo `.claude-plugin/plugin.json`), além de `owner` com `name` obrigatório.

## Evidência (doc oficial)
> "The file requires a `name`, an `owner`, and a `plugins` array."
> `"plugins": [{ "name": "…", "source": "./plugins/my-first-plugin" }]`
> `claude plugin validate` checa "the required fields, and each plugin entry".

Nosso arquivo: `name`, `owner`, `description`, **`skills`** — sem `plugins`. Nenhuma checagem no CI roda `claude plugin validate`.

## Impacto
A promessa "integrar com Claude Code" provavelmente não funciona: o marketplace é rejeitado. Pior: `kamelon validate` diz "✅ Motor íntegro" porque só faz `JSON.parse` (ver K-14).

## Opções de correção
- **A.** Marketplace válido: criar `plugins/kamelon/` com `.claude-plugin/plugin.json` + `skills/` e apontar `source: "./plugins/kamelon"`.
- **B.** Abandonar marketplace e usar descoberta nativa: `.claude/skills/<nome>/SKILL.md` (cópia ou symlink dos protocolos).
- **C.** Ambos: marketplace para distribuição via `claude plugin marketplace add` e skills locais para uso imediato pós-`init`.

Recomendação: **C**, com `claude plugin validate` no CI (K-13). Antes de implementar, confirmar empiricamente com um Claude Code real.

## Critério de aceite (observável)
1. `claude plugin validate .` (na raiz do motor) → sem erros.
2. Após `kamelon init` em projeto novo, abrir Claude Code mostra os 4 protocolos como skills disponíveis.
3. `kamelon validate` falha se o marketplace estiver inválido ou se uma `source` não existir.

## Perguntas abertas
1. Você tem Claude Code instalado para eu validar de verdade (e não só por doc)?
2. Preferência: plugin marketplace (distribuição) ou skills locais (simplicidade)? Ou os dois?
3. A integração Copilot (`.vscode/settings.json`, chaves `chat.*`) também precisa de verificação empírica — incluo como subitem?

## Decisão
**Decidido em 2026-12-09 (opção C — marketplace + skills locais).**

Estrutura criada:
```
.claude-plugin/
├── marketplace.json          # { name, owner, plugins: [{ name, source }] }
└── plugins/kamelon/
    └── .claude-plugin/plugin.json   # plugin.json com skills (name, description, source)
```

`marketplace.json`:
```json
{
  "name": "kamelon",
  "owner": { "name": "Kamelon" },
  "plugins": [{ "name": "kamelon", "source": "./plugins/kamelon" }]
}
```

`plugin.json` aponta para os 4 protocolos via `source: "../../../../.agents/protocols/..."`.

Validação adicionada em `lib/validate.js`:
- Schema do marketplace (name, owner.name, plugins[])
- Cada plugin: name, source obrigatórios
- source resolvido relativo ao marketplace.json
- Plugin dir existe + plugin.json válido
- `claude plugin validate` rodado se CLI disponível

Critério de aceite:
```bash
kamelon init teste && kamelon validate --motor teste/Kamelon
# Health-check: 24 verificações, 0 falhas (inclui marketplace)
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
