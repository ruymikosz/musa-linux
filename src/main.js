'use strict';

// Musa para Linux — cliente/lançador NÃO oficial para o Muse.
// Abre o site oficial https://muse.ai em janela própria.
// Não pede nem guarda senha fora da página oficial, não usa API interna
// e não embute credencial de ninguém: o login é o da página oficial,
// com a sessão persistida pelo próprio WebView (Chromium/Electron).

const {
  app, BrowserWindow, Menu, Tray, shell, session, globalShortcut,
  nativeImage,
} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { windowOpenDecision, permissionAllowed } = require('./url-policy');

const MUSE_URL = 'https://muse.ai';
const ICON_PATH = path.join(__dirname, '..', 'build', 'icon.png');

let mainWindow = null;
let tray = null;
let quitting = false;

// --- Preferências simples (zoom, fechar para a bandeja) -------------------
function prefsPath() {
  return path.join(app.getPath('userData'), 'preferencias.json');
}
function loadPrefs() {
  try {
    return JSON.parse(fs.readFileSync(prefsPath(), 'utf8'));
  } catch {
    return { zoom: 0, fecharParaBandeja: true };
  }
}
function savePrefs(prefs) {
  try {
    fs.mkdirSync(path.dirname(prefsPath()), { recursive: true });
    fs.writeFileSync(prefsPath(), JSON.stringify(prefs, null, 2));
  } catch {
    // Preferência é conforto, não pode derrubar o aplicativo.
  }
}
const prefs = loadPrefs();

// --- Início automático (XDG autostart, sem mexer no sistema) --------------
function autostartPath() {
  const config = process.env.XDG_CONFIG_HOME ||
    path.join(os.homedir(), '.config');
  return path.join(config, 'autostart', 'musa-linux.desktop');
}
function autostartEnabled() {
  return fs.existsSync(autostartPath());
}
function setAutostart(enabled) {
  const file = autostartPath();
  if (enabled) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, [
      '[Desktop Entry]',
      'Type=Application',
      'Name=Musa para Linux',
      'Comment=Cliente não oficial para o Muse (muse.ai)',
      `Exec=${process.execPath} ${app.isPackaged ? '' : app.getAppPath()}`,
      'Icon=musa-linux',
      'Terminal=false',
      'X-GNOME-Autostart-enabled=true',
      '',
    ].join('\n'));
  } else {
    fs.rmSync(file, { force: true });
  }
}

function toggleWindow() {
  if (!mainWindow) return;
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function setZoom(level) {
  if (!mainWindow) return;
  prefs.zoom = Math.max(-3, Math.min(3, level));
  mainWindow.webContents.setZoomLevel(prefs.zoom);
  savePrefs(prefs);
}

function openAbout() {
  const about = new BrowserWindow({
    width: 460,
    height: 520,
    parent: mainWindow || undefined,
    modal: false,
    resizable: false,
    title: 'Sobre — Musa para Linux',
    icon: ICON_PATH,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  about.setMenuBarVisibility(false);
  about.loadFile(path.join(__dirname, 'about.html'));
}

function buildMenu() {
  const template = [
    {
      label: 'Arquivo',
      submenu: [
        {
          label: 'Recarregar',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow && mainWindow.webContents.reload(),
        },
        { type: 'separator' },
        {
          label: 'Iniciar com o sistema',
          type: 'checkbox',
          checked: autostartEnabled(),
          click: (item) => setAutostart(item.checked),
        },
        {
          label: 'Fechar minimiza para a bandeja',
          type: 'checkbox',
          checked: prefs.fecharParaBandeja,
          click: (item) => {
            prefs.fecharParaBandeja = item.checked;
            savePrefs(prefs);
          },
        },
        { type: 'separator' },
        {
          label: 'Sair',
          accelerator: 'CmdOrCtrl+Q',
          click: () => { quitting = true; app.quit(); },
        },
      ],
    },
    {
      label: 'Exibir',
      submenu: [
        {
          label: 'Aumentar zoom',
          accelerator: 'CmdOrCtrl+Plus',
          click: () => setZoom(prefs.zoom + 0.5),
        },
        {
          label: 'Diminuir zoom',
          accelerator: 'CmdOrCtrl+-',
          click: () => setZoom(prefs.zoom - 0.5),
        },
        {
          label: 'Zoom normal',
          accelerator: 'CmdOrCtrl+0',
          click: () => setZoom(0),
        },
        { type: 'separator' },
        {
          label: 'Tela cheia',
          accelerator: 'F11',
          click: () => mainWindow &&
            mainWindow.setFullScreen(!mainWindow.isFullScreen()),
        },
        {
          label: 'Mostrar/ocultar (Ctrl+Alt+M)',
          click: toggleWindow,
        },
      ],
    },
    {
      label: 'Ajuda',
      submenu: [
        { label: 'Sobre a Musa para Linux', click: openAbout },
        {
          label: 'Abrir muse.ai no navegador padrão',
          click: () => shell.openExternal(MUSE_URL),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createTray() {
  try {
    const icon = nativeImage.createFromPath(ICON_PATH)
      .resize({ width: 24, height: 24 });
    tray = new Tray(icon);
    tray.setToolTip('Musa para Linux (cliente não oficial)');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Mostrar/ocultar', click: toggleWindow },
      {
        label: 'Recarregar',
        click: () => mainWindow && mainWindow.webContents.reload(),
      },
      { type: 'separator' },
      { label: 'Sair', click: () => { quitting = true; app.quit(); } },
    ]));
    tray.on('click', toggleWindow);
  } catch {
    // Sem bandeja (alguns ambientes Wayland/GNOME sem extensão): o
    // aplicativo continua funcionando só com a janela.
    tray = null;
  }
}

function createWindow() {
  const ses = session.fromPartition('persist:musa');

  // User-Agent sem os tokens do Electron, para a página oficial se
  // comportar como num Chromium comum.
  const ua = ses.getUserAgent()
    .replace(/\sElectron\/[\d.]+/, '')
    .replace(/\smusa-linux\/[\d.]+/i, '');
  ses.setUserAgent(ua);

  // Microfone/câmera/notificações/clipboard só para a origem oficial.
  ses.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(permissionAllowed(permission, webContents.getURL()));
  });
  ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return permissionAllowed(permission, requestingOrigin);
  });

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 480,
    minHeight: 400,
    title: 'Musa para Linux',
    icon: ICON_PATH,
    autoHideMenuBar: false,
    webPreferences: {
      partition: 'persist:musa',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setZoomLevel(prefs.zoom || 0);
  mainWindow.loadURL(MUSE_URL);

  // Janelas novas: Muse fica dentro; o resto vai para o navegador padrão.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const decision = windowOpenDecision(url);
    if (decision === 'external') shell.openExternal(url);
    if (decision === 'internal') mainWindow.loadURL(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!quitting && prefs.fecharParaBandeja && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    createTray();
    // Atalho global; no Wayland pode ser recusado pelo compositor.
    try {
      globalShortcut.register('CommandOrControl+Alt+M', toggleWindow);
    } catch {
      // Sem atalho global: menu e bandeja continuam valendo.
    }
  });

  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('activate', () => {
    if (!mainWindow) createWindow();
  });
}
