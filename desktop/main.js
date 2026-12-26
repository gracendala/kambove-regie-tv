// Application PC de la Régie Kambove TV : une fenêtre qui ouvre la régie en ligne
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const REGIE_URL = 'https://regie.kambovetabernacle.org';
// Adresses autorisées dans la fenêtre (la régie et la connexion Cloudflare Access)
const ALLOWED = (url) => {
  try {
    const host = new URL(url).hostname;
    return host === 'regie.kambovetabernacle.org' || host.endsWith('.cloudflareaccess.com') || url.startsWith('file:');
  } catch {
    return false;
  }
};

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: '#0f172a',
    title: 'Régie Kambove TV',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true }
  });

  win.loadURL(REGIE_URL);

  // Serveur ou tunnel injoignable : page « Réessayer »
  win.webContents.on('did-fail-load', (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3 && !url.startsWith('file:')) {
      win.loadFile(path.join(__dirname, 'erreur.html'));
    }
  });

  // Les liens externes s'ouvrent dans le navigateur, pas dans la régie
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!ALLOWED(url)) shell.openExternal(url);
    return { action: ALLOWED(url) ? 'allow' : 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!ALLOWED(url)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
}

// Une seule fenêtre de régie à la fois
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });

  // Menu minimal : F5 recharge, Ctrl+Maj+I pour le débogage
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Régie', submenu: [{ role: 'reload', label: 'Recharger' }, { role: 'togglefullscreen', label: 'Plein écran' }, { type: 'separator' }, { role: 'quit', label: 'Quitter' }] },
    { label: 'Affichage', submenu: [{ role: 'zoomIn', label: 'Agrandir' }, { role: 'zoomOut', label: 'Réduire' }, { role: 'resetZoom', label: 'Taille normale' }, { role: 'toggleDevTools', label: 'Outils de développement' }] }
  ]));

  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
