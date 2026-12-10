const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PackageManager } = require('../../apps/desktop/electron/packages.cjs');

test('local catalog labels installed packages from dpkg', async () => {
  const catalog = await new PackageManager().catalog('', '@system');
  assert.ok(catalog.names.includes('bash'));
  assert.ok(catalog.installed.includes('bash'));
});

test('remote installation uses target catalog, streams output and verifies dpkg', async () => {
  const commands = [];
  let installed = false;
  const manager = new PackageManager(async (host, args, install, notify) => {
    assert.equal(host, 'robot@device');
    commands.push(args);
    if (args[0] === '/bin/sh') return '\njazzy\n';
    if (args[0] === '/usr/bin/apt-cache') return 'ros-jazzy-nav2-bringup\nros-humble-nav2-bringup\n';
    if (args[0] === '/usr/bin/sudo') { notify('Setting up package\n'); installed = true; return ''; }
    if (args[0] === '/usr/bin/dpkg-query' && args[2].includes('binary:Package'))
      return installed ? 'ros-jazzy-nav2-bringup\tinstalled\n' : 'ros-jazzy-nav2-bringup\tconfig-files\n';
    if (args[0] === '/usr/bin/dpkg-query') return 'install ok installed 1.0';
    assert.fail('Unexpected command ' + args[0]);
  });
  const catalog = await manager.catalog('robot@device');
  assert.deepEqual(catalog.names, ['ros-jazzy-nav2-bringup']);
  assert.deepEqual(catalog.installed, []);
  await assert.rejects(manager.install('robot@device','humble','ros-humble-nav2-bringup'), /installed distribution/);
  await assert.rejects(manager.catalog('-invalid'), /valid SSH/);
  let output = '';
  assert.match(await manager.install('robot@device','jazzy',catalog.names[0], chunk => { output += chunk; }), /1.0 installed/);
  assert.match(output, /Setting up package[\s\S]*installed/);
  assert.ok((await manager.catalog('robot@device')).installed.includes(catalog.names[0]));
  assert.equal(commands.some(args => args.includes('-s')), false);
});

test('failed installation is recorded and can be retried', async () => {
  let fail = true;
  const manager = new PackageManager(async (_, args, install, notify) => {
    if (args[0] === '/bin/sh') return '\njazzy\n';
    if (args[0] === '/usr/bin/apt-cache') return 'ros-jazzy-test\n';
    if (install) { notify('Downloading\n'); if (fail) throw new Error('APT failed'); return ''; }
    if (args[2].includes('binary:Package')) return '';
    return 'install ok installed 1.0';
  });
  await assert.rejects(manager.install('','jazzy','ros-jazzy-test'), /APT failed/);
  assert.match(manager.log, /Downloading[\s\S]*Installation failed/);
  fail = false;
  assert.match(await manager.install('','jazzy','ros-jazzy-test'), /installed/);
});
