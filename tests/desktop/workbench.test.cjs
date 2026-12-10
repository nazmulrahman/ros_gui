const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright-core');
const executablePath = require('electron');

async function launch(profile, env = {}) {
  const app = await _electron.launch({
    executablePath,
    chromiumSandbox: true,
    timeout: 20000,
    args: ['--user-data-dir=' + profile, '.'],
    env: { ...process.env, ...env },
  });
  try {
    const page = await app.firstWindow({ timeout: 10000 });
    page.setDefaultTimeout(6000);
    return { app, page };
  } catch (error) {
    await app.close();
    throw error;
  }
}
async function session(t, env = {}) {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-test-profile-'));
  let current;
  t.after(async () => {
    try {
      await current?.close();
    } finally {
      await fs.rm(profile, { recursive: true, force: true });
    }
  });
  async function start() {
    const result = await launch(profile, env);
    current = result.app;
    return result;
  }
  return {
    ...(await start()),
    profile,
    restart: async () => {
      await current.close();
      return start();
    },
  };
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const visible = (locator) => locator.waitFor({ state: 'visible' });

test('local desktop, provenance, layout, preferences, offline guide and keyboard search', async (t) => {
  const desktop = await session(t);
  let { app, page } = desktop;
  const faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  await visible(page.getByText('Received 14 environment checks.'));
  assert.equal(await page.locator('tbody tr').count(), 14);
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');
  assert.deepEqual(await page.evaluate(() => Object.keys(window.studio)), ['workspace', 'packages', 'serviceTemplate', 'callService', 'interfaces', 'interface', 'graph', 'inspect']);
  const prefs = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences(),
  );
  assert.equal(prefs.sandbox, true);
  assert.equal(prefs.contextIsolation, true);
  assert.equal(prefs.nodeIntegration, false);
  await button(page, 'Refresh').click();
  await visible(page.getByText('Received 14 environment checks.').nth(1));
  await button(page, 'Tools').click();
  assert.equal(await page.locator('tbody tr').count(), 5);
  await button(page, 'git').click();
  await visible(page.locator('.inspector').getByText('PATH', { exact: true }));
  assert.equal(
    await page.locator('.inspector .value-block').textContent(),
    await page.locator('tr[data-selected=true] .clipped').textContent(),
  );
  await button(page, 'Local machine').click();
  assert.equal(await page.locator('.tree-branch').count(), 0);
  await button(page, 'Local machine').click();
  await button(page, 'Toggle sidebar').click();
  assert.equal(await page.locator('.sidebar').count(), 0);
  await button(page, 'Toggle sidebar').click();
  await page.keyboard.press('Control+Shift+P');
  await page.getByPlaceholder('Search commands and environment checks').fill('inspect active distribution');
  await page.keyboard.press('Enter');
  await visible(heading(page, 'Active distribution'));
  assert.equal(await page.locator('tbody tr').count(), 6);
  await button(page, 'Close Output').click();
  await page.getByLabel('Session output').waitFor({ state: 'detached' });
  await button(page, 'Toggle output').click();
  await visible(page.getByLabel('Session output'));
  await button(page, 'Toggle inspector').click();
  await page.locator('.inspector').waitFor({ state: 'detached' });
  await button(page, 'Toggle inspector').click();
  await visible(page.locator('.inspector'));
  await button(page, 'Open field guide').click();
  await visible(heading(page, 'Nodes and topics'));
  for (const [name, phrase] of [
    ['Topic', 'names a stream'],
    ['Subscriber', 'receives messages'],
    ['Publisher', 'sends typed messages'],
  ]) {
    await button(page, name).click();
    assert.match(await page.locator('.concept').textContent(), new RegExp(phrase));
  }
  await button(page, 'Inspect ROS environment').click();
  await visible(heading(page, 'Environment inspector'));
  await button(page, 'Open settings').click();
  for (const theme of ['light', 'dark', 'system']) {
    await page.getByLabel('Appearance').selectOption(theme);
    const expected =
      theme === 'system'
        ? await page.evaluate(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
        : theme;
    await page.locator('main[data-theme=' + expected + ']').waitFor();
  }
  await page.getByLabel('Appearance').selectOption('dark');
  await page.getByLabel('Row density').selectOption('comfortable');
  await page.getByLabel('Interface scale').selectOption('110');
  await page.getByLabel('Experience level').selectOption('beginner');
  await button(page, 'Environment explorer').click();
  await visible(page.locator('.hint'));
  assert.equal(
    await page
      .locator('tbody tr')
      .first()
      .evaluate((el) => Math.round(parseFloat(getComputedStyle(el).height))),
    34,
  );
  assert.equal(await page.locator('main').evaluate((el) => getComputedStyle(el).zoom), '1.1');
  await button(page, 'Close Output').click();
  await page.waitForFunction(() => !JSON.parse(localStorage.getItem('studio.layout.v1')).panels.output);
  assert.deepEqual(faults, []);
  ({ app, page } = await desktop.restart());
  await visible(heading(page, 'Environment inspector'));
  await visible(page.locator('.hint'));
  assert.equal(await page.locator('main').getAttribute('data-theme'), 'dark');
  assert.equal(await page.locator('main').getAttribute('data-density'), 'comfortable');
  assert.equal(await page.getByLabel('Session output').count(), 0);
  await button(page, 'Open settings').click();
  if (process.env.STUDIO_TEST_DARK_SCREENSHOT)
    await page.screenshot({ path: process.env.STUDIO_TEST_DARK_SCREENSHOT });
  await button(page, 'Restore default layout').click();
  await visible(page.getByLabel('Session output'));
  await visible(heading(page, 'Environment inspector'));
});

test('missing interpreter leaves settings and learning usable and refresh retryable', async (t) => {
  const { app, page } = await session(t, { ROS_STUDIO_PYTHON: '/missing/studio-python' });
  await visible(page.getByText('Environment unavailable', { exact: true }));
  assert.equal(await page.locator('tbody tr').count(), 0);
  await button(page, 'Retry inspection').click();
  await visible(page.locator('.output code').filter({ hasText: 'Backend unavailable' }).nth(1));
  await button(page, 'Open field guide').click();
  await visible(heading(page, 'Nodes and topics'));
  await button(page, 'Open settings').click();
  await visible(heading(page, 'Settings'));
});

test('panel geometry, split, maximize, restored layout and recovery from damaged preferences', async (t) => {
  const { app, page } = await session(t);
  await visible(page.getByText('Received 14 environment checks.'));
  const inspector = page.locator('.inspector');
  const initial = await inspector.boundingBox();
  assert.ok(initial.width >= 260 && initial.width <= 340, JSON.stringify(initial));
  const divider = page
    .locator('.dv-split-view-container.dv-horizontal > .dv-sash-container > .dv-sash.dv-enabled')
    .first();
  const handle = await divider.boundingBox();
  assert.ok(handle);
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x - 32, handle.y + handle.height / 2, { steps: 8 });
  await page.mouse.up();
  assert.ok((await inspector.boundingBox()).width > initial.width + 20);
  const openCommand = async (name) => {
    await page.keyboard.press('Control+Shift+P');
    const input = page.getByPlaceholder('Search commands and environment checks');
    await input.fill(name);
    await input.press('Enter');
  };
  await openCommand('Open field guide beside environment');
  await visible(heading(page, 'Nodes and topics'));
  await visible(heading(page, 'Environment inspector'));
  const envDoc = page.getByLabel('Environment document');
  const half = await envDoc.boundingBox();
  await page.locator('.doc-tab').filter({ hasText: 'Environment' }).dblclick();
  await page.waitForFunction(
    (width) => document.querySelector('.document').getBoundingClientRect().width > width + 150,
    half.width,
  );
  await page.locator('.doc-tab').filter({ hasText: 'Environment' }).dblclick();
  await visible(heading(page, 'Nodes and topics'));
  const guideTab = page.locator('.doc-tab').filter({ hasText: 'Field guide' });
  const envTab = page.locator('.doc-tab').filter({ hasText: 'Environment' });
  await guideTab.dragTo(envTab);
  await page.waitForFunction(
    () => {
      const groups = Array.from(document.querySelectorAll('.dv-tabs-and-actions-container'));
      return groups.some((g) => g.innerText.includes('Environment') && g.innerText.includes('Field guide'));
    },
    undefined,
    { timeout: 5000 },
  );
  await openCommand('Restore default layout');
  await visible(inspector);
  if (process.env.STUDIO_TEST_SCREENSHOT) await page.screenshot({ path: process.env.STUDIO_TEST_SCREENSHOT });
  await button(page, 'Open settings').click();
  await page.getByLabel('Experience level').selectOption('advanced');
  assert.equal(await button(page, 'Open field guide').count(), 0);
  await page.evaluate(() => {
    localStorage.setItem('studio.layout.v1', '{');
    localStorage.setItem('studio.preferences.v1', '{"theme":"broken","scale":"999"}');
  });
  await page.reload();
  await visible(heading(page, 'Environment inspector'));
  await visible(inspector);
  assert.equal(await page.locator('main').evaluate((el) => getComputedStyle(el).zoom), '1');
  await visible(button(page, 'Open field guide'));
});

test('unsourced subprocess retains host observations while ROS overrides are unset', async (t) => {
  const python =
    process.env.ROS_STUDIO_PYTHON ||
    require('node:child_process')
      .execFileSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' })
      .trim();
  const { page } = await session(t, {
    ROS_STUDIO_PYTHON: python,
    ROS_DISTRO: '',
    ROS_DOMAIN_ID: '',
    RMW_IMPLEMENTATION: '',
    AMENT_PREFIX_PATH: '',
    PYTHONPATH: '',
    PATH: '/usr/bin:/bin',
  });
  await visible(page.getByText('Received 14 environment checks.'));
  const checks = await page.evaluate(async () =>
    Object.fromEntries((await window.studio.inspect()).checks.map((c) => [c.id, c])),
  );
  for (const key of ['distro', 'domain', 'rmw', 'prefixes']) assert.equal(checks[key].state, 'unset');
  assert.equal(checks.python.state, 'detected');
  await button(page, 'Open field guide').click();
  await visible(heading(page, 'Nodes and topics'));
  await button(page, 'Search workbench').click();
  await page.getByPlaceholder('Search commands and environment checks').fill('missing command name');
  await visible(page.getByText('No matching commands or checks.'));
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
});

test('draw observed publisher and subscriber edges through the desktop API', async t => {
  const env = {ROS_LOCALHOST_ONLY:'1', ROS_DOMAIN_ID:'78'};
  const fixture = require('node:child_process').spawn(process.env.ROS_STUDIO_PYTHON || 'python3', ['-u','-c', [
    'import rclpy, sys',
    'from std_msgs.msg import String',
    'from std_srvs.srv import Trigger',
    'rclpy.init()',
    'a = rclpy.create_node("source", namespace="/map_test")',
    'b = rclpy.create_node("sink", namespace="/map_test")',
    'a.create_service(Trigger, "reset", lambda request, response: response)',
    'a.create_publisher(String, "events", 5)',
    'b.create_subscription(String, "events", lambda msg: None, 5)',
    'print("ready")',
    'sys.stdin.readline()',
    'a.destroy_node(); b.destroy_node(); rclpy.shutdown()',
  ].join('\n')], { env:{...process.env,...env}, stdio:['pipe','pipe','inherit'] });
  t.after(() => fixture.stdin.end());
  const lines = require('node:readline').createInterface({input:fixture.stdout});
  let ready = false;
  for await (const line of lines) { if (line === 'ready') { ready=true; break; } }
  assert.ok(ready);
  const {page} = await session(t, env);
  await button(page,'ROS graph').click();
  await button(page,'Capture snapshot').click();
  await visible(page.getByRole('img', {name:'ROS node and topic connections'}));
  for (const [from,to] of [['source','events'],['events','sink']]) {
    const edge = page.locator(`polyline[data-from="/map_test/${from}"][data-to="/map_test/${to}"]`);
    assert.match(await edge.getAttribute('marker-end'), /url/);
  }
  await page.getByRole('button', {name:'topic /map_test/events std_msgs/msg/String'}).click();
  await visible(heading(page, '/map_test/events'));
  await page.getByRole('button', {name:'Show definition of std_msgs/msg/String'}).first().click();
  await visible(page.getByText('string data', {exact:false}));
  await button(page,'Close Interface definition').click();
  if (!await page.locator('.graph-services').evaluate(el => el.open)) await page.locator('.graph-services summary').click();
  const service = page.locator('.service-row').filter({hasText:'/map_test/reset'});
  await visible(service);
  assert.match(await service.innerText(), /std_srvs\/srv\/Trigger/);
  assert.match(await service.innerText(), /\/map_test\/source/);
  await service.getByRole('button',{name:'Show definition of std_srvs/srv/Trigger'}).click();
  await visible(page.getByRole('dialog',{name:'Definition · /map_test/reset'}).getByText('bool success',{exact:false}));
  await button(page,'Close Definition · /map_test/reset').click();
  const canvas = page.locator('.graph-viewport svg');
  const width = Number(await canvas.getAttribute('width'));
  if (process.env.STUDIO_GRAPH_SCREENSHOT) await canvas.screenshot({ path: process.env.STUDIO_GRAPH_SCREENSHOT });
  await page.getByLabel('Zoom').selectOption('2');
  assert.equal(Number(await canvas.getAttribute('width')), width*2);
  await page.getByText('Endpoint details',{exact:true}).click();
  await visible(heading(page,'Topic endpoints'));
});

test('package selection labels installed packages and installs in one click',async t=>{
  const {app,page}=await session(t);
  await button(page,'Package manager').click();
  await page.getByLabel('Package catalog').selectOption('@system');
  await page.getByLabel('Search packages').fill('bash');
  const bash = page.locator('.package-results button').filter({hasText:/^bashInstalled$/});
  await visible(bash);
  await bash.click();
  assert.equal(await button(page,'Installed').isDisabled(), true);
  const candidate = await page.evaluate(async () => {
    const catalog = await window.studio.packages.catalog('', '@system');
    return catalog.names.find(name => !catalog.installed.includes(name));
  });
  assert.ok(candidate);
  await app.evaluate(() => {
    const localRequire = process.getBuiltinModule('module').createRequire(process.cwd() + '/package.json');
    const {PackageManager} = localRequire('./apps/desktop/electron/packages.cjs');
    const originalCatalog = PackageManager.prototype.catalog;
    let installedName;
    PackageManager.prototype.install = async function(host, distro, name, notify) {
      installedName = name;
      notify('Setting up ' + name + '\n');
      return name + ' installed on this computer';
    };
    PackageManager.prototype.catalog = async function(host, distro) {
      const result = await originalCatalog.call(this, host, distro);
      if (installedName) result.installed.push(installedName);
      return result;
    };
  });
  await page.getByLabel('Search packages').fill(candidate);
  await button(page,candidate).click();
  await button(page,'Install ' + candidate).click();
  await visible(page.getByText(candidate + ' installed on this computer'));
  await visible(page.getByLabel('Installation log').getByText('Setting up ' + candidate));
  await visible(page.locator('.package-results button').filter({hasText:candidate}).getByText('Installed'));
  assert.equal(await page.getByRole('heading',{name:'Review installation'}).count(),0);
});

test('browse real installed ROS interfaces', async t => {
  const {page} = await session(t);
  await button(page, 'Interface explorer').click();
  await page.getByLabel('Search interfaces').fill('std_msgs/msg/String');
  await button(page, 'std_msgs/msg/String').click();
  await visible(page.getByText('string data', {exact:false}));
});

test('capture the inherited graph even when middleware reports malformed node names', async t => {
  const {page} = await session(t);
  await button(page, 'ROS graph').click();
  await button(page, 'Capture snapshot').click();
  await visible(page.getByText(/Domain \d+ ·/));
  const warning = page.getByText(/Node enumeration failed/);
  if (await warning.count()) await visible(warning);
});

test('live graph discovers and removes nodes, preserves selection and pauses', async t => {
  const env = { ROS_LOCALHOST_ONLY:'1', ROS_DOMAIN_ID:'79' };
  const {page} = await session(t, env);
  await button(page, 'ROS graph').click();
  await button(page, 'Start live updates').click();
  await visible(page.getByText(/Domain 79 ·/));
  const child = require('node:child_process').spawn(process.env.ROS_STUDIO_PYTHON || 'python3', ['-u','-c', [
    'import rclpy,sys',
    'from std_msgs.msg import String',
    'rclpy.init()',
    'node=rclpy.create_node("live_source", namespace="/studio_live")',
    'node.create_publisher(String,"signal",5)',
    'print("ready")',
    'sys.stdin.readline()',
    'node.destroy_node(); rclpy.shutdown()',
  ].join('\n')], {env:{...process.env,...env}, stdio:['pipe','pipe','inherit']});
  t.after(() => child.stdin.end());
  const lines = require('node:readline').createInterface({input:child.stdout});
  for await (const line of lines) if (line === 'ready') break;
  const item = page.getByRole('button',{name:'topic /studio_live/signal std_msgs/msg/String'});
  await item.waitFor({state:'visible',timeout:15000});
  await item.click();
  await visible(heading(page,'/studio_live/signal'));
  await page.waitForTimeout(5500);
  await visible(heading(page,'/studio_live/signal'));
  child.stdin.end();
  await item.waitFor({state:'detached',timeout:16000});
  assert.equal(await heading(page,'/studio_live/signal').count(),0);
  await button(page,'Pause live updates').click();
  assert.equal(await button(page,'Start live updates').getAttribute('aria-pressed'),'false');
  await button(page,'Capture snapshot').click();
  await visible(page.getByText(/Domain 79 ·/));
});

test('failed graph refresh retains and identifies the last snapshot', async t => {
  const {app,page} = await session(t);
  await app.evaluate(({ipcMain}) => {
    ipcMain.removeHandler('graph:snapshot');
    let count = 0;
    ipcMain.handle('graph:snapshot', () => {
      if (count++ === 0) return {observed_at:new Date().toISOString(),domain_id:123,nodes:[],endpoints:[],warnings:[]};
      throw new Error('Discovery failed for test');
    });
  });
  await button(page,'ROS graph').click();
  await button(page,'Capture snapshot').click();
  await visible(page.getByText(/Domain 123 ·/));
  await button(page,'Capture snapshot').click();
  await visible(page.getByRole('alert').filter({hasText:'Showing the last successful snapshot'}));
  await visible(page.getByText(/Last successful snapshot · Domain 123/));
});

test('closing live graph stops further refreshes', async t => {
  const {app,page} = await session(t);
  await app.evaluate(({ipcMain}) => {
    ipcMain.removeHandler('graph:snapshot');
    globalThis.studioGraphTestCount = 0;
    ipcMain.handle('graph:snapshot', () => {
      globalThis.studioGraphTestCount++;
      return {observed_at:new Date().toISOString(),domain_id:123,nodes:[],endpoints:[],warnings:[]};
    });
  });
  await button(page,'ROS graph').click();
  await button(page,'Start live updates').click();
  await visible(page.getByText(/Domain 123 ·/));
  await button(page,'Close ROS graph').click();
  const before = await app.evaluate(() => globalThis.studioGraphTestCount);
  await page.waitForTimeout(3500);
  assert.equal(await app.evaluate(() => globalThis.studioGraphTestCount),before);
});

test('drag graph background to pan while nodes remain selectable', async t => {
  const {app,page} = await session(t);
  await app.evaluate(({ipcMain}) => {
    ipcMain.removeHandler('graph:snapshot');
    ipcMain.handle('graph:snapshot', () => ({
      observed_at:new Date().toISOString(), domain_id:123, warnings:[],
      nodes:Array.from({length:45},(_,i) => '/test/node_' + i), endpoints:[],
    }));
  });
  await button(page,'ROS graph').click();
  await button(page,'Capture snapshot').click();
  const viewport = page.getByLabel('Scrollable graph');
  await visible(viewport);
  const bounds = await viewport.boundingBox();
  const size = await viewport.evaluate(el => ({height:el.scrollHeight, client:el.clientHeight}));
  assert.ok(size.height > size.client + 80);
  await page.mouse.move(bounds.x + 220, bounds.y + 160);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 220, bounds.y + 40, {steps:8});
  await page.mouse.up();
  assert.ok(await viewport.evaluate(el => el.scrollTop) > 50);
  await viewport.evaluate(el => {el.scrollTop = 0;});
  const node = page.getByRole('button',{name:'node /test/node_0'});
  await node.click();
  await visible(heading(page,'/test/node_0'));
  await page.getByLabel('Zoom').selectOption('1.5');
  assert.equal(await page.getByLabel('Zoom').inputValue(),'1.5');
});

test('call a real service from the graph with explicit confirmation', async t => {
  const env = {ROS_LOCALHOST_ONLY:'1', ROS_DOMAIN_ID:'80'};
  const child = require('node:child_process').spawn(process.env.ROS_STUDIO_PYTHON || 'python3', ['-u','-c', [
    'import rclpy,sys,threading',
    'from std_srvs.srv import SetBool',
    'rclpy.init()',
    'node=rclpy.create_node("service_server", namespace="/studio_call")',
    'def callback(req,res):',
    ' print("called",req.data,flush=True)',
    ' res.success=req.data',
    ' res.message="received"',
    ' return res',
    'service=node.create_service(SetBool,"switch",callback)',
    'thread=threading.Thread(target=rclpy.spin,args=(node,),daemon=True); thread.start()',
    'print("ready",flush=True)',
    'sys.stdin.readline()',
    'rclpy.shutdown(); thread.join(); node.destroy_node()',
  ].join('\n')], {env:{...process.env,...env},stdio:['pipe','pipe','inherit']});
  t.after(() => child.stdin.end());
  const output = [];
  child.stdout.on('data', chunk => output.push(chunk.toString()));
  await new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start')),5000);
    child.stdout.on('data', chunk => {if (chunk.toString().includes('ready')) {clearTimeout(timer); resolve();}});
    child.on('error',reject);
  });
  const {app,page} = await session(t,env);
  await button(page,'ROS graph').click();
  await button(page,'Capture snapshot').click();
  if (!await page.locator('.graph-services').evaluate(el => el.open)) await page.locator('.graph-services summary').click();
  const service = page.locator('.service-row').filter({hasText:'/studio_call/switch'});
  await visible(service);
  await service.getByRole('button',{name:'Call std_srvs/srv/SetBool'}).click();
  await visible(page.getByRole('dialog',{name:'Call /studio_call/switch'}).getByLabel('Service request'));
  await page.getByLabel('Service request').fill('{"data":true}');
  await page.getByLabel('Enable control for this service').check();
  await app.evaluate(({dialog}) => { dialog.showMessageBox = async () => ({response:0}); });
  await button(page,'Call service').click();
  await visible(page.getByText('Call cancelled.'));
  assert.ok(!output.join('').includes('called'));
  await app.evaluate(({dialog}) => { dialog.showMessageBox = async () => ({response:1}); });
  await button(page,'Call service').click();
  await page.locator('.service-call pre').waitFor({state:'visible',timeout:12000});
  assert.match(await page.locator('.service-call pre').innerText(), /"success": true/);
  assert.match(output.join(''), /called True/);
  await page.getByLabel('Service request').fill('{bad');
  await button(page,'Call service').click();
  await visible(page.getByText(/JSON/).last());
});

test('create a workspace and Python package in the desktop', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(),'studio-desktop-ws-'));
  t.after(() => fs.rm(directory,{recursive:true,force:true}));
  const {app,page} = await session(t);
  await app.evaluate(({dialog}, dir) => {dialog.showOpenDialog = async () => ({canceled:false,filePaths:[dir]});},directory);
  await button(page,'Workspace').click();
  await button(page,'New workspace').click();
  await page.getByLabel('Workspace name').fill('robot_ws');
  await button(page,'Create workspace').click();
  await visible(page.getByText(path.join(directory,'robot_ws'),{exact:true}));
  await button(page,'Create package').click();
  await page.getByLabel('Package name').fill('studio_example');
  await page.getByLabel('Optional node name').fill('hello_node');
  await page.getByLabel('Maintainer name').fill('Test User');
  await page.getByLabel('Maintainer email').fill('user@example.com');
  await button(page,'Generate package').click();
  await visible(page.locator('.workspace-list-item').filter({hasText:'studio_example'}));
  await button(page,'Build workspace').click();
  await page.getByLabel('Workspace output').getByText('colcon build',{exact:false}).waitFor({timeout:120000});
  await page.getByLabel('Workspace output').getByText('Completed successfully',{exact:false}).waitFor({timeout:120000});
  assert.ok(await fs.stat(path.join(directory,'robot_ws','install','studio_example','share','studio_example','package.xml')));
  const source = path.join(directory,'robot_ws','src','studio_example');
  await fs.mkdir(path.join(source,'launch'));
  const launch = path.join(source,'launch','ui.launch.py');
  await fs.writeFile(launch, ['from launch import LaunchDescription','from launch.actions import DeclareLaunchArgument, LogInfo','from launch.substitutions import LaunchConfiguration','def generate_launch_description():','    return LaunchDescription([DeclareLaunchArgument("message", default_value="default"), LogInfo(msg=LaunchConfiguration("message"))])'].join('\n'));
  await fs.mkdir(path.join(source,'config'));
  const config = path.join(source,'config','params.yaml');
  await fs.writeFile(config, '/**:\n  ros__parameters:\n    use_sim_time: false\n');
  await button(page,'Source workspace').click();
  await visible(page.getByText('Sourced for workspace commands'));
  await page.locator('.workspace-list-item').filter({hasText:'studio_example'}).click();
  await visible(button(page,'params.yaml View'));
  if (process.env.STUDIO_WORKSPACE_SCREENSHOT) await page.screenshot({path:process.env.STUDIO_WORKSPACE_SCREENSHOT});
  await button(page,'params.yaml View').click();
  await visible(page.getByText('use_sim_time: false',{exact:false}));
  await button(page,'Close Parameter file').click();
  await button(page,'hello_node Run').click();
  await page.getByLabel('Parameter file').selectOption(config);
  await button(page,'Run node').click();
  await page.getByLabel('Workspace output').getByText('ros2 run',{exact:false}).waitFor({timeout:30000});
  await page.getByLabel('Workspace output').getByText('Completed successfully',{exact:false}).waitFor({timeout:30000});
  await button(page,'ui.launch.py Launch').click();
  await button(page,'Show launch arguments').click();
  await page.getByLabel('Workspace output').getByText('message',{exact:false}).waitFor({timeout:30000});
  await button(page,'ui.launch.py Launch').click();
  await page.getByLabel('Launch arguments (name:=value, one per line)').fill('message:=hello_from_studio');
  await button(page,'Start launch').click();
  await page.getByLabel('Workspace output').getByText('hello_from_studio',{exact:false}).waitFor({timeout:30000});

});

test('compact panels fit the workbench and dialogs remain accessible', async t => {
  const {app,page} = await session(t);
  await app.evaluate(({BrowserWindow,ipcMain}) => {
    BrowserWindow.getAllWindows()[0].setSize(900,600);
    ipcMain.removeHandler('graph:snapshot');
    ipcMain.handle('graph:snapshot', () => ({
      observed_at:new Date().toISOString(),domain_id:123,warnings:[],
      nodes:['/example/node'],endpoints:[{node:'/example/node',topic:'/example/data',interface:'std_msgs/msg/String',role:'publisher',reliability:'RELIABLE',durability:'VOLATILE'}],
      services:[{name:'/example/reset',interfaces:['std_srvs/srv/Trigger'],servers:['/example/node']}],
    }));
  });
  await button(page,'ROS graph').click();
  await button(page,'Capture snapshot').click();
  await visible(page.getByText(/Domain 123 ·/));
  const graph = await page.locator('.graph-screen').evaluate(el => ({height:el.clientHeight,scroll:el.scrollHeight}));
  assert.equal(graph.height,graph.scroll);
  const map = await page.locator('.graph-map').boundingBox();
  const inspector = await page.locator('.graph-inspector').boundingBox();
  assert.ok(inspector.x >= map.x + map.width - 1);
  if (process.env.STUDIO_LAYOUT_SCREENSHOT) await page.screenshot({path:process.env.STUDIO_LAYOUT_SCREENSHOT});
  await button(page,'Show definition of std_srvs/srv/Trigger').click();
  await visible(page.getByRole('dialog',{name:'Definition · /example/reset'}));
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(),0);
  await button(page,'Interface explorer').click();
  const columns = await page.locator('.catalog-layout').evaluate(el => [...el.children].map(child => child.getBoundingClientRect().x));
  assert.ok(columns[1] > columns[0]);
});
