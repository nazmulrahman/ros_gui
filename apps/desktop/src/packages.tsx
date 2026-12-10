import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import type { Catalog } from './model';

export function PackagePanel() {
  const [remote, setRemote] = useState(false);
  const [host, setHost] = useState('');
  const [catalog, setCatalog] = useState<Catalog>();
  const [query, setQuery] = useState('');
  const [selected, select] = useState('');
  const [busy, setBusy] = useState('');
  const [log, setLog] = useState('');
  const [installing, setInstalling] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function perform(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message.replace(/^Error invoking remote method .*?: Error: /, '')
          : 'Package operation failed.',
      );
    } finally {
      setBusy('');
    }
  }
  function clear() {
    setCatalog(undefined);
    select('');
    setQuery('');
    setNotice('');
    setError('');
  }
  function load(distro = '') {
    clear();
    return perform('Reading target catalog…', async () => {
      if (!window.studio) throw new Error('Open Studio on the desktop to access APT.');
      setCatalog(await window.studio.packages.catalog(remote ? host.trim() : '', distro));
    });
  }
  useEffect(() => {
    void load();
    if (!window.studio) return;
    let active = true;
    let received = false;
    const unsubscribe = window.studio.packages.onOutput(event => {
      received = true;
      if (event.done) setInstalling(false);
      setLog(previous => (previous + event.chunk).slice(-200000));
    });
    void window.studio.packages.log().then(state => {
      if (active && !received) setLog(state.text);
      if (active && !received) setInstalling(state.busy);
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  const matches =
    catalog?.names.filter((n) => n.includes(query.trim().toLowerCase().replaceAll('_', '-'))) ?? [];
  return <article className="catalog-screen package-screen">
    <header className="workbench-heading"><div><small>SOFTWARE</small><h1>Package manager</h1></div>
      {catalog && <span className="muted">{catalog.host || 'This computer'} · {catalog.distro === '@system' ? 'System packages' : catalog.distro ? 'ROS ' + catalog.distro : 'Choose a catalog'}</span>}</header>
    <div className="package-toolbar">
      <label>Target <select disabled={!!busy} value={remote ? 'ssh':'local'} onChange={e => {clear();setRemote(e.target.value === 'ssh');}}><option value="local">This computer</option><option value="ssh">SSH device</option></select></label>
      {remote && <label>SSH host <input placeholder="user@device or SSH alias" value={host} disabled={!!busy} onChange={e=>{clear();setHost(e.target.value);}}/></label>}
      <button className="control" disabled={!!busy || (remote && !host.trim())} onClick={() => load()}>{remote ? 'Connect to device' : 'Read local catalog'}</button>
      {catalog && <label>Package catalog <select disabled={!!busy} value={catalog.distro} onChange={e => load(e.target.value)}>
        {!catalog.distro && <option value="">Choose a distribution</option>}{catalog.distros.map(d=><option key={d} value={d}>{d === '@system' ? 'System packages' : 'ROS ' + d}</option>)}</select></label>}
    </div>
    <div className="catalog-layout"><div className="catalog-list">
      <label className="catalog-search">Search packages<input type="search" disabled={!catalog?.distro || !!busy} placeholder="e.g. nav2_bringup" value={query} onChange={e=>{setQuery(e.target.value);select('');setNotice('');setError('');}}/></label>
      {catalog?.distro && <p className="pane-hint">{matches.length} matching packages{matches.length > 32 && ' · showing first 32'}</p>}
      <div className="catalog-rows package-results">{matches.slice(0,32).map(n=><button key={n} disabled={!!busy} aria-pressed={selected === n} onClick={()=>{select(n);setNotice('');setError('');}}>
        <span>{n}</span>{catalog!.installed.includes(n) && <span className="package-installed">Installed</span>}</button>)}</div>
    </div><div className="catalog-detail">
      {selected && catalog ? <><h2>{selected}</h2><p className="muted">{catalog.host || 'This computer'} · {catalog.distro === '@system' ? 'System packages' : 'ROS ' + catalog.distro}</p>
        <div className="workspace-actions"><button className="control" disabled={!!busy || installing || catalog.installed.includes(selected)} onClick={()=>{
          setLog('');setInstalling(true);void perform('Installing on target…',async()=>{
            try {
              setNotice(await window.studio!.packages.install(catalog.host,catalog.distro,selected));
              try {setCatalog(await window.studio!.packages.catalog(catalog.host,catalog.distro));}
              catch {setCatalog(previous=>previous && ({...previous,installed:[...new Set([...previous.installed,selected])]}));}
            } finally {setInstalling(false);}
          });
        }}>{catalog.installed.includes(selected) ? 'Installed' : 'Install ' + selected}</button></div></>
        : <div className="catalog-prompt"><Package size={22}/><h2>Select a package</h2><p>Choose a result to install it on the selected target.</p></div>}
      {busy && <p role="status">{busy}</p>}{notice && <p role="status">{notice}</p>}{error && <p role="alert">{error}</p>}
      {(log || installing) && <section><h2>Installation log</h2><pre aria-label="Installation log" role="log">{log || 'Waiting for output…'}</pre></section>}
    </div></div>
  </article>;
}
