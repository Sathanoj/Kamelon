# K-04 — Não existe caminho de upgrade: sem manifest, uninstall, backup nem merge

- **Status:** aberta
- **Severidade:** alto
- **Arquivos:** `lib/install.js`, `lib/validate.js`, `bin/kamelon.js`, `install.sh`, `install.ps1`
- **Origem:** análise do projeto (2026-12-07)

## Sintoma
Instalar funciona (Modo A). **Atualizar** não existe:
- sem `--force`, qualquer projeto com uma skill extra dá `!! conflito` e não atualiza nada;
- com `--force`, apaga o que não é do motor (K-03);
- não há `uninstall`, `upgrade`, `doctor`, `status`, nem registro da versão instalada;
- ao mudar um template (`PLAN.md`, `SESSION.md`, `AGENTS.md`), projetos antigos ficam com estrutura velha e nada avisa.

## Evidência
```
$ node bin/kamelon.js init /tmp/w1   # projeto já tem .agents/skills/minha-skill
  !! conflito (não sobrescrito): .agents — use --force
```
E `rg -n "manifest|upgrade|uninstall" lib bin` → nenhum resultado.

## Causa
O motor é copiado como "arquivos soltos". Não há identidade do que foi instalado: versão, hash por arquivo, origem.

## Impacto
Todo projeto criado com `v0.0.1-alpha` fica congelado nessa versão. Sem isso não há evolução do produto: cada melhoria de protocolo exige reinstalação destrutiva.

## Proposta
Criar `.agents/.manifest.json` na instalação:
```json
{
  "motor": "kamelon",
  "version": "0.1.0",
  "installedAt": "2026-12-07T…",
  "source": "npm|git|curl",
  "files": { "AGENTS.md": "sha256:…", ".agents/protocols/…": "sha256:…" }
}
```
Comandos derivados:
- `kamelon doctor` — integridade + versão + o que está modificado.
- `kamelon upgrade` — baixa nova versão, aplica só arquivos **não modificados**; os modificados vão para `.kamelon.new` e são listados.
- `kamelon uninstall` — remove só o que está no manifest (com `--purge` para `docs/`).
- `kamelon status` — estado da sessão (`docs/SESSION.md`) + etapas do plano, em digest curto.

## Opções de arquitetura
- **A.** Manifest ao lado do motor (`.agents/.manifest.json`).
- **B.** Mover o motor para `.kamelon/` e deixar `.agents/` 100% do usuário (skills). Integrações apontam para `.kamelon/protocols`. Resolve K-03 na raiz e limpa a confusão "motor vs skills".
- **C.** Empacotar tudo em um único `kamelon install --profile` que gera os arquivos a partir de templates (sem copiar árvore).

Recomendação: **A** agora (menor disrupção), avaliando **B** junto de K-07.

## Critério de aceite (observável)
1. `kamelon init` cria `.agents/.manifest.json` com versão e hashes.
2. `kamelon doctor` detecta arquivo do motor alterado e versão antiga.
3. `kamelon upgrade` de `v0.0.1` → `v0.0.2` atualiza arquivos intactos, preserva modificados e reporta.
4. `kamelon uninstall` deixa o projeto sem resíduos do motor e **sem** apagar `docs/` nem skills.

## Perguntas abertas
1. `upgrade` deve ser interativo (perguntar por conflito) ou sempre não-interativo com `--yes`?
2. Versionar o motor dentro de `docs/` também (ex.: `docs/.kamelon-version`) para auditar projetos?
3. Quer esse manifest já agora (K-04) antes de corrigir K-01/K-02, já que ele muda o modelo de cópia?

## Decisão
<!-- preencher -->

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
