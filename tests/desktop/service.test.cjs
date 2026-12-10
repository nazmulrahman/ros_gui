const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validate,runService} = require('../../apps/desktop/electron/service.cjs');

test('service request validation, templates and unavailable server', async () => {
  assert.throws(() => validate('/valid', 'std_srvs/srv/SetBool', []), /JSON object/);
  assert.throws(() => validate('/bad;cmd', 'std_srvs/srv/SetBool', {}), /service name/);
  assert.throws(() => validate('/valid', 'std_msgs/msg/String', {}), /service type/);
  const template = await runService(process.cwd(), {operation:'template', name:'/studio_missing', interface:'std_srvs/srv/SetBool'});
  assert.deepEqual(template.request, {data:false});
  const invalid = await runService(process.cwd(), {operation:'call', name:'/studio_missing', interface:'std_srvs/srv/SetBool', request:{unknown:true}});
  assert.match(invalid.error, /unknown/);
  const missing = await runService(process.cwd(), {operation:'call', name:'/studio_missing', interface:'std_srvs/srv/SetBool', request:{data:true}});
  assert.match(missing.error, /unavailable; no request was sent/);
});
