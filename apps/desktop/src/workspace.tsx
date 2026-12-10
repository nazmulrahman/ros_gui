import { useEffect, useState } from 'react';
import { FolderTree, Plus, Play, FileCode2, FileText, TerminalSquare } from 'lucide-react';
import { Modal } from './modal';
import type { PackageDetails, WorkspaceState } from './model';

export function WorkspacePanel() {
  const [state, setState] = useState<WorkspaceState>({root:null,packages:[],log:'',status:'idle'});
  const [parent, setParent] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [buildType, setBuildType] = useState('ament_python');
  const [nodeName, setNodeName] = useState('');
  const [newNode, setNewNode] = useState('');
  const [details, setDetails] = useState<PackageDetails>();
  const [target, setTarget] = useState('');
  const [kind, setKind] = useState<'run'|'launch'>('run');
  const [args, setArgs] = useState('');
  const [parameterView, setParameterView] = useState<{path:string; text:string}>();
  const [params, setParams] = useState('');
  const [name, setName] = useState('');
  const [maintainer, setMaintainer] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'workspace'|'package'|'node'|'run'|'parameter'|null>(null);
  const [outputOpen, setOutputOpen] = useState(false);
  const running = ['build','generate','run','launch','inspect'].includes(state.status);
  useEffect(() => {
    let active = true;
    const poll = async () => {
      try { const value = await window.studio!.workspace.state(); if (active) setState(value); }
      catch (e) { if (active) setError(e instanceof Error ? e.message : 'Workspace unavailable.'); }
    };
    void poll();
    const timer = setInterval(poll, 700);
    return () => {active = false; clearInterval(timer);};
  }, []);
  async function perform(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message.replace(/^Error invoking remote method .*?: Error: /,'') : 'Operation failed.'); }
    finally {setBusy(false);}
  }
  async function choose(create: boolean) {
    const result = await window.studio!.workspace.choose(create);
    if (!result) return;
    if ('parent' in result) {setParent(result.parent); setModal('workspace');}
    else {setParent(''); setDetails(undefined); setState(result);}
  }
  const basename = (file:string) => file.split('/').pop() || file;
  return <article className="workspace-screen">
    <header className="workbench-heading">
      <div><small>DEVELOPMENT</small><h1>Workspace</h1></div>
      <div className="workspace-actions"><button className="control" disabled={busy || running} onClick={() => perform(() => choose(false))}>Open workspace</button>
        <button className="control" disabled={busy || running} onClick={() => perform(() => choose(true))}><Plus size={13}/>New workspace</button></div>
    </header>
    {error && !modal && <p role="alert" className="workspace-error">{error}</p>}
    {!state.root ? <div className="workspace-empty"><FolderTree size={28}/><h2>Open a workspace</h2><p>Choose an existing ROS workspace or create one to get started.</p></div> :
      <>
        <div className="workspace-context"><div className="workspace-location"><FolderTree size={15}/><code title={state.root}>{state.root}</code></div>
          <span className="workspace-source">{state.sourced ? 'Sourced for workspace commands' : 'Workspace not sourced'}</span>
          <button className="control" disabled={busy || running} onClick={() => perform(async () => {setState(await window.studio!.workspace.source()); setDetails(undefined);})}>Source workspace</button>
          <button className="control" disabled={busy || running} onClick={() => {setOutputOpen(true); void perform(async () => {setState(await window.studio!.workspace.build()); setDetails(undefined);});}}>Build workspace</button>
          {running && <button className="control" onClick={() => window.studio!.workspace.cancel()}>{['run','launch'].includes(state.status) ? 'Stop process' : 'Cancel'}</button>}
        </div>
        <div className="workspace-content">
          <aside className="workspace-list"><div className="pane-title"><strong>Packages</strong><button aria-label="Create package" title="Create package" disabled={busy || running} onClick={() => setModal('package')}><Plus size={15}/></button></div>
            {!state.sourced && <p className="pane-hint">Build and source to inspect packages.</p>}
            {state.packages.length ? state.packages.map(p => <button key={p} className="workspace-list-item" aria-pressed={details?.name === p}
              disabled={!state.sourced || busy || running} onClick={() => perform(async () => {
                setDetails(await window.studio!.workspace.inspectPackage(p)); setTarget(''); setParams(''); setArgs(''); setParameterView(undefined);
              })}><PackageIcon/>{p}</button>) : <p className="pane-hint">No packages in src.</p>}
          </aside>
          <div className="workspace-details">
            {!details ? <div className="workspace-empty"><FileCode2 size={24}/><h2>Select a package</h2><p>Executables, launch files and parameters appear here.</p></div> :
              <><div className="detail-heading"><div><h2>{details.name}</h2><p className="muted path-line" title={details.prefix}>Installed at {details.prefix}</p></div>
                <button className="control" disabled={busy || running} onClick={() => setModal('node')}><Plus size={13}/>Create node</button></div>
                <div className="resource-grid">
                  <section><div className="resource-heading"><Play size={14}/><h3>Executables</h3><span>{details.executables.length}</span></div>
                    {details.executables.length ? details.executables.map(exe => <button className="resource-row" key={exe} onClick={() => {setKind('run');setTarget(exe);setParams('');setArgs('');setModal('run');}}>{exe}<span>Run</span></button>) : <p className="pane-hint">No installed executables.</p>}</section>
                  <section><div className="resource-heading"><FileCode2 size={14}/><h3>Launch files</h3><span>{details.launches.length}</span></div>
                    {details.launches.length ? details.launches.map(file => <button className="resource-row" key={file} title={file} onClick={() => {setKind('launch');setTarget(file);setParams('');setArgs('');setModal('run');}}>{basename(file)}<span>Launch</span></button>) : <p className="pane-hint">No launch files found.</p>}</section>
                  <section><div className="resource-heading"><FileText size={14}/><h3>Parameter files</h3><span>{details.parameters.length}</span></div>
                    {details.parameters.length ? details.parameters.map(file => <button className="resource-row" key={file} title={file} onClick={() => perform(async () => {
                      setParameterView({path:file,text:await window.studio!.workspace.readParameters(details.name,file)});setModal('parameter');
                    })}>{basename(file)}<span>View</span></button>) : <p className="pane-hint">No YAML parameter files found.</p>}</section>
                </div>
              </>}
          </div>
        </div>
        <div className="workspace-output">
          <button className="output-toggle" aria-expanded={outputOpen} onClick={() => setOutputOpen(!outputOpen)}><TerminalSquare size={14}/>Output <span>{state.status}</span><span className="spacer"/>{outputOpen ? 'Hide' : 'Show'}</button>
          {outputOpen && <pre aria-label="Workspace output" role="log">{state.log || 'No output yet.'}</pre>}
        </div>
      </>}
    {modal === 'workspace' && <Modal error={error} title="New workspace" close={() => setModal(null)}>
      <p>Parent directory <code>{parent}</code></p><label>Workspace name<input autoFocus value={workspaceName} onChange={e => setWorkspaceName(e.target.value)}/></label>
      <footer><button className="control" onClick={() => setModal(null)}>Cancel</button><button className="control primary" disabled={busy || running || !workspaceName} onClick={() => perform(async () => {setState(await window.studio!.workspace.create(parent,workspaceName));setParent('');setModal(null);})}>Create workspace</button></footer>
    </Modal>}
    {modal === 'package' && <Modal error={error} title="Create package" close={() => setModal(null)}>
      <div className="form-grid"><label>Build type<select value={buildType} onChange={e=>setBuildType(e.target.value)}><option value="ament_python">ament_python</option><option value="ament_cmake">ament_cmake</option></select></label>
      <label>Package name<input autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder="my_robot_tools"/></label>
      <label>Optional node name<input value={nodeName} onChange={e=>setNodeName(e.target.value)} placeholder="my_node"/></label>
      <label>Maintainer name<input value={maintainer} onChange={e=>setMaintainer(e.target.value)}/></label>
      <label>Maintainer email<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label></div>
      <p className="muted">Apache-2.0 license · ros2 pkg create</p><footer><button className="control" onClick={() => setModal(null)}>Cancel</button><button className="control primary" disabled={busy || running || !name || !maintainer || !email} onClick={() => {setModal(null);setOutputOpen(true);void perform(async () => setState(await window.studio!.workspace.generate(name,email,maintainer,buildType,nodeName)));}}>Generate package</button></footer>
    </Modal>}
    {modal === 'node' && details && <Modal error={error} title="Create Python node" close={() => setModal(null)}>
      <p>Package <strong>{details.name}</strong></p><label>New node name<input autoFocus value={newNode} onChange={e=>setNewNode(e.target.value)} placeholder="my_node"/></label>
      <p className="muted">For conventional ament_python packages. Build and source again to run the node.</p>
      <footer><button className="control" onClick={() => setModal(null)}>Cancel</button><button className="control primary" disabled={busy || running || !newNode} onClick={() => {setModal(null);setOutputOpen(true);void perform(async () => {setState(await window.studio!.workspace.createNode(details.name,newNode));setNewNode('');});}}>Create node</button></footer>
    </Modal>}
    {modal === 'parameter' && parameterView && <Modal error={error} title="Parameter file" close={() => setModal(null)}><p className="path-line">{parameterView.path}</p><pre>{parameterView.text}</pre></Modal>}
    {modal === 'run' && details && <Modal error={error} title={kind === 'run' ? 'Run node' : 'Launch file'} close={() => setModal(null)}>
      <p className="path-line"><strong>{details.name}</strong> / {target}</p>
      <label>{kind === 'run' ? 'Arguments (one per line)' : 'Launch arguments (name:=value, one per line)'}<textarea value={args} onChange={e=>setArgs(e.target.value)} rows={3}/></label>
      {kind === 'run' && <label>Parameter file<select value={params} onChange={e=>setParams(e.target.value)}><option value="">None</option>{details.parameters.map(file=><option key={file} value={file}>{file}</option>)}</select></label>}
      {kind === 'launch' && <><p className="muted">Pass parameter files using arguments supported by this launch file.</p><button className="control" disabled={busy || running} onClick={() => {setModal(null);setOutputOpen(true);void perform(async () => setState(await window.studio!.workspace.inspectLaunch(details.name,target)));}}>Show launch arguments</button></>}
      <p className="muted">Command preview</p><code className="command-preview">{kind === 'run' ? 'ros2 run ' + details.name + ' ' + target : 'ros2 launch --noninteractive ' + target} {args.split('\n').filter(Boolean).join(' ')}{params && ' --ros-args --params-file ' + params}</code>
      <footer><button className="control" onClick={() => setModal(null)}>Cancel</button><button className="control primary" disabled={busy || running} onClick={() => {setModal(null);setOutputOpen(true);void perform(async () => setState(await window.studio!.workspace.startPackage(details.name,kind,target,args.split('\n').map(a=>a.trim()).filter(Boolean),params)));}}>{kind === 'run' ? 'Run node' : 'Start launch'}</button></footer>
    </Modal>}
  </article>;
}

function PackageIcon() { return <span className="package-glyph">▣</span>; }
