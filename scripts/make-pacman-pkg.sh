#!/usr/bin/env bash
# Monta o pacote .pkg.tar.zst (Manjaro/Arch) manualmente a partir de
# dist/linux-unpacked, sem depender de bsdtar/fpm na máquina de build.
# Um pacote pacman é um tar.zst com .PKGINFO na raiz.
set -euo pipefail
cd "$(dirname "$0")/.."

versao="$(node -p "require('./package.json').version")"
saida="dist/musa-linux-${versao}-1-x86_64.pkg.tar.zst"
stage=".tmp/pacman-stage"

if [ ! -d dist/linux-unpacked ]; then
  echo "dist/linux-unpacked não existe; rode electron-builder --linux dir antes" >&2
  exit 1
fi

rm -rf "$stage"
mkdir -p "$stage/opt/musa-linux" "$stage/usr/bin" \
  "$stage/usr/share/applications" \
  "$stage/usr/share/icons/hicolor/512x512/apps" \
  "$stage/usr/share/licenses/musa-linux"

cp -a dist/linux-unpacked/. "$stage/opt/musa-linux/"
ln -s /opt/musa-linux/musa-linux "$stage/usr/bin/musa-linux"
install -Dm644 packaging/musa-linux.desktop \
  "$stage/usr/share/applications/musa-linux.desktop"
install -Dm644 build/icon.png \
  "$stage/usr/share/icons/hicolor/512x512/apps/musa-linux.png"
install -Dm644 LICENSE "$stage/usr/share/licenses/musa-linux/LICENSE"

tamanho="$(du -sb "$stage" | cut -f1)"
cat > "$stage/.PKGINFO" <<EOF
pkgname = musa-linux
pkgbase = musa-linux
pkgver = ${versao}-1
pkgdesc = Cliente não oficial para o Muse (muse.ai) em janela própria
url = https://muse.ai
builddate = $(date +%s)
packager = Ruy e Musa
size = ${tamanho}
arch = x86_64
license = MIT
depend = gtk3
depend = nss
depend = alsa-lib
EOF

mkdir -p dist
tar --zstd -cf "$saida" -C "$stage" .PKGINFO opt usr
rm -rf "$stage"
echo "pacote pacman: $saida"
ls -lh "$saida"
sha256sum "$saida"
