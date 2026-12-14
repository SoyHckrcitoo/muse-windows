'use strict';
/*
 * Muse para Windows (no oficial) — con pestañas de otras IAs
 * ------------------------------------------------------------
 * Ventana de escritorio propia con una pestaña por IA (Muse, ChatGPT,
 * Gemini, Claude, Grok, Copilot, Perplexity y DeepSeek). Cada pestaña
 * tiene su sesión persistente separada: inicias sesión una vez en cada
 * servicio con tu propia cuenta y la app lo recuerda, igual que el
 * navegador. No guarda contraseñas ni cambia de cuenta: son tus mismas
 * cuentas, con sus mismos límites.
 */
const { app, BrowserWindow, Menu, shell, Tray, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Dominios de cada servicio que deben abrirse DENTRO de la app.
const SERVICE_HOSTS = {
  muse: ['muse.ai', 'meta.com', 'facebook.com', 'instagram.com', 'messenger.com', 'whatsapp.com'],
  chatgpt: ['chatgpt.com', 'openai.com'],
  gemini: ['gemini.google.com', 'google.com'],
  claude: ['claude.ai', 'anthropic.com'],
  grok: ['grok.com', 'x.com', 'x.ai'],
  copilot: ['copilot.microsoft.com', 'microsoft.com', 'bing.com', 'live.com'],
  perplexity: ['perplexity.ai'],
  deepseek: ['deepseek.com'],
};
// Dominios de inicio de sesión comunes (Google, Microsoft, Apple...).
const AUTH_HOSTS = [
  'accounts.google.com', 'login.microsoftonline.com', 'login.live.com',
  'appleid.apple.com', 'auth.openai.com', 'accountscenter.meta.com',
  'login.microsoft.com', 'github.com',
];
const ALL_INTERNAL = [...new Set([...Object.values(SERVICE_HOSTS).flat(), ...AUTH_HOSTS])];

let mainWindow = null;
let tray = null;
let isQuitting = false;

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return {}; }
}
function saveState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    fs.writeFileSync(stateFile(), JSON.stringify({
      bounds: mainWindow.getBounds(),
      maximized: mainWindow.isMaximized(),
    }));
  } catch { /* sin importancia */ }
}

function hostMatches(host, list) {
  return list.some((h) => host === h || host.endsWith('.' + h));
}
function isInternal(url) {
  try { return hostMatches(new URL(url).hostname, ALL_INTERNAL); }
  catch { return false; }
}
function serviceForUrl(url) {
  try {
    const host = new URL(url).hostname;
    for (const [id, hosts] of Object.entries(SERVICE_HOSTS)) {
      if (hostMatches(host, hosts)) return id;
    }
  } catch { /* URL rara */ }
  return 'muse';
}

// Reglas para cada pestaña (webview) y sus ventanas emergentes de login.
function guardWebContents(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isInternal(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 560, height: 760, autoHideMenuBar: true,
          webPreferences: {
            partition: 'persist:' + serviceForUrl(url),
            contextIsolation: true, nodeIntegration: false, sandbox: true,
          },
        },
      };
    }
    shell.openExternal(url); // enlaces externos -> tu navegador
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (!isInternal(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
  // Atajos de pestañas aunque el foco esté dentro de una IA.
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || !input.control || input.alt) return;
    const key = (input.key || '').toLowerCase();
    if (key >= '1' && key <= '8') {
      event.preventDefault();
      mainWindow?.webContents.send('switch-tab', Number(key) - 1);
    } else if (key === 'tab') {
      event.preventDefault();
      mainWindow?.webContents.send('switch-tab', input.shift ? 'prev' : 'next');
    } else if (key === 'r') {
      event.preventDefault();
      mainWindow?.webContents.send('reload-tab');
    } else if (key === 'h') {
      event.preventDefault();
      mainWindow?.webContents.send('home-tab');
    }
  });
}

function createWindow() {
  const state = loadState();
  const bounds = state.bounds || {};
  mainWindow = new BrowserWindow({
    width: bounds.width || 1320,
    height: bounds.height || 880,
    x: bounds.x,
    y: bounds.y,
    minWidth: 960,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0b0b10',
    title: 'Muse',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
      spellcheck: true,
    },
  });
  if (state.maximized) mainWindow.maximize();

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', (event) => {
    saveState();
    if (!isQuitting && tray) {
      event.preventDefault(); // cerrar = minimizar a la bandeja
      mainWindow.hide();
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadFile(path.join(__dirname, 'shell.html'));
  return mainWindow;
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.png');
  const image = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(image);
  tray.setToolTip('Muse');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Muse', click: () => { if (mainWindow) { mainWindow.show(); mainWindow.focus(); } else createWindow(); } },
    { label: 'Recargar pestaña', click: () => mainWindow?.webContents.send('reload-tab') },
    { type: 'separator' },
    { label: 'Salir', click: () => { isQuitting = true; app.quit(); } },
  ]));
  tray.on('click', () => {
    if (!mainWindow) return createWindow();
    if (mainWindow.isVisible()) mainWindow.hide();
    else { mainWindow.show(); mainWindow.focus(); }
  });
}

function createMenu() {
  const names = ['Muse', 'ChatGPT', 'Gemini', 'Claude', 'Grok', 'Copilot', 'Perplexity', 'DeepSeek'];
  const template = [
    {
      label: 'Muse',
      submenu: [
        { label: 'Ir al inicio de la pestaña', accelerator: 'Ctrl+H', click: () => mainWindow?.webContents.send('home-tab') },
        { label: 'Recargar pestaña', accelerator: 'Ctrl+R', click: () => mainWindow?.webContents.send('reload-tab') },
        { type: 'separator' },
        { label: 'Salir', accelerator: 'Ctrl+Q', click: () => { isQuitting = true; app.quit(); } },
      ],
    },
    {
      label: 'Pestañas',
      submenu: names.map((name, i) => ({
        label: name,
        accelerator: 'Ctrl+' + (i + 1),
        click: () => mainWindow?.webContents.send('switch-tab', i),
      })),
    },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' },
        { role: 'resetZoom', label: 'Zoom normal' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Una sola instancia: si la abres otra vez, trae la ventana al frente.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  // Cada webview (pestaña) y cada popup de login pasa por las mismas reglas.
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'webview' || contents.getType() === 'window') {
      guardWebContents(contents);
    }
  });
  app.whenReady().then(() => {
    createMenu();
    createWindow();
    createTray();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('before-quit', () => { isQuitting = true; saveState(); });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
