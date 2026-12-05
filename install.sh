#!/usr/bin/env bash
# install.sh — Fallback de instalação do Motor Kamelon (Linux/macOS sem Node).
#
# Uso:
#   bash install.sh [destino] [--force]
#
#   destino  pasta onde o motor será instalado (default: pasta atual)
#   --force  sobrescreve arquivos conflitantes
#
# Windows? Prefira:  npx kamelon init
#
# ⚠ Edite REPO_URL para o seu repositório antes de distribuir este script.
set -euo pipefail

REPO_URL="https://github.com/Sathanoj/Kamelon"
REPO_REF="main"

DEST="${1:-.}"
[ "$#" -gt 0 ] && [ "${1}" = "--force" ] && DEST="."
FORCE=0
for arg in "$@"; do
  [ "$arg" = "--force" ] && FORCE=1
done

# Itens que compõem o motor
ITEMS=("AGENTS.md" ".agents" ".claude-plugin" ".opencode" ".vscode/settings.json")

need() { command -v "$1" >/dev/null 2>&1 || { echo "❌ Requisito não encontrado: $1"; exit 1; }; }

tmp=""
if command -v git >/dev/null 2>&1; then
  tmp="$(mktemp -d)"
  echo "Baixando o motor de $REPO_URL ..."
  git clone --quiet --depth 1 --branch "$REPO_REF" "$REPO_URL" "$tmp/kamelon"
  SRC="$tmp/kamelon"
else
  need curl
  need tar
  tmp="$(mktemp -d)"
  echo "Baixando o motor de $REPO_URL (curl) ..."
  curl -fsSL "$REPO_URL/archive/refs/heads/$REPO_REF.tar.gz" -o "$tmp/kamelon.tar.gz"
  tar -xzf "$tmp/kamelon.tar.gz" -C "$tmp"
  SRC="$tmp/kamelon-$REPO_REF"
fi

trap 'rm -rf "$tmp"' EXIT
mkdir -p "$DEST"
echo "Instalando em: $DEST"

for item in "${ITEMS[@]}"; do
  # cria a pasta-pai se o item for um arquivo (ex.: .vscode/settings.json)
  if [ -f "$SRC/$item" ]; then
    mkdir -p "$(dirname "$DEST/$item")"
  fi
  if [ -e "$DEST/$item" ]; then
    if [ "$FORCE" = "1" ]; then
      rm -rf "$DEST/$item"
      cp -R "$SRC/$item" "$DEST/$item"
      echo "  + reescrito (force): $item"
    else
      echo "  ⚠ conflito (existente, NÃO sobrescrito): $item  — use --force para substituir"
    fi
  else
    cp -R "$SRC/$item" "$DEST/$item"
    echo "  + instalado: $item"
  fi
done

echo ""
echo "Próximo passo: abra o OpenCode / Claude Code / Copilot em \"$DEST\" e diga:"
echo '  "Inicie o Kamelon"'