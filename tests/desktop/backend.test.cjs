const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { stat } = require('node:fs/promises');
const { LocalBackend } = require('../../apps/desktop/electron/backend.cjs');

test('private transport coalesces requests, restarts after exit and cleans up', async (t) => {
  const backend = new LocalBackend(process.cwd());
  t.after(() => backend.close());
  const pending = backend.inspect();
  assert.equal(pending, backend.inspect());
  const first = await pending;
  assert.equal(first.schema_version, 1);
  assert.equal((await stat(backend.directory)).mode & 0o777, 0o700);
  const firstChild = backend.child;
  const stopped = once(firstChild, 'exit');
  firstChild.kill();
  await stopped;
  const second = await backend.inspect();
  assert.notEqual(backend.child.pid, firstChild.pid);
  assert.notEqual(second.observed_at, first.observed_at);
  const closed = once(backend.child, 'exit');
  backend.close();
  await closed;
  await assert.rejects(stat(backend.directory), { code: 'ENOENT' });
});
