const { spawn } = require('node:child_process');

function validate(name, type, request) {
  if (typeof name !== 'string' || name.length > 255 || !/^\/(?:[A-Za-z_][A-Za-z0-9_]*\/)*[A-Za-z_][A-Za-z0-9_]*$/.test(name))
    throw new Error('Invalid fully qualified service name.');
  if (typeof type !== 'string' || type.length > 255 || !/^[A-Za-z][A-Za-z0-9_]*\/srv\/[A-Za-z][A-Za-z0-9_]*$/.test(type))
    throw new Error('Invalid service type.');
  if (!request || typeof request !== 'object' || Array.isArray(request) || Buffer.byteLength(JSON.stringify(request)) > 32000)
    throw new Error('Request must be a JSON object smaller than 32 KB.');
}
function runService(root, data) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.ROS_STUDIO_PYTHON || 'python3', ['-m', 'backend.ros.service_call'],
      {cwd:root, stdio:['pipe','pipe','pipe']});
    let output = '', errors = '', timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, 12000);
    child.stdout.on('data', chunk => { output += chunk; if (output.length > 200000) child.kill(); });
    child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-2000); });
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', code => {
      clearTimeout(timer);
      if (timedOut) return reject(new Error('Service operation timed out. The server may have processed the request.'));
      if (code !== 0) return reject(new Error(errors || 'Service worker failed.'));
      try { resolve(JSON.parse(output)); } catch { reject(new Error('Invalid service worker response.')); }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(data));
  });
}
module.exports = { validate, runService };
