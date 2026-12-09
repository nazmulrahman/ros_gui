import { Connections } from "./connections";
import { useState } from 'react';
import { GitFork } from 'lucide-react';
import { localTime, type GraphSnapshot } from './model';

export function GraphPanel() {
  const [snapshot, update] = useState<GraphSnapshot>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function capture() {
    setBusy(true); setError(''); update(undefined);
    try {
      if (!window.studio) throw new Error('Desktop backend unavailable.');
      update(await window.studio.graph());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Discovery failed.');
    } finally { setBusy(false); }
  }
  return <article className="document">
    <div className="document-heading"><div className="document-icon"><GitFork/></div><h1>ROS graph</h1></div>
    <p className="lede">Capture nodes and topic endpoints visible in the local ROS domain. Discovery briefly joins the graph.</p>
    <button className="control" onClick={capture} disabled={busy}>{busy ? 'Discovering…' : 'Capture snapshot'}</button>
    {error && <p role="alert">{error}</p>}
    {snapshot && <><p className="lede">Domain {snapshot.domain_id} · {localTime(snapshot.observed_at)} · {snapshot.nodes.length} nodes · {snapshot.endpoints.length} endpoints</p>
      <Connections snapshot={snapshot}/><details><summary>Endpoint details</summary><h2>Nodes</h2>{snapshot.nodes.length ? <ul>{snapshot.nodes.map((n,i)=><li key={i}><code>{n}</code></li>)}</ul> : <p>No other nodes observed.</p>}
      <h2>Topic endpoints</h2>{snapshot.endpoints.length ? <ul>{snapshot.endpoints.map((e,i)=><li key={i}>
        <code>{e.node}</code> {e.role === 'publisher' ? 'publishes to' : 'subscribes to'} <code>{e.topic}</code>
        <div className="muted">{e.interface} · {e.reliability} · {e.durability}</div></li>)}</ul> : <p>No topic endpoints observed.</p>}</details></>}
  </article>;
}
