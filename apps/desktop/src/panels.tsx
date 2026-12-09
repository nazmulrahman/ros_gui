import { useState } from 'react';
import {
  BookOpen,
  Boxes,
  CheckCircle2,
  CircleDashed,
  CircleMinus,
  Cpu,
  FileCode2,
  Info,
  Layers3,
  Monitor,
  Radio,
  RefreshCw,
  Settings2,
  Terminal,
  Wrench,
} from 'lucide-react';
import { groups, localTime, options, useStudio, type Check, type Prefs } from './model';

export const groupIcons = { Host: Monitor, 'ROS environment': Boxes, 'Development tools': Wrench };
const stateText = { detected: 'Detected', unset: 'Unset', unavailable: 'Unavailable' };
function State({ value }: { value: Check['state'] }) {
  const Icon = { detected: CheckCircle2, unset: CircleMinus, unavailable: CircleDashed }[value];
  return (
    <span className={'state ' + value}>
      <Icon size={13} />
      {stateText[value]}
    </span>
  );
}
function EmptyInventory() {
  const { busy, error, refresh } = useStudio();
  return (
    <div className="notice" role="status">
      <Info size={17} />
      <div>
        <strong>{busy ? 'Inspecting local environment…' : 'Environment unavailable'}</strong>
        {error && <p>{error}</p>}
        {!busy && <button onClick={refresh}>Retry inspection</button>}
      </div>
    </div>
  );
}
export function EnvironmentPanel() {
  const { inventory, group, filter, select, selected, prefs } = useStudio();
  return (
    <article className="document" aria-label="Environment document">
      <div className="document-heading">
        <div className="document-icon">
          <Cpu />
        </div>
        <div>
          <small>LOCAL SESSION</small>
          <h1>Environment inspector</h1>
        </div>
      </div>
      <p className="lede">Host, ROS configuration, and development tools available to this session.</p>
      {prefs.experience === 'beginner' && (
        <p className="hint">Select a check to see where its value came from in the Inspector.</p>
      )}
      <div className="filter-row" aria-label="Filter checks">
        {(['All', ...groups] as const).map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => filter(g)}>
            {g === 'All'
              ? 'All checks'
              : g === 'ROS environment'
                ? 'ROS'
                : g === 'Development tools'
                  ? 'Tools'
                  : g}
          </button>
        ))}
        <span className="count">
          {inventory
            ? inventory.checks.filter((c) => group === 'All' || group === c.group).length + ' checks'
            : ''}
        </span>
      </div>
      {!inventory ? (
        <EmptyInventory />
      ) : (
        groups
          .filter((g) => group === 'All' || group === g)
          .map((g) => {
            const checks = inventory.checks.filter((c) => c.group === g);
            const Icon = groupIcons[g];
            return (
              <section key={g} className="check-group">
                <h2>
                  <Icon size={15} />
                  {g}
                </h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Check</th>
                        <th>Observed value</th>
                        <th>State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checks.map((c) => (
                        <tr key={c.id} data-selected={selected?.id === c.id} onClick={() => select(c)}>
                          <td>
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                select(c);
                              }}
                            >
                              {c.name}
                            </button>
                          </td>
                          <td className="mono clipped" title={c.value}>
                            {c.value}
                          </td>
                          <td>
                            <State value={c.state} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })
      )}
    </article>
  );
}
export function InspectorPanel() {
  const { selected, inventory } = useStudio();
  if (!selected || !inventory)
    return <div className="inset muted">Select an observed environment check to inspect its source.</div>;
  const Icon = groupIcons[selected.group];
  return (
    <aside className="inspector">
      <small>SELECTED CHECK</small>
      <div className="inspect-name">
        <span className="inspect-icon">
          <Icon size={19} />
        </span>
        <h2>{selected.name}</h2>
      </div>
      <State value={selected.state} />
      <h3>Properties</h3>
      <dl>
        <dt>Group</dt>
        <dd>{selected.group}</dd>
        <dt>Observed</dt>
        <dd className="mono">{localTime(inventory.observed_at)}</dd>
      </dl>
      <h3>Observed value</h3>
      <code className="value-block">{selected.value}</code>
      <h3>Evidence source</h3>
      <code className="source">
        <FileCode2 size={14} />
        {selected.source}
      </code>
      <p className="detail">{selected.detail}</p>
    </aside>
  );
}
export function OutputPanel() {
  const { logs } = useStudio();
  return (
    <section className="output" aria-label="Session output">
      {logs.map((l, i) => (
        <div key={i}>
          <time>{localTime(l.time)}</time>
          <span>session</span>
          <code>{l.message}</code>
        </div>
      ))}
    </section>
  );
}
const prefTitles = {
  theme: 'Appearance',
  density: 'Row density',
  experience: 'Experience level',
  scale: 'Interface scale',
};
export function SettingsPanel() {
  const { prefs, configure, resetLayout } = useStudio();
  return (
    <article className="document">
      <div className="document-heading">
        <div className="document-icon">
          <Settings2 />
        </div>
        <div>
          <small>WORKBENCH</small>
          <h1>Settings</h1>
        </div>
      </div>
      <p className="lede">Preferences are saved on this computer.</p>
      {(Object.keys(options) as (keyof Prefs)[]).map((key) => (
        <label className="preference" key={key}>
          {prefTitles[key]}
          <select value={prefs[key]} onChange={(e) => configure(key, e.target.value as Prefs[typeof key])}>
            {options[key].map((v) => (
              <option key={v} value={v}>
                {key === 'scale' ? v + '%' : v[0].toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="preference">
        Panel arrangement
        <button className="control" onClick={resetLayout}>
          <RefreshCw size={13} />
          Restore default layout
        </button>
      </div>
    </article>
  );
}
export function GuidePanel() {
  const { open, filter } = useStudio();
  const [concept, setConcept] = useState(0);
  const concepts = [
    ['Publisher', 'A publisher sends typed messages on a named topic. A node can own several publishers.'],
    [
      'Topic',
      'A topic names a stream of messages with the same interface type. Compatible QoS enables delivery.',
    ],
    ['Subscriber', 'A subscriber receives messages on a topic when the message type and QoS are compatible.'],
  ];
  return (
    <article className="document guide">
      <div className="document-heading">
        <div className="document-icon">
          <BookOpen />
        </div>
        <div>
          <small>OFFLINE FIELD GUIDE</small>
          <h1>Nodes and topics</h1>
        </div>
      </div>
      <p className="lede">A node performs a task. Topics let nodes exchange a stream of typed messages.</p>
      <h2>Follow a message</h2>
      <p>Explore each part of this publisher and subscriber example.</p>
      <div className="flow">
        {concepts.map(([title], i) => {
          const Icon = [Boxes, Radio, Layers3][i];
          return (
            <button key={title} aria-label={title} aria-pressed={concept === i} onClick={() => setConcept(i)}>
              <Icon size={16} />
              {title}
            </button>
          );
        })}
      </div>
      <p className="concept">{concepts[concept][1]}</p>
      <h2>
        <Terminal size={16} />
        Inspect your session
      </h2>
      <p>
        The environment inspector shows which ROS distribution your shell declared when Studio started. An
        unset value usually means the setup file has not been sourced.
      </p>
      <pre>printenv ROS_DISTRO</pre>
      <p>
        With Jazzy sourced, the expected output is <code>jazzy</code>.
      </p>
      <button
        className="control"
        onClick={() => {
          filter('ROS environment');
          open('environment');
        }}
      >
        Inspect ROS environment
      </button>
    </article>
  );
}
