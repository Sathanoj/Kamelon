# Changelog

Todas as mudanças relevantes do **Motor Kamelon**.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e em [SemVer](https://semver.org/lang/pt-BR/), com a regra 0.x do projeto (ver `issues/K-19`):

- **PATCH** — correção compatível (bugs, mensagens, CI)
- **MINOR** — mudança em protocolo/template/CLI que exige migração
- **1.0.0** — congelamento do schema de `docs/` e da CLI

Bump acontece no **fechamento de um bloco de issues**, com tag anotada `vX.Y.Z`.

## [Não publicado]

### Alterado
- README reescrito: fluxo "npm → 1-linha → release" em vez de ordem inversa; eliminada seção "npm (futuro)", "pré-pré-alpha" do status, parágrafos introdutórios inchados e tabela de flags duplicada. Agora tem 140 linhas, metade do que era.

### Adicionado
- Licença **Apache-2.0** (`LICENSE` + `NOTICE`); `package.json` passa a declarar `Apache-2.0`.
- Pipeline de release (`.github/workflows/release.yml`): tag `v*` → testes + health-check → `.tar.gz`, `.zip`, `.tgz` e `SHA256SUMS` no GitHub Release, com notas extraídas do CHANGELOG e validação de que a tag casa com `package.json`.
- `.gitattributes` com `export-ignore`: os artefatos não levam `.github/`, `test/` nem `.gitignore`.

### Alterado
- README aponta para a **release versionada** (`kamelon-<ver>.zip`/`.tar.gz` + `SHA256SUMS`) em vez do `main.zip` mutável, com instruções de instalação offline via `--from`.
- Build do release fixa `TZ=UTC` (o formato `.zip` grava hora local; UTC torna o rebuild reprodutível).
- `package.json`: `repository`, `homepage` e `bugs` declarados (exigidos para uma página de pacote útil no npm).

### Adicionado
- `--ref <tag>` nos instaladores: instala uma versão exata (`--ref v0.0.2`) em vez da `main` mutável. Com git usa `clone --branch`; sem git tenta `refs/tags/<ref>` e cai em `refs/heads/<ref>`. `--from` + `--ref` juntos falham com erro claro.

## [0.0.2] — 2026-12-09

Primeira versão em que a instalação funciona em **todos** os caminhos suportados.

### Corrigido
- **Windows:** `install.ps1` procurava `kamelon-main/`, mas o GitHub extrai `Kamelon-main/` (preserva o case do repositório) — a instalação de 1 linha (`irm … | iex`) falhava sempre. Agora o diretório é descoberto dinamicamente (K-01).
- **Linux/macOS sem git:** o fallback por `curl` do `install.sh` falhava pelo mesmo motivo (K-01).
- `install.sh --force` como único argumento abortava com `mkdir: opção não reconhecida "--force"` (K-02).
- `--force` apagava `.agents/skills/` de terceiros. A instalação passou a ser **arquivo por arquivo**: só arquivos do motor são atualizados, e o que é seu é preservado e reportado (K-03).
- Flags desconhecidas eram ignoradas em silêncio — `kamelon init --dry-run` instalava de verdade. Agora flag desconhecida falha com `exit 1` e disco intocado (K-05).
- Pacote incompleto gerava `ENOENT` cru; agora o CLI lista as fontes ausentes e sai com código 1 (K-08).
- `kamelon --version` podia divergir do `package.json`. A versão agora tem fonte única (`package.json`) (K-12).

### Adicionado
- `--dry-run` (imprime o plano de cópia sem escrever) e `--help` por subcomando.
- `--from <pasta>` nos instaladores: instala a partir de um pacote/diretório local, sem download — habilita instalação offline a partir dos artefatos de release.
- 12 testes automatizados (`node --test`) cobrindo instalação, idempotência, conflito, preservação de skill, `.vscode` intocado, `--dry-run`, flags inválidas e `validate`.
- CI com 5 jobs: motor, matriz de instalação (ubuntu/macos/windows), instaladores de shell, **regressão sem git** e **Windows/PowerShell**.
- `npm test`, `npm run validate` e `prepublishOnly`.

### Alterado
- Saída da instalação agora é por item, com contagem (`+ novo`, `↻ atualizado`, `= idêntico`, `!! conflito`, `· preservado`).

### Notas
- `install.ps1` foi reescrito e **validado no CI em `windows-latest`** (PowerShell real, download + `--force --from` + preservação de skill), run `48231272546`.
- Todos os jobs verdes: motor, instalação (ubuntu/macos/windows), instaladores shell, regressão "sem git" e Windows/PowerShell.

## [0.0.1-alpha] — versão inicial

- Motor de governança: `AGENTS.md` + 4 protocolos (Setup → Análise → Planejamento → Execução).
- Integrações: OpenCode, Claude Code (`.claude-plugin`), GitHub Copilot (`.vscode`).
- CLI `kamelon init` / `validate`, instaladores `install.sh` e `install.ps1`.
