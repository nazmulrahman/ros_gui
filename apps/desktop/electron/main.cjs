const { PackageManager } = require('./packages.cjs');
const packages = new PackageManager();
const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session } = require('electron');
const path = require('node:path');
const { readFile } = require('node:fs/promises');
const { LocalBackend } = require('./backend.cjs');

const origin = 'studio://workbench';
const entry = origin + '/index.html';
const distribution = path.resolve(__dirname, '../dist');
let backend;
let window;
app.setName('ROS 2 Studio');
protocol.registerSchemesAsPrivileged([{ scheme: 'studio', privileges: { standard: true, secure: true } }]);

app.whenReady().then(async () => {
  protocol.handle('studio', async (request) => {
    const url = new URL(request.url);
    if (url.host !== 'workbench' || !/^\/(index\.html|assets\/[\w.-]+\.(css|js))$/.test(url.pathname))
      return new Response(null, { status: 404 });
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
    try {
      const body = await readFile(path.join(distribution, url.pathname));
      return new Response(body, { headers: { 'Content-Type': types[path.extname(url.pathname)] } });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, answer) => answer(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  Menu.setApplicationMenu(null);
  backend = new LocalBackend(app.getAppPath());
  for (const [channel, inspect] of [
    ['packages:catalog', (host, distro) => packages.catalog(host, distro)],
    ['packages:preview', (host, distro, name) => packages.preview(host, distro, name)],
    [
      'packages:install',
      (id) =>
        packages.install(id, async (plan) => {
          const answer = await dialog.showMessageBox(window, {
            type: 'question',
            buttons: ['Cancel', 'Install'],
            defaultId: 0,
            cancelId: 0,
            message: 'Install ' + plan.name + '?',
            detail:
              'Target: ' +
              (plan.host || 'This computer') +
              '\nCatalog: ' +
              (plan.distro === '@system' ? 'System packages' : 'ROS ' + plan.distro) +
              '\n' +
              packages.command(plan).join(' '),
          });
          return answer.response === 1;
        }),
    ],
    ['environment:inspect', () => backend.inspect()],
    ['graph:snapshot', () => backend.inspectOnce('/api/v1/graph')],
  ]) {
    ipcMain.handle(channel, async (event, ...args) => {
      const frame = event.senderFrame;
      if (
        !window ||
        event.sender !== window.webContents ||
        !frame ||
        frame !== window.webContents.mainFrame ||
        frame.url !== entry
      )
        throw new Error('Unknown workbench frame.');
      return inspect(...args);
    });
  }
  window = new BrowserWindow({
    title: 'ROS 2 Studio',
    width: 1380,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#f6f7f9',
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  window.on('close', (event) => {
    if (packages.busy) {
      event.preventDefault();
      dialog.showErrorBox('Package manager', 'Wait for the installation to finish before closing Studio.');
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.once('ready-to-show', () => window.show());
  await window.loadURL(entry);
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => backend?.close());
