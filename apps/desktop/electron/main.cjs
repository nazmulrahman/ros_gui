const {WorkspaceManager} = require('./workspace.cjs');
const workspace = new WorkspaceManager();
const { validate, runService } = require('./service.cjs');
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
let workspaceParent = null;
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
    ['workspace:choose', async create => {
      if (typeof create !== 'boolean') throw new Error('Invalid workspace mode.');
      const selected = await dialog.showOpenDialog(window, {properties:['openDirectory'], title:create ? 'Choose a parent directory' : 'Open ROS workspace'});
      if (selected.canceled) return null;
      if (!create) return workspace.open(selected.filePaths[0]);
      workspaceParent = selected.filePaths[0];
      return {parent: workspaceParent};
    }],
    ['workspace:create', async (parent, name) => {
      if (parent !== workspaceParent) throw new Error('Choose a parent directory first.');
      const state = await workspace.create(parent,name);
      workspaceParent = null;
      return state;
    }],
    ['workspace:state', () => workspace.state()],
    ['workspace:generate', (name,email,maintainer,buildType,nodeName) => workspace.generate(name,email,maintainer,buildType,nodeName)],
    ['workspace:create-node', (packageName,nodeName) => workspace.createNode(packageName,nodeName)],
    ['workspace:source', () => workspace.source()],
    ['workspace:inspect-package', name => workspace.inspectPackage(name)],
    ['workspace:read-parameters', (name,filename) => workspace.readParameters(name,filename)],
    ['workspace:inspect-launch', (name,target) => workspace.inspectLaunch(name,target)],
    ['workspace:start-package', (name,kind,target,args,params) => workspace.startPackage(name,kind,target,args,params)],
    ['workspace:build', () => workspace.build()],
    ['workspace:cancel', () => workspace.cancel()],
    ['packages:catalog', (host, distro) => packages.catalog(host, distro)],
    ['packages:log', () => ({text: packages.log, busy: packages.busy})],
    [
      'packages:install',
      (host, distro, name) => packages.install(host, distro, name, chunk => {
        if (window && !window.isDestroyed()) window.webContents.send('packages:output', {chunk, done: false});
      }).finally(() => {
        if (window && !window.isDestroyed()) window.webContents.send('packages:output', {chunk: '', done: true});
      }),
    ],
    ['service:template', (name, type) => {
      validate(name, type, {});
      return runService(app.getAppPath(), {operation:'template', name, interface:type});
    }],
    ['service:call', async (name, type, request) => {
      validate(name, type, request);
      const answer = await dialog.showMessageBox(window, {type:'question', buttons:['Cancel','Call service'],
        defaultId:0, cancelId:0, message:'Call ' + name + '?',
        detail:'Type: ' + type + '\nRequest:\n' + JSON.stringify(request, null, 2)});
      if (answer.response !== 1) return {cancelled:true};
      return runService(app.getAppPath(), {operation:'call', name, interface:type, request});
    }],
    ['environment:inspect', () => backend.inspect()],
    ['interface:show', name => {
      if (typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*\/(msg|srv|action)\/[A-Za-z][A-Za-z0-9_]*$/.test(name) || name.length > 255) throw new Error('Invalid interface name.');
      return backend.inspectOnce('/api/v1/interface?name=' + encodeURIComponent(name));
    }],
    ['interfaces:list', () => backend.inspectOnce('/api/v1/interfaces')],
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
    if (packages.busy || workspace.child) {
      event.preventDefault();
      dialog.showErrorBox('Package manager', 'Wait for the current operation to finish before closing Studio.');
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.once('ready-to-show', () => window.show());
  await window.loadURL(entry);
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => backend?.close());
