# Musa para Linux (protótipo 0.1.0)

Cliente/lançador **não oficial**, gratuito e de código aberto (MIT), que
abre o site oficial do Muse — <https://muse.ai> — em janela própria
no Linux, começando pelo Manjaro e depois Ubuntu.

> **Aviso:** não é um produto da Meta. Não pede nem guarda senha fora da
> página oficial, não usa API interna e não embute credencial de
> ninguém. O login acontece na página oficial do Muse, e a sessão fica
> persistida pelo próprio WebView, como num navegador.

## O que faz

- Janela própria para o `muse.ai`, sessão persistente entre aberturas.
- Links para fora do Muse abrem no navegador padrão.
- Zoom (`Ctrl` + `+`/`-`/`0`, lembrado entre aberturas), recarregar
  (`Ctrl+R`), tela cheia (`F11`).
- Bandeja do sistema: fechar minimiza para a bandeja (desligável no
  menu Arquivo); clique na bandeja mostra/oculta.
- Atalho global `Ctrl+Alt+M` para mostrar/ocultar (no Wayland o
  compositor pode recusar; menu e bandeja continuam valendo).
- Início com o sistema opcional (menu Arquivo → “Iniciar com o
  sistema”, via `~/.config/autostart/`, sem mexer no sistema).
- Microfone, câmera, notificações e área de transferência liberados
  **só** para a origem oficial `muse.ai`.
- Tela Sobre com o aviso de cliente não oficial.

## Tecnologia: por que Electron neste protótipo

O plano era Tauri primeiro. Nesta máquina de build (Ubuntu 24.04) não há
toolchain Rust nem bibliotecas de desenvolvimento do WebKitGTK/GTK, e
instalar isso seria mexer no sistema; já o Node está disponível. Então o
protótipo usa **Electron** (plano B do plano): mais pesado, mas o motor é
o Chromium e a página oficial se comporta como no Chrome — inclusive
voz/microfone, que eram o risco do WebKitGTK. Se um dia houver ambiente
Rust/WebKitGTK para compilar e testar, vale reavaliar o Tauri pelo
tamanho; a política de URLs/permissões (`src/url-policy.js`) é isolada e
testável justamente para facilitar essa troca.

## Compilar e rodar

Requer Node.js 20+ e npm. Tudo fica dentro da pasta do projeto:

```bash
npm install
npm test          # testes da política de URLs/permissões
npm start         # roda o protótipo (precisa de ambiente gráfico)
./scripts/build.sh            # AppImage + .deb + pacote pacman
./scripts/build.sh appimage   # só AppImage
./scripts/build.sh deb        # só .deb (Ubuntu/Debian)
./scripts/build.sh pacman     # só .pkg.tar.zst (Manjaro/Arch)
```

Artefatos saem em `dist/`, com hashes impressos pelo script.

## Instalar

- **Manjaro/Arch:** `sudo pacman -U dist/*.pkg.tar.zst`
  (ou, no futuro, pelo AUR com o `packaging/PKGBUILD` revisado).
- **Ubuntu/Debian:** `sudo apt install ./dist/*.deb`
  (esqueleto de PPA em `packaging/debian/`, para revisão).
- **Qualquer distro:** baixar o `.AppImage`, dar permissão de execução
  e abrir. Manifesto Flatpak de esqueleto em `packaging/flatpak/`.

Nada foi publicado em AUR, PPA, Flathub ou GitHub; os arquivos de
empacotamento estão prontos para revisão.

## Estrutura

- `src/main.js` — janela, menu, bandeja, atalho, permissões.
- `src/url-policy.js` — o que fica dentro, o que abre fora, permissões.
- `src/about.html` — tela Sobre com aviso de cliente não oficial.
- `test/` — testes (`node --test`).
- `packaging/` — `.desktop`, `PKGBUILD`, `debian/`, `flatpak/`.
- `scripts/build.sh` — build reproduzível.
- `build/icon.png` — ícone a partir do avatar atual da Musa.

## O que ainda não foi testado

O build foi feito numa VM sem ambiente gráfico utilizável para login:
**login, voz, microfone, câmera, envio de arquivo e notificações não
foram testados de verdade**. Isso precisa ser conferido no Manjaro real
(PC da vitrine), junto com bandeja no GNOME/Wayland e o atalho global.
