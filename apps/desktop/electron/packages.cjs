const { spawn } = require('node:child_process');

const hostPattern = /^(?:[a-zA-Z0-9_][\w.-]*@)?[a-zA-Z0-9][a-zA-Z0-9.-]*$/;
const distroPattern = /^[a-z][a-z0-9]*$/;
const packagePattern = /^[a-z0-9][a-z0-9+.-]+$/;
const probe =
  'printf "%s\\n" "${ROS_DISTRO:-}"; for f in /opt/ros/*/setup.bash; do if [ -f "$f" ]; then d=${f%/setup.bash}; printf "%s\\n" "${d##*/}"; fi; done';

function quote(arg) {
  return "'" + arg.replaceAll("'", "'\\''") + "'";
}

function run(host, args, install = false, onOutput = () => {}) {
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
      if (install) onOutput(data);
    });
    child.stderr.setEncoding('utf8').on('data', (data) => {
      stderr = (stderr + data).slice(-8192);
      if (install) onOutput(data);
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
    this.busy = false;
    this.log = '';
  }

  async catalog(host = '', choice = '') {
    if (typeof host !== 'string' || host.length > 253 || (host && !hostPattern.test(host)))
      throw new Error('Enter a valid SSH host or user@host.');
    const [active, ...installedDistros] = (await this.execute(host, ['/bin/sh', '-c', probe])).split('\n');
    const distros = [...new Set([active, ...installedDistros].filter((d) => distroPattern.test(d)))];
    const system = '@system';
    const distro = choice || active || (distros.length === 1 ? distros[0] : distros.length ? '' : system);
    distros.push(system);
    if (!distro) return { host, distros, distro: '', names: [], installed: [] };
    if (!distros.includes(distro)) throw new Error('Choose an installed distribution.');
    const prefix = distro === system ? '' : 'ros-' + distro + '-';
    const names = (await this.execute(host, ['/usr/bin/apt-cache', 'pkgnames', prefix]))
      .split('\n')
      .filter((n) => (prefix ? n.startsWith(prefix) : !n.startsWith('ros-')) && packagePattern.test(n))
      .sort();
    const status = await this.execute(host, ['/usr/bin/dpkg-query', '-W', '-f=${binary:Package}\t${db:Status-Status}\n']);
    const installed = status.split('\n').map(line => line.split('\t'))
      .filter(([, state]) => state === 'installed')
      .map(([name]) => name.replace(/:[a-z0-9-]+$/, ''));
    return { host, distro, distros, names, installed };
  }

  command(host, name) {
    return [...(host ? ['/usr/bin/sudo', '-n', '--'] : ['/usr/bin/pkexec']),
      '/usr/bin/apt-get', '--no-remove', '--assume-yes', 'install', name];
  }

  append(message, notify) {
    this.log = (this.log + message).slice(-200000);
    notify(message);
  }

  async install(host, distro, name, notify = () => {}) {
    if (this.busy) throw new Error('Another installation is in progress.');
    if (typeof name !== 'string' || !packagePattern.test(name)) throw new Error('Invalid package name.');
    this.busy = true;
    this.log = '';
    const write = message => this.append(message, notify);
    try {
      write('Checking package availability on ' + (host || 'this computer') + '…\n');
      const catalog = await this.catalog(host, distro);
      if (!catalog.names.includes(name)) throw new Error('Package is absent from this target catalog.');
      write('Installing ' + name + ' on ' + (host || 'this computer') + '…\n');
      await this.execute(host, this.command(host, name), true, write);
      const status = await this.execute(host, [
        '/usr/bin/dpkg-query', '-W', '-f=${Status} ${Version}', name,
      ]);
      if (!status.startsWith('install ok installed '))
        throw new Error('APT finished but installed status could not be verified.');
      const message = name + ' · ' + status.slice('install ok installed '.length) +
        ' installed on ' + (host || 'this computer');
      write('\n' + message + '\n');
      return message;
    } catch (error) {
      write('\nInstallation failed: ' + error.message + '\n');
      throw error;
    } finally {
      this.busy = false;
    }
  }
}
module.exports = { PackageManager };
