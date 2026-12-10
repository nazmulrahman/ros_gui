import { useEffect, useState } from 'react';

export function ServiceCall({name, type, close, onBusyChange}: {name:string; type:string; close():void; onBusyChange(busy:boolean):void}) {
  const [request, setRequest] = useState('');
  const [busy, setBusy] = useState(true);
  const [control, setControl] = useState(false);
  const [result, setResult] = useState('');
  useEffect(() => {onBusyChange(busy);}, [busy, onBusyChange]);
  useEffect(() => {
    let active = true;
    window.studio!.serviceTemplate(name,type).then(value => {
      if (!active) return;
      if (value.error) setResult(value.error);
      else setRequest(JSON.stringify(value.request, null, 2));
    }).catch(error => {if (active) setResult(String(error));}).finally(() => {if (active) setBusy(false);});
    return () => { active = false; };
  }, [name,type]);

  async function call() {
    let data: unknown;
    try {
      data = JSON.parse(request);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Request must be a JSON object.');
    } catch (error) { setResult(error instanceof Error ? error.message : 'Invalid JSON.'); return; }
    setBusy(true); setResult('');
    try {
      const reply = await window.studio!.callService(name,type,data as Record<string, unknown>);
      setResult(reply.cancelled ? 'Call cancelled.' : reply.error || JSON.stringify(reply.response, null, 2));
    } catch (error) {
      setResult(error instanceof Error ? error.message.replace(/^Error invoking remote method .*?: Error: /,'') : 'Service call failed.');
    } finally { setBusy(false); }
  }
  return <section aria-label="Call service" className="service-call">
    <h2>Call {name}</h2><p>{type}</p>
    <label>Request (JSON)<textarea aria-label="Service request" value={request} onChange={e => setRequest(e.target.value)} rows={7} disabled={busy}/></label>
    <label><input type="checkbox" checked={control} disabled={busy} onChange={e => setControl(e.target.checked)}/> Enable control for this service</label>
    <div><button className="control" disabled={busy || !control || !request} onClick={call}>Call service</button>
      <button className="control" disabled={busy} onClick={close}>Close</button></div>
    {busy && <p role="status">Working…</p>}
    {result && <><h3>Result</h3><pre role="status">{result}</pre></>}
  </section>;
}
