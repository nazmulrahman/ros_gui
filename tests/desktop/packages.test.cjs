const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PackageManager } = require('../../apps/desktop/electron/packages.cjs');

test('local catalog and real APT simulation', async () => {
  const manager = new PackageManager();
  const catalog = await manager.catalog('', '@system');
  assert.ok(catalog.names.includes('bash'));
  const plan = await manager.preview('', '@system', 'bash');
  assert.match(plan.command, /pkexec.*install bash$/);
  assert.ok(plan.output.trim());
  assert.equal(await manager.install(plan.id, async () => false), 'Installation cancelled.');
  await assert.rejects(
    manager.install(plan.id, async () => true),
    /Preview/,
  );
});

test('remote plan uses target distribution, requires consent and verifies result', async () => {
  const commands = [];
  const manager = new PackageManager(async (host, args) => {
    assert.equal(host, 'robot@device');
    commands.push(args);
    switch (args[0]) {
      case '/bin/sh':
        return '\njazzy\n';
      case '/usr/bin/apt-cache':
        return 'ros-jazzy-nav2-bringup\nros-humble-nav2-bringup\n';
      case '/usr/bin/apt-get':
        return 'Inst ros-jazzy-nav2-bringup';
      case '/usr/bin/sudo':
        return '';
      case '/usr/bin/dpkg-query':
        return 'install ok installed 1.0';
    }
  });
  const catalog = await manager.catalog('robot@device');
  assert.deepEqual(catalog.names, ['ros-jazzy-nav2-bringup']);
  await assert.rejects(
    manager.preview('robot@device', 'humble', 'ros-humble-nav2-bringup'),
    /installed distribution/,
  );
  await assert.rejects(manager.catalog('-invalid'), /valid SSH/);
  const plan = await manager.preview('robot@device', 'jazzy', catalog.names[0]);
  assert.equal(
    commands.some((a) => a[0] === '/usr/bin/sudo'),
    false,
  );
  assert.match(await manager.install(plan.id, async () => true), /1.0 installed on robot@device/);
  assert.deepEqual(commands.at(-2), [
    '/usr/bin/sudo',
    '-n',
    '--',
    '/usr/bin/apt-get',
    '--no-remove',
    '--assume-yes',
    'install',
    catalog.names[0],
  ]);
});

test('multiple unsourced distributions require a choice and changed plans require new review', async () => {
  let simulations = 0;
  const manager = new PackageManager(async (_, args) => {
    if (args[0] === '/bin/sh') return '\nhumble\njazzy\n';
    if (args[0] === '/usr/bin/apt-cache') return 'ros-jazzy-rclpy\n';
    if (args.includes('-s')) return String(++simulations);
    assert.fail('Unexpected installation');
  });
  assert.equal((await manager.catalog('')).distro, '');
  const plan = await manager.preview('', 'jazzy', 'ros-jazzy-rclpy');
  await assert.rejects(
    manager.install(plan.id, async () => true),
    /plan changed/,
  );
});
