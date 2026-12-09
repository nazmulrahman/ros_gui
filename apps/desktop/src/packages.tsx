import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import type { Catalog, InstallPreview } from './model';

export function PackagePanel() {
  const [remote, setRemote] = useState(false);
  const [host, setHost] = useState('');
  const [catalog, setCatalog] = useState<Catalog>();
  const [query, setQuery] = useState('');
  const [selected, select] = useState('');
  const [plan, setPlan] = useState<InstallPreview>();
  const [busy, setBusy] = useState('');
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
    setPlan(undefined);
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
  }, []);
  const matches =
    catalog?.names.filter((n) => n.includes(query.trim().toLowerCase().replaceAll('_', '-'))) ?? [];
  return (
    <article className="document package-manager">
      <div className="document-heading">
        <div className="document-icon">
          <Package />
        </div>
        <h1>Package manager</h1>
      </div>
      <fieldset disabled={!!busy}>
        <label>
          Installation target{' '}
          <select
            value={remote ? 'ssh' : 'local'}
            onChange={(e) => {
              clear();
              setRemote(e.target.value === 'ssh');
            }}
          >
            <option value="local">This computer</option>
            <option value="ssh">SSH device</option>
          </select>
        </label>
        {remote && (
          <label>
            SSH host{' '}
            <input
              placeholder="user@device or SSH alias"
              value={host}
              onChange={(e) => {
                clear();
                setHost(e.target.value);
              }}
            />
          </label>
        )}
        <button className="control" disabled={remote && !host.trim()} onClick={() => load()}>
          {remote ? 'Connect to device' : 'Read local catalog'}
        </button>
        {catalog && (
          <>
            <label>
              Package catalog{' '}
              <select value={catalog.distro} onChange={(e) => load(e.target.value)}>
                {!catalog.distro && <option value="">Choose a distribution</option>}
                {catalog.distros.map((d) => (
                  <option key={d} value={d}>
                    {d === '@system' ? 'System packages' : 'ROS ' + d}
                  </option>
                ))}
              </select>
            </label>
            {catalog.distro && (
              <>
                <label>
                  Search packages{' '}
                  <input
                    type="search"
                    placeholder="e.g. nav2_bringup"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      select('');
                      setPlan(undefined);
                      setNotice('');
                      setError('');
                    }}
                  />
                </label>
                <p>
                  {matches.length} matching packages on {catalog.host || 'this computer'}
                  {matches.length > 32 && ' · showing first 32'}
                </p>
                <div className="package-results">
                  {matches.slice(0, 32).map((n) => (
                    <button
                      key={n}
                      aria-pressed={selected === n}
                      onClick={() => {
                        select(n);
                        setPlan(undefined);
                        void perform('Simulating install…', async () =>
                          setPlan(await window.studio!.packages.preview(catalog.host, catalog.distro, n)),
                        );
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {plan && (
                  <section>
                    <h2>Install preview</h2>
                    <p>
                      {catalog.host || 'This computer'} ·{' '}
                      {catalog.distro === '@system' ? 'System packages' : 'ROS ' + catalog.distro}
                    </p>
                    <code>{plan.command}</code>
                    <pre>{plan.output}</pre>
                    <button
                      className="control"
                      onClick={() => {
                        setPlan(undefined);
                        void perform('Installing on target…', async () =>
                          setNotice(await window.studio!.packages.install(plan.id)),
                        );
                      }}
                    >
                      Install {selected}
                    </button>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </fieldset>
      {busy && <p role="status">{busy}</p>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
