import { useEffect, useState } from 'react';
import { Braces } from 'lucide-react';

export function InterfacesPanel() {
  const [names, setNames] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<{definition:string|null; error:string|null}>();
  const [version] = useState(() => ({current: 0}));
  async function refresh() {
    const current = ++version.current;
    setLoading(true); setError(''); setSelected(''); setResult(undefined);
    try {
      if (!window.studio) throw new Error('Desktop backend unavailable.');
      const data = await window.studio.interfaces();
      if (current === version.current) setNames(data.interfaces);
    } catch (e) {
      if (current === version.current) { setNames([]); setError(e instanceof Error ? e.message : 'Catalog unavailable.'); }
    } finally { if (current === version.current) setLoading(false); }
  }
  useEffect(() => { void refresh(); return () => {version.current++;}; }, []);
  async function show(name: string) {
    const current = ++version.current;
    setSelected(name); setResult(undefined); setError('');
    try {
      const value = await window.studio!.interface(name);
      if (current === version.current) setResult(value);
    } catch (e) { if (current === version.current) setError(e instanceof Error ? e.message : 'Lookup failed.'); }
  }
  const matches = names.filter(name => name.toLowerCase().includes(query.toLowerCase()));
  return <article className="catalog-screen">
    <header className="workbench-heading"><div><small>ROS TOOLS</small><h1>Interface explorer</h1></div>
      <button className="control" disabled={loading} onClick={refresh}>Refresh interfaces</button></header>
    <div className="catalog-layout"><div className="catalog-list">
      <label className="catalog-search">Search interfaces<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
      {loading && <p role="status" className="pane-hint">Loading interfaces…</p>}
      {error && <p role="alert" className="workspace-error">{error}</p>}
      {!loading && <p className="pane-hint">{matches.length} interfaces{matches.length > 100 && ' · showing first 100'}</p>}
      <div className="catalog-rows">{matches.slice(0,100).map(name =>
        <button key={name} aria-pressed={selected === name} onClick={() => show(name)}>{name}</button>)}</div>
    </div><div className="catalog-detail">
      {selected ? <><h2>{selected}</h2>{result?.error ? <p role="status">{result.error}</p> : result ? <pre>{result.definition}</pre> : <p>Loading definition…</p>}</>
        : <div className="workspace-empty"><Braces size={24}/><h2>Select an interface</h2><p>Its definition appears here.</p></div>}
    </div></div>
  </article>;
}
