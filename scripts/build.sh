#!/usr/bin/env bash
# Build reproduzível do protótipo Musa para Linux.
# Uso: ./scripts/build.sh [appimage|deb|pacman|all]
set -euo pipefail
cd "$(dirname "$0")/.."

alvo="${1:-all}"

# O fpm (deb/pacman) monta o pacote num diretório temporário grande;
# /tmp pequeno (tmpfs) estoura. Usar temporário dentro do projeto.
mkdir -p .tmp
export TMPDIR="$PWD/.tmp"

echo "== Node $(node --version) / npm $(npm --version)"
npm install --no-audit --no-fund

echo "== Testes"
npm test

echo "== Sintaxe"
node --check src/main.js
node --check src/url-policy.js

case "$alvo" in
  appimage) npx electron-builder --linux AppImage ;;
  deb)      npx electron-builder --linux deb ;;
  pacman)   npx electron-builder --linux dir && ./scripts/make-pacman-pkg.sh ;;
  all)      npx electron-builder --linux AppImage deb && ./scripts/make-pacman-pkg.sh ;;
  *) echo "alvo desconhecido: $alvo" >&2; exit 2 ;;
esac

echo "== Artefatos em dist/"
ls -lh dist/ | grep -Ev '^total|^d' || true
sha256sum dist/*.AppImage dist/*.deb dist/*.pkg.tar.zst 2>/dev/null || true
