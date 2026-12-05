#!/usr/bin/env bash
# install.sh — Fallback de instalação do Motor Kamelon (Linux/macOS sem Node).
#
# Uso:
#   bash install.sh [destino] [--force]
#
#   destino  pasta onde o motor será instalado (default: pasta atual)
#   --force  sobrescreve arquivos DO MOTOR conflitantes.
#            NUNCA sobrescreve o .vscode/ do projeto (regra: camuflar, não invadir)
#
# Windows? Prefira: irm https://raw.githubusercontent.com/Sathanoj/Kamelon/main/install.ps1 | iex
set -euo pipefail

REPO_URL="https://github.com/Sathanoj/Kamelon"
REPO_REF="main"

DEST="${1:-.}"
FORCE=0
for arg in "$@"; do
  [ "$arg" = "--force" ] && FORCE=1
done

# Motor — núcleo obrigatório + integrações próprias do Kamelon
CORE=("AGENTS.md" ".agents")
OWN_INTEGRATIONS=(".claude-plugin" ".opencode")
# .vscode/settings.json é tratado separadamente (integração sensível):
# só é criado se o projeto NÃO tem .vscode/ — a config do dono é inviolável.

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

# Cenário: projeto em andamento?
has_existing=0
for entry in "$DEST"/*; do
  [ -e "$entry" ] || continue
  base="${entry##*/}"
  case "$base" in
    .git|AGENTS.md|.agents|.claude-plugin|.opencode|.vscode) ;;
    *) has_existing=1 ;;
  esac
done
if [ "$has_existing" = "1" ]; then
  echo ""
  echo "⚠ Projeto EM ANDAMENTO detectado — seu código NÃO será alterado."
  echo "  Apenas o motor será adicionado. Conflitos são pulados com aviso."
  echo ""
fi
echo "Instalando em: $DEST"

install_item() {
  local item="$1"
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
      echo "  !! conflito (existente, NÃO sobrescrito): $item — use --force para substituir"
    fi
  else
    cp -R "$SRC/$item" "$DEST/$item"
    echo "  + instalado: $item"
  fi
}

echo "◆ Núcleo (obrigatório):"
for item in "${CORE[@]}"; do install_item "$item"; done

echo "◆ Integrações (OpenCode + Claude Code):"
for item in "${OWN_INTEGRATIONS[@]}"; do install_item "$item"; done

echo "◆ Integração GitHub Copilot (.vscode):"
if [ -d "$DEST/.vscode" ]; then
  echo "  - pulada: o projeto já tem .vscode/ (respeitamos sua config)."
  echo "    Para mesclar manualmente, veja 'Integração GitHub Copilot' no README."
elif [ -e "$DEST/.vscode" ] && [ ! -d "$DEST/.vscode" ]; then
  echo "  - pulada: existe um arquivo .vscode no caminho (config do dono)."
  echo "    Para mesclar manualmente, veja 'Integração GitHub Copilot' no README."
else
  install_item ".vscode/settings.json"
fi

echo ""
echo "Próximo passo: abra o OpenCode / Claude Code / Copilot em \"$DEST\" e diga:"
echo '  "Inicie o Kamelon"'