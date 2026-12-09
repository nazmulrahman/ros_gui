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
  assert.deepEqual(await page.evaluate(() => Object.keys(window.studio)), ['packages', 'graph', 'inspect']);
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
    'rclpy.init()',
    'a = rclpy.create_node("source", namespace="/map_test")',
    'b = rclpy.create_node("sink", namespace="/map_test")',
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
  const canvas = page.locator('.graph-viewport svg');
  const width = Number(await canvas.getAttribute('width'));
  if (process.env.STUDIO_GRAPH_SCREENSHOT) await canvas.screenshot({ path: process.env.STUDIO_GRAPH_SCREENSHOT });
  await page.getByLabel('Zoom').selectOption('2');
  assert.equal(Number(await canvas.getAttribute('width')), width*2);
  await page.getByText('Endpoint details',{exact:true}).click();
  await visible(heading(page,'Topic endpoints'));
});

test('package search and installation preview through Electron',async t=>{
  const {app,page}=await session(t);
  await button(page,'Package manager').click();
  const catalog=page.getByLabel('Package catalog');
  await catalog.selectOption('@system');
  await page.getByLabel('Search packages').fill('bash');
  await button(page,'bash').click();
  await visible(heading(page,'Install preview'));
  await visible(page.getByText('/usr/bin/pkexec /usr/bin/apt-get --no-remove --assume-yes install bash',{exact:true}));
  await app.evaluate(({dialog})=>{dialog.showMessageBox=async()=>({response:0});});
  await button(page,'Install bash').click();
  await visible(page.getByText('Installation cancelled.'));
  await page.getByLabel('Installation target').selectOption('ssh');
  await page.getByLabel('SSH host').fill('-invalid');
  await button(page,'Connect to device').click();
  await visible(page.getByRole('alert'));
});
