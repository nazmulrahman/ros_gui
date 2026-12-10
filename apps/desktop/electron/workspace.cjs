const fs = require('node:fs/promises');
const path = require('node:path');
const {spawn, execFile} = require('node:child_process');
const {promisify} = require('node:util');
const execFileAsync = promisify(execFile);

class WorkspaceManager {
  constructor() {
    this.root = null;
    this.child = null;
    this.log = '';
    this.status = 'idle';
    this.environment = {...process.env};
    this.sourced = false;
  }

  async open(directory) {
    if (this.child) throw new Error('Wait for the current operation to finish.');
    const root = await fs.realpath(directory);
    const src = await fs.lstat(path.join(root, 'src'));
    if (!src.isDirectory()) throw new Error('Choose a workspace containing a src directory.');
    this.root = root;
    this.environment = {...process.env};
    this.sourced = false;
    this.log = '';
    this.status = 'idle';
    return this.state();
  }

  async create(parent, name) {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name)) throw new Error('Use a workspace name containing letters, digits, underscores or hyphens.');
    const base = await fs.realpath(parent);
    const root = path.join(base, name);
    await fs.mkdir(root);
    await fs.mkdir(path.join(root, 'src'));
    return this.open(root);
  }

  async state() {
    if (!this.root) return {root:null, packages:[], log:this.log, status:this.status};
    const entries = await fs.readdir(path.join(this.root, 'src'), {withFileTypes:true});
    const packages = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try {
        if ((await fs.stat(path.join(this.root, 'src', entry.name, 'package.xml'))).isFile()) packages.push(entry.name);
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    return {root:this.root, packages:packages.sort(), log:this.log, status:this.status, sourced:this.sourced};
  }

  async generate(name, email, maintainer, buildType = 'ament_python', nodeName = '') {
    if (!this.root) throw new Error('Open a workspace first.');
    if (this.child) throw new Error('Wait for the current operation to finish.');
    if (!/^[a-z][a-z0-9_]{0,63}$/.test(name)) throw new Error('Package names must start with a lowercase letter and contain lowercase letters, digits or underscores.');
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254)
      throw new Error('Enter a valid maintainer email.');
    if (!maintainer.trim() || maintainer.length > 100 || /[<>\r\n]/.test(maintainer)) throw new Error('Enter a maintainer name.');
    if (!['ament_python', 'ament_cmake'].includes(buildType)) throw new Error('Unsupported package build type.');
    if (typeof nodeName !== 'string' || (nodeName && !/^[a-z][a-z0-9_]{0,63}$/.test(nodeName))) throw new Error('Node names must start with a lowercase letter and contain lowercase letters, digits or underscores.');
    const dest = path.join(this.root, 'src', name);
    try { await fs.lstat(dest); throw new Error('A file or directory with this name already exists.'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    return this.run('generate', 'ros2', ['pkg','create','--build-type',buildType,
      '--maintainer-name',maintainer,'--maintainer-email',email,'--license','Apache-2.0',
      '--destination-directory',path.join(this.root,'src'),...(nodeName ? ['--node-name',nodeName] : []),name]);
  }

  async build() {
    if (!this.root) throw new Error('Open a workspace first.');
    if (this.child) throw new Error('Wait for the current operation to finish.');
    const result = await this.run('build','colcon',['build','--symlink-install','--event-handlers','console_direct+']);
    this.sourced = false;
    this.environment = {...process.env};
    return {...result, sourced:false};
  }

  async createNode(packageName, nodeName) {
    if (!this.root || this.child) throw new Error('Open a workspace and wait for the current operation to finish.');
    if (!(await this.state()).packages.includes(packageName)) throw new Error('Select a package in this workspace.');
    if (typeof nodeName !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(nodeName)) throw new Error('Use a lowercase node name with letters, digits and underscores.');
    const script = path.join(__dirname, '../../../backend/workspace/create_node.py');
    return this.run('generate','python3',[script,path.join(this.root,'src',packageName),packageName,nodeName]);
  }

  async source() {
    if (!this.root) throw new Error('Open a workspace first.');
    if (this.child) throw new Error('Wait for the current operation to finish.');
    const selectedRoot = this.root;
    const setup = path.join(selectedRoot, 'install', 'local_setup.bash');
    try { await fs.access(setup); } catch { throw new Error('Workspace install/local_setup.bash is missing. Build the workspace first.'); }
    const {stdout} = await execFileAsync('/bin/bash', ['-c', 'source "$1" >/dev/null && env -0', 'studio', setup],
      {cwd:this.root, env:process.env, timeout:15000, maxBuffer:4000000, encoding:'buffer'});
    const environment = {};
    for (const field of stdout.toString().split('\0')) {
      const at = field.indexOf('=');
      if (at > 0) environment[field.slice(0,at)] = field.slice(at+1);
    }
    if (this.root !== selectedRoot || this.child) throw new Error('Workspace changed while sourcing. Try again.');
    this.environment = environment;
    this.sourced = true;
    return this.state();
  }

  async inspectPackage(name) {
    if (!this.root || !this.sourced) throw new Error('Build and source the workspace first.');
    if (!(await this.state()).packages.includes(name)) throw new Error('Select a package in this workspace.');
    const options = {cwd:this.root, env:this.environment, timeout:10000, maxBuffer:1000000};
    const prefix = (await execFileAsync('ros2', ['pkg','prefix',name],options)).stdout.trim();
    const installRoot = path.join(this.root, 'install');
    if (prefix !== installRoot && !prefix.startsWith(installRoot + path.sep))
      throw new Error('This package resolves outside the selected workspace. Build and source it first. Resolved prefix: ' + prefix);
    const entries = (await execFileAsync('ros2', ['pkg','executables',name],options)).stdout.split('\n')
      .map(line => line.trim().split(/\s+/)).filter(parts => parts[0] === name && parts.length === 2).map(parts => parts[1]);
    const files = [];
    async function walk(directory, depth) {
      if (depth > 7 || files.length >= 2000) return;
      let children;
      try { children = await fs.readdir(directory, {withFileTypes:true}); } catch (error) { if (error.code === 'ENOENT') return; throw error; }
      for (const child of children) {
        if (child.isSymbolicLink()) continue;
        const location = path.join(directory, child.name);
        if (child.isDirectory()) await walk(location, depth + 1);
        else if (child.isFile() && (/(?:\.launch\.(?:py|xml|yaml|yml))$/.test(child.name) || /\.(?:yaml|yml)$/.test(child.name))) files.push(location);
      }
    }
    await walk(path.join(this.root,'src',name),0);
    return {name, prefix, executables:entries.sort(), launches:files.filter(file => /\.launch\.(py|xml|yaml|yml)$/.test(file)),
      parameters:files.filter(file => /\.(yaml|yml)$/.test(file) && !/\.launch\.(yaml|yml)$/.test(file))};
  }

  async readParameters(name, filename) {
    const info = await this.inspectPackage(name);
    if (!info.parameters.includes(filename)) throw new Error('Select a parameter file from this package.');
    const infoFile = await fs.stat(filename);
    if (infoFile.size > 262144) throw new Error('Parameter file exceeds 256 KB.');
    return fs.readFile(filename, 'utf8');
  }

  async inspectLaunch(name, target) {
    const root = this.root;
    const environment = this.environment;
    const info = await this.inspectPackage(name);
    if (this.child || root !== this.root || environment !== this.environment) throw new Error('Workspace changed or another operation started.');
    if (!info.launches.includes(target)) throw new Error('Launch file is not in the selected package.');
    return this.run('inspect','ros2',['launch','--show-args',target],environment);
  }

  async startPackage(name, kind, target, args, paramsFile) {
    if (this.child) throw new Error('Wait for the current operation to finish.');
    if (!Array.isArray(args) || args.length > 50 || args.some(arg => typeof arg !== 'string' || arg.length > 1000 || arg.includes('\0')))
      throw new Error('Arguments must be a list of strings.');
    const selectedRoot = this.root;
    const selectedEnvironment = this.environment;
    const info = await this.inspectPackage(name);
    if (this.root !== selectedRoot || this.environment !== selectedEnvironment || this.child) throw new Error('Workspace changed or another operation started. Try again.');
    if (kind === 'run') {
      if (!info.executables.includes(target)) throw new Error('Executable is not in the selected package.');
      if (paramsFile && !info.parameters.includes(paramsFile)) throw new Error('Select a parameter file from this package.');
      return this.run('run','ros2',['run',name,target,...args,...(paramsFile ? ['--ros-args','--params-file',paramsFile] : [])],this.environment);
    }
    if (kind === 'launch') {
      if (!info.launches.includes(target)) throw new Error('Launch file is not in the selected package.');
      if (paramsFile) throw new Error('Pass parameter files using launch arguments defined by that launch file.');
      if (args.some(arg => !/^[A-Za-z_][A-Za-z0-9_]*:=.+$/.test(arg))) throw new Error('Launch arguments must use name:=value.');
      return this.run('launch','ros2',['launch','--noninteractive',target,...args],this.environment);
    }
    throw new Error('Unknown operation.');
  }

  async run(operation, command, args, environment = process.env) {
    if (this.child) throw new Error('Wait for the current operation to finish.');
    this.log = '$ ' + [command,...args].map(arg => /\s/.test(arg) ? JSON.stringify(arg) : arg).join(' ') + '\n';
    this.status = operation;
    const child = spawn(command,args,{cwd:this.root,env:environment,detached:true,stdio:['ignore','pipe','pipe']});
    this.child = child;
    this.cancelled = false;
    const append = chunk => { this.log = (this.log + chunk.toString()).slice(-200000); };
    child.stdout.on('data',append);
    child.stderr.on('data',append);
    return await new Promise(resolve => {
      let failure;
      child.on('error', error => { failure = error.message; });
      child.on('close', (code, signal) => {
        clearTimeout(this.cancelTimer);
        this.child = null;
        this.status = this.cancelled ? 'cancelled' : code === 0 ? 'success' : 'failed';
        append('\n' + (failure || (this.cancelled ? 'Cancelled' : code === 0 ? 'Completed successfully' : 'Failed (exit ' + code + (signal ? ', signal ' + signal : '') + ')')) + '\n');
        resolve(this.state());
      });
    });
  }

  cancel() {
    if (this.child && !this.cancelled) {
      this.cancelled = true;
      const child = this.child;
      try { process.kill(-child.pid, 'SIGINT'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
      this.cancelTimer = setTimeout(() => {
        if (this.child === child) {
          try { process.kill(-child.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
        }
      }, 5000);
    }
  }
}
module.exports = {WorkspaceManager};
