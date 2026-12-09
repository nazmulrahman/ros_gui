const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');

const hostPattern = /^(?:[a-zA-Z0-9_][\w.-]*@)?[a-zA-Z0-9][a-zA-Z0-9.-]*$/;
const distroPattern = /^[a-z][a-z0-9]*$/;
const packagePattern = /^[a-z0-9][a-z0-9+.-]+$/;
const probe =
  'printf "%s\\n" "${ROS_DISTRO:-}"; for f in /opt/ros/*/setup.bash; do if [ -f "$f" ]; then d=${f%/setup.bash}; printf "%s\\n" "${d##*/}"; fi; done';

function quote(arg) {
  return "'" + arg.replaceAll("'", "'\\''") + "'";
}

function run(host, args, install = false) {
  const ssh = [
    '-T',
    '-o',
    'BatchMode=yes',
    '-o',
    'StrictHostKeyChecking=yes',
    '-o',
    'ConnectTimeout=7',
    '-o',
    'ClearAllForwardings=yes',
    '-o',
    'ForwardAgent=no',
    '-o',
    'ForwardX11=no',
  ];
  const [command, ...argv] = host ? ['/usr/bin/ssh', ...ssh, '--', host, args.map(quote).join(' ')] : args;
  return new Promise((resolve, reject) => {
    const child = spawn(command, argv, { cwd: '/', stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '',
      stderr = '',
      expired = false;
    const timer = install
      ? null
      : setTimeout(() => {
          expired = true;
          child.kill();
        }, 20000);
    child.stdout.setEncoding('utf8').on('data', (data) => {
      stdout = (stdout + data).slice(-16_000_000);
    });
    child.stderr.setEncoding('utf8').on('data', (data) => {
      stderr = (stderr + data).slice(-8192);
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (expired) reject(new Error('Package inspection timed out.'));
      else if (code !== 0)
        reject(new Error((stderr || stdout).trim().slice(-2000) || 'Package command failed.'));
      else resolve(stdout);
    });
  });
}

class PackageManager {
  constructor(execute = run) {
    this.execute = execute;
    this.plans = new Map();
    this.busy = false;
  }

  async catalog(host = '', choice = '') {
    if (typeof host !== 'string' || host.length > 253 || (host && !hostPattern.test(host)))
      throw new Error('Enter a valid SSH host or user@host.');
    const [active, ...installed] = (await this.execute(host, ['/bin/sh', '-c', probe])).split('\n');
    const distros = [...new Set([active, ...installed].filter((d) => distroPattern.test(d)))];
    const system = '@system';
    const distro = choice || active || (distros.length === 1 ? distros[0] : distros.length ? '' : system);
    distros.push(system);
    if (!distro) return { host, distros, distro: '', names: [] };
    if (!distros.includes(distro)) throw new Error('Choose an installed distribution.');
    const prefix = distro === system ? '' : 'ros-' + distro + '-';
    const names = (await this.execute(host, ['/usr/bin/apt-cache', 'pkgnames', prefix]))
      .split('\n')
      .filter((n) => (prefix ? n.startsWith(prefix) : !n.startsWith('ros-')) && packagePattern.test(n))
      .sort();
    return { host, distro, distros, names };
  }

  async preview(host, distro, name) {
    if (typeof name !== 'string' || !packagePattern.test(name)) throw new Error('Invalid package name.');
    const catalog = await this.catalog(host, distro);
    if (!catalog.names.includes(name)) throw new Error('Package is absent from this target catalog.');
    const args = ['/usr/bin/apt-get', '--no-remove', '--assume-yes', 'install', name];
    const output = await this.execute(host, [args[0], '-s', ...args.slice(1)]);
    const id = randomUUID();
    const plan = { id, host, distro, name, output, args, created: Date.now() };
    for (const [key, p] of this.plans) if (Date.now() - p.created > 120000) this.plans.delete(key);
    if (this.plans.size >= 32) this.plans.delete(this.plans.keys().next().value);
    this.plans.set(id, plan);
    return { id, output, command: this.command(plan).join(' ') };
  }

  command(plan) {
    return [...(plan.host ? ['/usr/bin/sudo', '-n', '--'] : ['/usr/bin/pkexec']), ...plan.args];
  }

  async install(id, approve) {
    if (this.busy) throw new Error('Another installation is in progress.');
    const plan = this.plans.get(id);
    this.plans.delete(id);
    if (!plan || Date.now() - plan.created > 120000) throw new Error('Preview the package again.');
    this.busy = true;
    try {
      if (!(await approve(plan))) return 'Installation cancelled.';
      const current = await this.execute(plan.host, [plan.args[0], '-s', ...plan.args.slice(1)]);
      if (current !== plan.output) throw new Error('The APT plan changed. Preview again.');
      await this.execute(plan.host, this.command(plan), true);
      const status = await this.execute(plan.host, [
        '/usr/bin/dpkg-query',
        '-W',
        '-f=${Status} ${Version}',
        plan.name,
      ]);
      if (!status.startsWith('install ok installed '))
        throw new Error('APT finished but installed status could not be verified.');
      return (
        plan.name +
        ' · ' +
        status.slice('install ok installed '.length) +
        ' installed on ' +
        (plan.host || 'this computer')
      );
    } finally {
      this.busy = false;
    }
  }
}
module.exports = { PackageManager };
