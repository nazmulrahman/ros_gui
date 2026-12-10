import { Modal } from './modal';
import { ServiceCall } from './service-call';
import { Connections } from "./connections";
import { useEffect, useRef, useState } from 'react';
import { GitFork } from 'lucide-react';
import { localTime, type GraphSnapshot } from './model';

export function GraphPanel() {
  const [snapshot, update] = useState<GraphSnapshot>();
  const lookupVersion = useRef(0);
  const [selection, setSelection] = useState<{kind:'node'|'topic'; name:string; type:string}>();
  const [definition, setDefinition] = useState<{name:string; definition:string|null; error:string|null}>();
  const [serviceBusy, setServiceBusy] = useState(false);
  const [callTarget, setCallTarget] = useState<{name:string; type:string}>();
  const [definitionService, setDefinitionService] = useState('');
  const [serviceDefinition, setServiceDefinition] = useState<{name:string; definition:string|null; error:string|null}>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const [lastFailed, setLastFailed] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);

  async function capture() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      if (!window.studio) throw new Error('Desktop backend unavailable.');
      const next = await window.studio.graph();
      if (!mounted.current) return;
      update(next);
      setSelection(current => {
        if (!current) return current;
        const exists = current.kind === 'node'
          ? next.nodes.includes(current.name) || next.endpoints.some(e => e.node === current.name)
          : next.endpoints.some(e => e.topic === current.name && e.interface === current.type);
        return exists ? current : undefined;
      });
      setError('');
      setLastFailed(false);
    } catch (e) {
      if (!mounted.current) return;
      setError(e instanceof Error ? e.message.replace(/^Error invoking remote method .*?: Error: /, '') : 'Discovery failed.');
      setLastFailed(true);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; lookupVersion.current++; };
  }, []);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function tick() {
      await capture();
      if (!cancelled) timer = setTimeout(tick, 3000);
    }
    void tick();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [live]);
  return <article className="graph-screen">
    <header className="graph-header"><div><small>DISCOVERY</small><h1>ROS graph</h1></div>
      <div className="graph-controls"><button className="control" onClick={capture} disabled={busy || live}>{busy ? 'Discovering…' : 'Capture snapshot'}</button>
      <button className="control" aria-pressed={live} onClick={() => setLive(!live)}>{live ? 'Pause live updates' : 'Start live updates'}</button></div></header>
    {error && <p role="alert" className="workspace-error">{error}{snapshot && " · Showing the last successful snapshot."}</p>}
    {snapshot && <><div className="graph-meta">{lastFailed && "Last successful snapshot · "}Domain {snapshot.domain_id} · {localTime(snapshot.observed_at)} · {snapshot.nodes.length} nodes · {snapshot.endpoints.length} endpoints</div>
      {snapshot.warnings?.map((warning, i) => <p role="status" className="graph-warning" key={i}>{warning}</p>)}
      <div className="graph-layout"><div className="graph-map"><Connections snapshot={snapshot} onSelect={(kind,name,type) => {setSelection({kind,name,type});setDefinition(undefined);lookupVersion.current++;}}/></div>
      <aside className="graph-inspector">
        {selection && <section aria-label="Selected graph item" className="graph-selection"><div className="pane-title"><strong>{selection.kind === 'node' ? 'Node' : 'Topic'}</strong><button aria-label="Close selection" onClick={() => {setSelection(undefined);setDefinition(undefined);}}>×</button></div>
          <div className="graph-inspector-content"><h2>{selection.name}</h2>{selection.type && <p className="muted">{selection.type}</p>}
          {snapshot.endpoints.filter(e => selection.kind === 'node' ? e.node === selection.name : e.topic === selection.name && e.interface === selection.type).map((e,i)=><div className="graph-endpoint" key={i}>
            <strong>{e.role === 'publisher' ? 'Publishes' : 'Subscribes'}</strong><div>{selection.kind === 'node' ? e.topic : e.node}</div><div className="muted">{e.interface} · {e.reliability} · {e.durability}</div>
            <button className="text-action" onClick={async () => {const version=++lookupVersion.current;setDefinition(undefined);try {const result=await window.studio!.interface(e.interface);if(version===lookupVersion.current)setDefinition(result);}catch {if(version===lookupVersion.current)setDefinition({name:e.interface,definition:null,error:'Interface lookup failed.'});}}}>Show definition of {e.interface}</button></div>)}</div></section>}
        <details open={!selection} className="graph-services"><summary>Services <span>{snapshot.services?.length ?? 0}</span></summary>
          <div className="graph-service-list">{(snapshot.services ?? []).map(service => <div key={service.name} className="service-row"><strong>{service.name}</strong>
            <div className="muted">{service.interfaces.join(', ') || 'Type unavailable'}</div><div className="muted">Servers: {service.servers.length ? service.servers.join(', ') : 'Not identified'}</div>
            <div className="service-actions">{service.interfaces.map(type => <button className="control" key={'call'+type} onClick={() => {setServiceDefinition(undefined);lookupVersion.current++;setCallTarget({name:service.name,type});}}>Call {type}</button>)}
            {service.interfaces.map(type => <button className="text-action" key={type} onClick={async () => {setCallTarget(undefined);setServiceDefinition(undefined);setDefinitionService(service.name);const version=++lookupVersion.current;try {const result=await window.studio!.interface(type);if(version===lookupVersion.current)setServiceDefinition(result);}catch {if(version===lookupVersion.current)setServiceDefinition({name:type,definition:null,error:'Interface lookup failed.'});}}}>Show definition of {type}</button>)}</div>
          </div>)}</div>
        </details>
        <details className="graph-endpoint-list"><summary>Endpoint details</summary><div className="graph-inspector-content"><h2>Nodes</h2>{snapshot.nodes.map((n,i)=><div key={i}><code>{n}</code></div>)}
          <h2>Topic endpoints</h2>{snapshot.endpoints.map((e,i)=><div className="graph-endpoint" key={i}><code>{e.node}</code> {e.role === 'publisher' ? 'publishes to' : 'subscribes to'} <code>{e.topic}</code><div className="muted">{e.interface} · {e.reliability} · {e.durability}</div></div>)}</div></details>
      </aside></div>
      {callTarget && <Modal title={'Call ' + callTarget.name} closeDisabled={serviceBusy} close={() => setCallTarget(undefined)}><ServiceCall key={callTarget.name+callTarget.type} name={callTarget.name} type={callTarget.type} onBusyChange={setServiceBusy} close={() => setCallTarget(undefined)}/></Modal>}
      {serviceDefinition && <Modal title={'Definition · ' + definitionService} close={() => setServiceDefinition(undefined)}><h2>{serviceDefinition.name}</h2>{serviceDefinition.error ? <p role="status">{serviceDefinition.error}</p> : <pre>{serviceDefinition.definition}</pre>}</Modal>}
      {definition && <Modal title="Interface definition" close={() => setDefinition(undefined)}><h2>{definition.name}</h2>{definition.error ? <p role="status">{definition.error}</p> : <pre>{definition.definition}</pre>}</Modal>}
    </>}
    {!snapshot && <div className="workspace-empty"><GitFork size={28}/><h2>Capture the ROS graph</h2><p>Explore nodes, topics and services in the local ROS domain.</p></div>}
  </article>;
}
