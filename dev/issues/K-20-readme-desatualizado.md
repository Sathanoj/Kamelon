# K-20 — README desatualizado após v0.5.0

- **Status:** corrigida (aguardando release v0.5.1)
- **Severidade:** alto (documento de entrada do produto)
- **Arquivos:** `README.md`
- **Milestone:** v0.5.1

## Sintoma

O `README.md` é o primeiro contato com o motor e ficou para trás do que o código faz hoje.
Evidências (v0.5.0 publicada, README parado na v0.0.4):

```bash
$ node bin/kamelon.js --version
kamelon 0.5.0

$ grep -n "v0.0.4\|0.0.4.tar.gz\|v0.0.2" README.md
5:> **Versão:** `v0.0.4` ...
36:tar -xzf kamelon-0.0.4.tar.gz
37:bash kamelon-0.0.4/install.sh meu-projeto --from kamelon-0.0.4
48:| `--ref <tag>` | instala uma versão exata (`--ref v0.0.2`) ...
```

## Deriva identificada

1. **Versão** — header e exemplos de release citam `v0.0.4` / `0.0.4`; a atual é `0.5.0`.
2. **Comportamento do `init`** — README diz "Instala o motor na pasta atual", mas o `init` cria `<dir>/Kamelon/` (motor) + `<dir>/docs/` (produto). Isso contradiz a própria seção "Instalação alternativa: subpasta", que descreve o padrão como alternativo.
3. **CLI incompleta** — o README não documenta `validate`, `doctor`, `upgrade`, `uninstall`, `status`, `check-docs`. São 7 comandos reais; só `init` aparece.
4. **Contratos sem IDs** — a seção "Ecossistema" descreve os contratos em prosa, sem citar `CQ-1` a `CQ-6` (fonte: `AGENTS.md` §5).
5. **Comunidade ausente** — não linka `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md` (todos criados na v0.5.0).
6. **Estrutura** — a árvore não mostra `.github/` nem a oficina `dev/` (que não embarca, mas explica como o motor é desenvolvido).

## Decisão

Atualizar o `README.md` para refletir a v0.5.0: versão real, comportamento correto do `init`,
tabela de comandos da CLI, CQ-1..CQ-6 por nome, seção de comunidade e árvore atualizada.
Sem inventar recursos: cada linha deve corresponder a comportamento verificável no `bin/kamelon.js`.

## Critério de aceite

- `grep -c "v0.0.4\|0.0.4"` no README → 0 (exceto histórico do CHANGELOG, que não é o README).
- Tabela de comandos lista os 7 subcomandos reais.
- `node bin/kamelon.js validate .` → 38/0.
- `npm pack --dry-run` inclui `README.md` e não inclui `dev/`.
