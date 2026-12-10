const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

class LocalBackend {
  constructor(root) {
    this.root = root;
    this.directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ros2-studio-'));
    this.socket = path.join(this.directory, 'api.sock');
  }

  start() {
    if (this.child) return;
    fs.rmSync(this.socket, { force: true });
    const child = spawn(
      process.env.ROS_STUDIO_PYTHON || 'python3',
      ['-m', 'backend', '--socket', this.socket],
      {
        cwd: this.root,
        stdio: ['pipe', 'ignore', 'inherit'],
        shell: false,
      },
    );
    this.child = child;
    child.once('error', () => {
      if (this.child === child) this.child = null;
    });
    child.once('exit', () => {
      if (this.child === child) this.child = null;
    });
  }

  request(resource) {
    return new Promise((resolve, reject) => {
      const req = http.get({ socketPath: this.socket, path: resource, agent: false }, (res) => {
        const chunks = [];
        let size = 0;
        res.on('error', reject);
        res.on('data', (chunk) => {
          size += chunk.length;
          if (size > 256 * 1024) req.destroy(new Error('Inventory exceeds the response limit.'));
          else chunks.push(chunk);
        });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            let detail;
            try { detail = JSON.parse(Buffer.concat(chunks).toString()).detail; } catch {}
            return reject(new Error(typeof detail === 'string' ? detail : 'Backend request failed (HTTP ' + res.statusCode + ').'));
          }
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString()));
          } catch {
            reject(new Error('Invalid inventory response.'));
          }
        });
      });
      req.setTimeout(10000, () => req.destroy(new Error('Environment inspection timed out.')));
      req.on('error', reject);
    });
  }

  inspect() {
    if (!this.pending)
      this.pending = this.inspectOnce().finally(() => {
        this.pending = null;
      });
    return this.pending;
  }

  async inspectOnce(resource = '/api/v1/environment') {
    this.start();
    const deadline = Date.now() + 5000;
    while (this.child && Date.now() < deadline) {
      try {
        return await this.request(resource);
      } catch (error) {
        if (!['ENOENT', 'ECONNREFUSED'].includes(error.code)) throw error;
        await delay(80);
      }
    }
    throw new Error(
      'Backend unavailable. Check the Python interpreter and backend dependencies, then refresh.',
    );
  }

  close() {
    this.child?.stdin.end();
    this.child?.kill();
    fs.rmSync(this.directory, { recursive: true, force: true });
  }
}

module.exports = { LocalBackend };
