#!/usr/bin/env bash
# install.sh — Instalação do Motor Kamelon (Linux/macOS).
#
# Uso:
#   bash install.sh [destino] [--force] [--dry-run] [--from <pasta>] [--ref <tag>]
#
#   destino    pasta onde o motor será instalado (default: pasta atual)
#   --force    atualiza os arquivos DO MOTOR que você modificou.
#              NUNCA remove arquivos seus (ex.: skills em .agents/skills/)
#              e NUNCA sobrescreve o .vscode/ do projeto.
#   --dry-run  mostra o que seria feito, sem escrever nada.
#   --from     instala a partir de uma pasta local (sem baixar nada).
#   --ref      instala uma tag/versão específica (ex.: v0.0.2). Default: main.
#
# Windows? Prefira: irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
set -euo pipefail

REPO_URL="https://github.com/Sathanoj/Kamelon"
REPO_REF="main"

# Motor — núcleo obrigatório
CORE=("AGENTS.md" ".agents")
# Integrações: geradas por 'kamelon render' a partir de integrations/kamelon.json.
# OWN_INTEGRATIONS é só o fallback estático (quando Node não está disponível).
OWN_INTEGRATIONS=(".claude-plugin" ".opencode")
# .vscode/settings.json é tratado separadamente (integração sensível):
# só é criado se o projeto NÃO tem .vscode/ — a config do dono é inviolável.

DEST=""
FROM=""
REF=""
FORCE=0
DRY=0
MISSING=0

usage() {
  cat <<'EOF'
Uso: bash install.sh [destino] [--force] [--dry-run] [--from <pasta>] [--ref <tag>]

  destino    pasta onde o motor será instalado (default: pasta atual)
  --force    atualiza os arquivos DO MOTOR que você modificou.
             NUNCA remove arquivos seus (ex.: skills em .agents/skills/)
             e NUNCA sobrescreve o .vscode/ do projeto.
  --dry-run  mostra o que seria feito, sem escrever nada.
  --from     instala a partir de uma pasta local (sem baixar nada).
  --ref      instala uma tag/versão específica (ex.: v0.0.2). Default: main.
EOF
}

# --- Argumentos: um único posicional (destino), flags explícitas. ------------
while [ "$#" -gt 0 ]; do
  case "$1" in
    --force)   FORCE=1 ;;
    --dry-run) DRY=1 ;;
    --ref)
      shift
      REF="${1:-}"
      if [ -z "$REF" ]; then
        echo "❌ --ref exige uma tag (ex.: --ref v0.0.2)" >&2
        exit 1
      fi
      ;;
    --from)
      shift
      FROM="${1:-}"
      if [ -z "$FROM" ]; then
        echo "❌ --from exige um caminho" >&2
        exit 1
      fi
      ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "❌ flag desconhecida: $1" >&2; echo; usage; exit 1 ;;
    *)
      if [ -n "$DEST" ]; then
        echo "❌ destino duplicado: '$DEST' e '$1'" >&2
        exit 1
      fi
      DEST="$1"
      ;;
  esac
  shift
done
DEST="${DEST:-.}"
REPO_REF="${REF:-$REPO_REF}"

if [ -n "$FROM" ] && [ -n "$REF" ]; then
  echo "❌ use --from (pasta local) ou --ref (versão remota), não os dois." >&2
  exit 1
fi

need() { command -v "$1" >/dev/null 2>&1 || { echo "❌ Requisito não encontrado: $1"; exit 1; }; }

# --- Download (ou pasta local) + descoberta do diretório extraído -----------
# A descoberta é dinâmica: o GitHub nomeia o diretório do arquivo como
# "<Repo>-<ref>" (ex.: Kamelon-main), preservando o case do repositório.
tmp=""
SRC=""

resolve_src_from_dir() {
  local dir="$1" d
  for d in "$dir"/*/; do
    [ -d "$d" ] || continue
    if [ -f "$d/AGENTS.md" ]; then
      printf '%s' "${d%/}"
      return 0
    fi
  done
  return 1
}

if [ -n "$FROM" ]; then
  SRC="$(cd "$FROM" && pwd)"
  if [ ! -f "$SRC/AGENTS.md" ]; then
    echo "❌ --from '$FROM' não é uma pasta do motor (AGENTS.md não encontrado)." >&2
    exit 1
  fi
  echo "Instalando a partir de: $SRC"
elif command -v git >/dev/null 2>&1; then
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  echo "Baixando o motor de $REPO_URL (ref: $REPO_REF) ..."
  if ! git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$REPO_REF" "$REPO_URL" "$tmp/download" 2>/dev/null; then
    echo "❌ ref '$REPO_REF' não encontrada em $REPO_URL." >&2
    echo "   Confira as versões em $REPO_URL/releases ou use --ref main." >&2
    exit 1
  fi
  SRC="$tmp/download"
else
  need curl
  need tar
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  echo "Baixando o motor de $REPO_URL (ref: $REPO_REF) ..."
  # Tag (refs/tags) ou branch (refs/heads): tenta tag primeiro.
  if ! curl -fsSL "$REPO_URL/archive/refs/tags/$REPO_REF.tar.gz" -o "$tmp/kamelon.tar.gz" 2>/dev/null; then
    if ! curl -fsSL "$REPO_URL/archive/refs/heads/$REPO_REF.tar.gz" -o "$tmp/kamelon.tar.gz" 2>/dev/null; then
      echo "❌ ref '$REPO_REF' não encontrada em $REPO_URL." >&2
      echo "   Confira as versões em $REPO_URL/releases ou use --ref main." >&2
      exit 1
    fi
  fi
  tar -xzf "$tmp/kamelon.tar.gz" -C "$tmp"
  if ! SRC="$(resolve_src_from_dir "$tmp")"; then
    echo "❌ Pacote inválido: nenhum diretório com AGENTS.md no download." >&2
    exit 1
  fi
fi

if [ ! -f "$SRC/AGENTS.md" ]; then
  echo "❌ Pacote inválido: AGENTS.md não encontrado em '$SRC'." >&2
  exit 1
fi

# --- Instalação arquivo por arquivo (preserva o que não é do motor) ---------
place_file() { # $1 origem $2 destino -> A(novo) U(atualizado) S(idêntico) C(conflito)
  local src="$1" dst="$2"
  if [ -e "$dst" ]; then
    if [ -f "$dst" ] && cmp -s "$src" "$dst"; then
      printf 'S'
    elif [ "$FORCE" = "1" ]; then
      if [ "$DRY" = "0" ]; then
        mkdir -p "$(dirname "$dst")"
        cp -f "$src" "$dst"
      fi
      printf 'U'
    else
      printf 'C'
    fi
  else
    if [ "$DRY" = "0" ]; then
      mkdir -p "$(dirname "$dst")"
      cp "$src" "$dst"
    fi
    printf 'A'
  fi
}

report_line() {
  local item="$1" added="$2" updated="$3" skipped="$4" conflicts="$5" preserved="$6" names="$7"
  local detail=""
  if [ "$added" -gt 0 ]; then detail="${detail}${detail:+ · }$added novo(s)"; fi
  if [ "$updated" -gt 0 ]; then detail="${detail}${detail:+ · }$updated atualizado(s)"; fi
  if [ "$skipped" -gt 0 ]; then detail="${detail}${detail:+ · }$skipped idêntico(s)"; fi
  if [ "$conflicts" -gt 0 ]; then detail="${detail}${detail:+ · }$conflicts conflito(s): $names"; fi

  if [ "$conflicts" -gt 0 ]; then
    echo "  !! conflito (não sobrescrito): $item — $detail — use --force"
  elif [ "$added" -eq 0 ] && [ "$updated" -eq 0 ]; then
    echo "  = $item (já presente e idêntico)"
  elif [ "$added" -eq 0 ]; then
    echo "  ↻ $item${detail:+ ($detail)}"
  else
    echo "  + $item${detail:+ ($detail)}"
  fi
  if [ "$preserved" -gt 0 ]; then
    echo "      · $preserved arquivo(s) seu(s) preservado(s) em $item/"
  fi
  return 0
}

copy_item() { # $1 caminho relativo do item no pacote
  local item="$1"
  local src="$SRC/$item" dst="$DEST/$item"
  local added=0 updated=0 skipped=0 conflicts=0 preserved=0 names=""

  if [ ! -e "$src" ]; then
    echo "  ✗ fonte ausente no pacote: $item"
    MISSING=1
    return 0
  fi

  if [ -d "$src" ]; then
    while IFS= read -r -d '' f; do
      local rel="${f#"$src"/}"
      case "$(place_file "$f" "$dst/$rel")" in
        A) added=$((added + 1)) ;;
        U) updated=$((updated + 1)) ;;
        S) skipped=$((skipped + 1)) ;;
        C) conflicts=$((conflicts + 1)); names="$names${names:+, }$item/$rel" ;;
      esac
    done < <(find "$src" -type f -print0)

    if [ -d "$dst" ]; then
      while IFS= read -r -d '' f; do
        local rel="${f#"$dst"/}"
        if [ ! -e "$src/$rel" ]; then preserved=$((preserved + 1)); fi
      done < <(find "$dst" -type f -print0)
    fi
  else
    case "$(place_file "$src" "$dst")" in
      A) added=$((added + 1)) ;;
      U) updated=$((updated + 1)) ;;
      S) skipped=$((skipped + 1)) ;;
      C) conflicts=$((conflicts + 1)); names="$item" ;;
    esac
  fi

  report_line "$item" "$added" "$updated" "$skipped" "$conflicts" "$preserved" "$names"
}

# Cenário: projeto em andamento?
has_existing=0
if [ -d "$DEST" ]; then
  while IFS= read -r base; do
    [ -n "$base" ] || continue
    case "$base" in
      .git|AGENTS.md|.agents|.claude-plugin|.opencode|.vscode) ;;
      *) has_existing=1; break ;;
    esac
  done < <(ls -A "$DEST" 2>/dev/null)
fi

if [ "$DRY" = "0" ]; then
  mkdir -p "$DEST"
fi

echo ""
if [ "$DRY" = "1" ]; then
  echo "🦎 Kamelon (dry-run) em: $DEST — nada será escrito."
else
  echo "🦎 Kamelon instalado em: $DEST"
fi
if [ "$has_existing" = "1" ]; then
  echo "  ⚠ Projeto EM ANDAMENTO detectado — seu código NÃO será alterado."
fi

echo "  Núcleo (obrigatório):"
for item in "${CORE[@]}"; do copy_item "$item"; done

# --- Integrações: fonte única em integrations/kamelon.json -------------------
# Com Node disponível, delega ao gerador (mesmo código do 'kamelon init');
# sem Node, cai para a cópia estática dos artefatos versionados.
render_integrations() {
  local cli="$SRC/bin/kamelon.js" cfg="$SRC/integrations/kamelon.json"
  if command -v node >/dev/null 2>&1 && [ -f "$cli" ] && [ -f "$cfg" ]; then
    local args=(render --target opencode,claude,vscode --out "$DEST")
    if [ "$FORCE" = "1" ]; then args+=(--force); fi
    if [ "$DRY" = "1" ]; then args+=(--dry-run); fi
    echo "  Integrações (OpenCode + Claude Code + Copilot) — via 'kamelon render':"
    if ! node "$cli" "${args[@]}" | sed 's/^/  /'; then
      echo "  ✗ falha ao gerar integrações com 'kamelon render'." >&2
      MISSING=1
    fi
    return 0
  fi

  echo "  Integrações (OpenCode + Claude Code) — cópia estática (sem Node ou pacote sem CLI):"
  for item in "${OWN_INTEGRATIONS[@]}"; do copy_item "$item"; done
  echo "  Integração GitHub Copilot (.vscode):"
  if [ -e "$DEST/.vscode" ]; then
    echo "    - pulada: o projeto já tem .vscode/ (respeitamos sua config)."
    echo "      Para mesclar manualmente, veja 'Integração GitHub Copilot' no README."
  else
    copy_item ".vscode/settings.json"
  fi
}
render_integrations

echo ""
if [ "$MISSING" = "1" ]; then
  echo "❌ Pacote incompleto — alguns arquivos do motor não vieram no pacote."
  exit 1
fi

if [ "$DRY" = "1" ]; then
  echo "Nada foi escrito. Rode sem --dry-run para aplicar."
else
  echo "Próximo passo: abra o OpenCode / Claude Code / Copilot em \"$DEST\" e diga:"
  echo '  "Inicie o Kamelon"'
fi
