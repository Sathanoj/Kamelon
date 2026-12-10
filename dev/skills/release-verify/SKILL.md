---
name: release-verify
description: Auditoria pré-release executável com node scripts/release-check.js.
---

# Skill: release-verify

Antes de bump, tag e publicação, rode o gate executável — ele verifica contagem real, divergências de versão, CLI, skills, vazamento e higiene em uma passada.

```bash
node scripts/release-check.js         # sem rede (rápido)
node scripts/release-check.js --network   # inclui downloads de tag
```

O gate falha (`exit 1`) EM QUALQUER divergência. Não prossiga até a saída dizer `0 falha(s)`.

Para testes mais longos (CI cross-platform), o GitHub Action `validate.yml` roda os passos de instalador nos 3 SOs. O gate cobre os mesmos pontos offline mais o `--network` opcional.

## Check automático no CI

O gate entra no `validate.yml` como primeiro job — falha rápido antes de instalar em 5 sistemas.