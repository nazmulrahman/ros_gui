import { WorkspacePanel } from './workspace';
import { InterfacesPanel } from './interfaces';
import { PackagePanel } from './packages';
import { GraphPanel } from './graph';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type IDockviewPanelHeaderProps,
  themeDark,
  themeLight,
} from 'dockview-react';
import {
  Braces,
  Package,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Circle,
  Command,
  Cpu,
  FolderTree,
  ListTree,
  Monitor,
  PanelBottom,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import 'dockview-react/dist/styles/dockview.css';
import './style.css';
import {
  EnvironmentPanel,
  GuidePanel,
  InspectorPanel,
  OutputPanel,
  SettingsPanel,
  groupIcons,
} from './panels';
import {
  groups,
  layoutKey,
  localTime,
  prefKey,
  readPrefs,
  Studio,
  titles,
  type Check as Probe,
  type Group,
  type Inventory,
  type Prefs,
  type View,
} from './model';

const panels = {
  workspace: WorkspacePanel,
  interfaces: InterfacesPanel,
  packages: PackagePanel,
  graph: GraphPanel,
  environment: EnvironmentPanel,
  inspector: InspectorPanel,
  output: OutputPanel,
  guide: GuidePanel,
  settings: SettingsPanel,
};
const icons = {
  workspace: FolderTree,
  interfaces: Braces,
  packages: Package,
  graph: ListTree,
  environment: Cpu,
  guide: BookOpen,
  inspector: ListTree,
  output: Terminal,
  settings: Settings2,
};
function Tab({ api }: IDockviewPanelHeaderProps) {
  const id = api.id as View;
  const Icon = icons[id];
  return (
    <div className="doc-tab" onDoubleClick={() => (api.isMaximized() ? api.exitMaximized() : api.maximize())}>
      <Icon size={14} />
      <span>{titles[id]}</span>
      <button
        aria-label={'Close ' + titles[id]}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          api.close();
        }}
      >
        <X size={12} />
      </button>
    </div>
  );
}
function addView(api: DockviewApi, id: View) {
  const existing = api.getPanel(id);
  if (existing) {
    existing.api.setActive();
    return;
  }
  const anchor =
    ['environment', 'workspace', 'interfaces', 'packages', 'graph', 'guide', 'settings'].map((key) => api.getPanel(key)).find(Boolean) ?? api.activePanel;
  const direction = id === 'output' ? 'below' : id === 'inspector' ? 'right' : 'within';
  api.addPanel({
    id,
    component: id,
    title: titles[id],
    position: anchor ? { referencePanel: anchor, direction } : undefined,
    initialWidth: id === 'inspector' ? 272 : undefined,
    initialHeight: id === 'output' ? 144 : undefined,
  });
}
function defaultLayout(api: DockviewApi) {
  api.clear();
  for (const id of ['environment', 'inspector', 'output'] as const) addView(api, id);
  api.getPanel('environment')?.api.setActive();
}
function IconButton({
  name,
  click,
  children,
  active,
}: {
  name: string;
  click(): void;
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <button className="icon-button" aria-label={name} title={name} aria-pressed={active} onClick={click}>
      {children}
    </button>
  );
}

type Action = { name: string; run(): void };
function Palette({ actions, dismiss }: { actions: Action[]; dismiss(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const matches = actions.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function run(action?: Action) {
    if (action) {
      dismiss();
      action.run();
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Command palette"
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === dialog.current) dismiss();
      }}
    >
      <div className="palette">
        <label>
          <Search size={16} />
          <input
            autoFocus
            placeholder="Search commands and environment checks"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                run(matches[index]);
              }
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const next = Math.max(
                  0,
                  Math.min(matches.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)),
                );
                setIndex(next);
                dialog.current
                  ?.querySelectorAll('.results button')
                  [next]?.scrollIntoView({ block: 'nearest' });
              }
            }}
          />
          <kbd>Esc</kbd>
        </label>
        <div className="results">
          {matches.map((a, i) => (
            <button key={a.name} data-selected={i === index} onClick={() => run(a)}>
              {a.name}
              <ChevronRight size={13} />
            </button>
          ))}
          {!matches.length && <p>No matching commands or checks.</p>}
        </div>
      </div>
    </dialog>
  );
}
function Workbench() {
  const [prefs, setPrefs] = useState(readPrefs);
  const [sidebar, setSidebar] = useState(() => localStorage.getItem('studio.sidebar') !== 'closed');
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark);
  const [group, filter] = useState<Group | 'All'>('All');
  const [selectedId, setSelected] = useState('distro');
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inspecting = useRef(false);
  const [logs, setLogs] = useState<{ time: string; message: string }[]>([]);
  const [palette, showPalette] = useState(false);
  const [document, setDocument] = useState<View | null>('environment');
  const api = useRef<DockviewApi | null>(null);
  const selected = inventory?.checks.find((c) => c.id === selectedId);
  const [sessionExpanded, expand] = useState(true);

  const refresh = useCallback(async () => {
    if (inspecting.current) return;
    inspecting.current = true;
    setBusy(true);
    setError('');
    const log = (message: string) =>
      setLogs((prev) => [...prev.slice(-99), { time: new Date().toISOString(), message }]);
    log('Inspecting the local backend environment.');
    try {
      if (!window.studio) throw new Error('Open the desktop application to inspect this computer.');
      const next = await window.studio.inspect();
      if (next.schema_version !== 1) throw new Error('Unsupported environment schema.');
      setInventory(next);
      log('Received ' + next.checks.length + ' environment checks.');
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message.replace(/^Error invoking remote method [^:]+: Error: /, '')
          : 'Environment inspection failed.';
      setError(message);
      setInventory(null);
      log(message);
    } finally {
      inspecting.current = false;
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        showPalette(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  const open = (id: View) => {
    if (api.current) addView(api.current, id);
  };
  const select = (check: Probe) => {
    setSelected(check.id);
    open('inspector');
  };
  const navigate = (g: Group | 'All') => {
    filter(g);
    open('environment');
  };
  function toggleSidebar() {
    localStorage.setItem('studio.sidebar', sidebar ? 'closed' : 'open');
    setSidebar(!sidebar);
  }
  function toggle(id: View) {
    const panel = api.current?.getPanel(id);
    if (panel) panel.api.close();
    else open(id);
  }
  function configure<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    localStorage.setItem(prefKey, JSON.stringify(next));
  }
  const resetLayout = () => {
    if (api.current) defaultLayout(api.current);
    setSidebar(true);
    localStorage.setItem('studio.sidebar', 'open');
  };
  const ready = useCallback(({ api: dock }: DockviewReadyEvent) => {
    api.current = dock;
    dock.onDidActivePanelChange(({ panel }) => {
      if (panel && ['environment', 'workspace', 'interfaces', 'packages', 'graph', 'guide', 'settings'].includes(panel.id)) setDocument(panel.id as View);
    });
    dock.onDidRemovePanel(({ id }) => {
      setDocument((current) =>
        current !== id
          ? current
          : ((['environment', 'workspace', 'interfaces', 'packages', 'graph', 'guide', 'settings'] as View[]).find(
              (key) => key !== id && dock.getPanel(key),
            ) ?? null),
      );
    });
    try {
      const saved = JSON.parse(localStorage.getItem(layoutKey) || 'null');
      if (
        !saved ||
        !Object.entries(saved.panels).every(
          ([id, p]) =>
            Object.hasOwn(panels, id) && (p as { contentComponent: string }).contentComponent === id,
        )
      )
        defaultLayout(dock);
      else dock.fromJSON(saved);
    } catch {
      defaultLayout(dock);
    }
    dock.onDidLayoutChange(() => localStorage.setItem(layoutKey, JSON.stringify(dock.toJSON())));
  }, []);
  const actions: Action[] = [
    ...Object.entries(titles).map(([key, name]) => ({ name: 'Open ' + name, run: () => open(key as View) })),
    { name: 'Refresh environment', run: refresh },
    { name: 'Toggle sidebar', run: toggleSidebar },
    {
      name: 'Open field guide beside environment',
      run: () => {
        const dock = api.current;
        if (!dock) return;
        addView(dock, 'environment');
        addView(dock, 'guide');
        const guide = dock.getPanel('guide')!;
        guide.api.moveTo({ group: dock.getPanel('environment')!.group, position: 'right' });
        guide.api.setActive();
      },
    },
    { name: 'Restore default layout', run: resetLayout },
    ...(inventory?.checks.map((c) => ({
      name: 'Inspect ' + c.name,
      run: () => {
        navigate(c.group);
        select(c);
      },
    })) ?? []),
  ];
  const row = (label: string, Icon: typeof Cpu, click: () => void, active = false) => (
    <button className="tree-row" aria-pressed={active} onClick={click}>
      <Icon size={15} />
      {label}
    </button>
  );
  return (
    <Studio.Provider
      value={{
        prefs,
        configure,
        inventory,
        refresh,
        error,
        busy,
        group,
        filter,
        select,
        selected,
        logs,
        resetLayout,
        open,
      }}
    >
      <main
        data-theme={dark ? 'dark' : 'light'}
        data-density={prefs.density}
        style={{ zoom: Number(prefs.scale) / 100, height: 10000 / Number(prefs.scale) + 'dvh' }}
      >
        <header className="titlebar">
          <span className="brandmark" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <strong>ROS 2 Studio</strong>
          <span className="divider" />
          <span>Workbench</span>
        </header>
        <div className="toolbar">
          <IconButton name="Toggle sidebar" click={toggleSidebar} active={sidebar}>
            <PanelLeft />
          </IconButton>
          <span className="divider" />
          <Monitor size={14} />
          <span>Local machine</span>
          {document && (
            <>
              <ChevronRight size={12} />
              <span className="muted">{titles[document]}</span>
            </>
          )}
          <span className="spacer" />
          <button
            className="search-button"
            aria-label="Search workbench"
            aria-keyshortcuts="Control+Shift+P"
            onClick={() => showPalette(true)}
          >
            <Search size={14} />
            Search workbench<kbd>Ctrl ⇧ P</kbd>
          </button>
          <span className="divider" />
          <button className="refresh" onClick={refresh} disabled={busy}>
            <RefreshCw size={14} className={busy ? 'spin' : ''} />
            {busy ? 'Inspecting' : 'Refresh'}
          </button>
        </div>
        <div className="workarea">
          <nav className="rail" aria-label="Activity bar">
            <IconButton
              name="Environment explorer"
              active={document === 'environment'}
              click={() => navigate('All')}
            >
              <FolderTree />
            </IconButton>
            <IconButton name="Command palette" click={() => showPalette(true)}>
              <Command />
            </IconButton>
            {prefs.experience !== 'advanced' && (
              <IconButton name="Open field guide" active={document === 'guide'} click={() => open('guide')}>
                <BookOpen />
              </IconButton>
            )}
            <span className="spacer" />
            <IconButton name="Open settings" active={document === 'settings'} click={() => open('settings')}>
              <Settings2 />
            </IconButton>
          </nav>
          {sidebar && (
            <aside className="sidebar">
              <div className="side-title">Session explorer</div>
              <div className="side-section">
                <small>WORKBENCH</small>
                <button
                  className="tree-row"
                  aria-expanded={sessionExpanded}
                  onClick={() => expand(!sessionExpanded)}
                >
                  {sessionExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  <Monitor size={15} />
                  Local machine
                </button>
                {sessionExpanded && (
                  <div className="tree-branch">
                    {row(
                      'Environment',
                      Cpu,
                      () => navigate('All'),
                      group === 'All' && document === 'environment',
                    )}
                    {groups.map((g) => (
                      <div key={g}>
                        {row(g, groupIcons[g], () => navigate(g), group === g && document === 'environment')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="side-section">
                <small>ROS TOOLS</small>
                {row('Workspace', FolderTree, () => open('workspace'), document === 'workspace')}
                {row('Package manager', Package, () => open('packages'), document === 'packages')}
                {row('Interface explorer', Braces, () => open('interfaces'), document === 'interfaces')}
                {row('ROS graph', ListTree, () => open('graph'), document === 'graph')}
                <small>RESOURCES</small>
                {prefs.experience !== 'advanced' &&
                  row('Field guide', BookOpen, () => open('guide'), document === 'guide')}
                {row('Settings', Settings2, () => open('settings'), document === 'settings')}
              </div>
            </aside>
          )}
          <div className="dock">
            <DockviewReact
              components={panels}
              defaultTabComponent={Tab}
              onReady={ready}
              theme={dark ? themeDark : themeLight}
              disableFloatingGroups
            />
          </div>
        </div>
        <footer>
          <span className="status-icon">
            <ShieldCheck size={13} />
            ROS read-only
          </span>
          <span className="divider" />
          <Circle size={8} className={inventory ? 'live-dot' : ''} />
          {busy ? 'Inspecting environment' : inventory ? 'Environment inspected' : 'Backend unavailable'}
          <span className="spacer" />
          {inventory && <span className="stamp">Checked {localTime(inventory.observed_at)}</span>}
          <span className="divider" />
          <IconButton name="Toggle output" click={() => toggle('output')}>
            <PanelBottom />
          </IconButton>
          <IconButton name="Toggle inspector" click={() => toggle('inspector')}>
            <PanelRight />
          </IconButton>
        </footer>
        {palette && <Palette actions={actions} dismiss={() => showPalette(false)} />}
      </main>
    </Studio.Provider>
  );
}
createRoot(window.document.getElementById('root')!).render(<Workbench />);
