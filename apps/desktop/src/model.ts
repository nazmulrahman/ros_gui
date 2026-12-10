import { createContext, useContext } from 'react';

export type Group = 'Host' | 'ROS environment' | 'Development tools';
export interface Check {
  id: string;
  group: Group;
  name: string;
  value: string;
  state: 'detected' | 'unset' | 'unavailable';
  source: string;
  detail: string;
}
export interface Inventory {
  schema_version: 1;
  observed_at: string;
  checks: Check[];
}
export interface GraphSnapshot {
  observed_at: string;
  domain_id: number;
  warnings: string[];
  services?: {name: string; interfaces: string[]; servers: string[]}[];
  nodes: string[];
  endpoints: {
    node: string;
    topic: string;
    interface: string;
    role: 'publisher' | 'subscription';
    reliability: string;
    durability: string;
  }[];
}
export interface Catalog {
  host: string;
  distro: string;
  distros: string[];
  names: string[];
  installed: string[];
}
export interface PackageDetails {name:string; prefix:string; executables:string[]; launches:string[]; parameters:string[]}
export interface WorkspaceState {
  root: string | null; packages: string[]; log: string; status: string; sourced?: boolean;
}
declare global {
  interface Window {
    studio?: {
      workspace: {
        choose(create:boolean): Promise<WorkspaceState | {parent:string} | null>;
        create(parent:string,name:string): Promise<WorkspaceState>;
        state(): Promise<WorkspaceState>;
        generate(name:string,email:string,maintainer:string,buildType: string,nodeName:string): Promise<WorkspaceState>;
        createNode(packageName:string,nodeName:string): Promise<WorkspaceState>;
        source(): Promise<WorkspaceState>;
        inspectPackage(name:string): Promise<PackageDetails>;
        readParameters(name:string,filename:string): Promise<string>;
        inspectLaunch(name:string,target:string): Promise<WorkspaceState>;
        startPackage(name:string,kind:string,target:string,args:string[],params:string): Promise<WorkspaceState>;
        build(): Promise<WorkspaceState>;
        cancel(): Promise<void>;
      };
      packages: {
        log(): Promise<{text: string; busy: boolean}>;
      onOutput(callback: (event: {chunk: string; done: boolean}) => void): () => void;
      catalog(host: string, distro?: string): Promise<Catalog>;
        install(host: string, distro: string, name: string): Promise<string>;
      };
      serviceTemplate(name: string, type: string): Promise<{request?: Record<string, unknown>; error?: string}>;
      callService(name: string, type: string, request: Record<string, unknown>): Promise<{response?: unknown; error?: string; cancelled?: boolean}>;
      interfaces(): Promise<{interfaces: string[]}>; interface(name: string): Promise<{name: string; definition: string | null; error: string | null}>; graph(): Promise<GraphSnapshot>;
      inspect(): Promise<Inventory>;
    };
  }
}

export const titles = {
  environment: 'Environment',
  workspace: 'Workspace',
  graph: 'ROS graph',
  interfaces: 'Interface explorer',
  packages: 'Package manager',
  inspector: 'Inspector',
  output: 'Output',
  guide: 'Field guide',
  settings: 'Settings',
};
export type View = keyof typeof titles;
export const groups: Group[] = ['Host', 'ROS environment', 'Development tools'];
export const options = {
  theme: ['system', 'light', 'dark'],
  density: ['compact', 'comfortable'],
  experience: ['beginner', 'standard', 'advanced'],
  scale: ['100', '110', '125'],
} as const;
export type Prefs = { [K in keyof typeof options]: (typeof options)[K][number] };
export const defaults: Prefs = { theme: 'system', density: 'compact', experience: 'standard', scale: '100' };
export const prefKey = 'studio.preferences.v1';
export const layoutKey = 'studio.layout.v1';

export function readPrefs(): Prefs {
  let parsed;
  try {
    parsed = JSON.parse(localStorage.getItem(prefKey) || '{}');
  } catch {
    return defaults;
  }
  return Object.fromEntries(
    Object.entries(defaults).map(([k, fallback]) => {
      const values: readonly string[] = options[k as keyof Prefs];
      return [k, values.includes(parsed?.[k]) ? parsed[k] : fallback];
    }),
  ) as Prefs;
}

export interface StudioState {
  inventory: Inventory | null;
  busy: boolean;
  error: string;
  refresh(): void;
  group: Group | 'All';
  filter(group: Group | 'All'): void;
  selected?: Check;
  select(check: Check): void;
  logs: { time: string; message: string }[];
  prefs: Prefs;
  configure<K extends keyof Prefs>(key: K, value: Prefs[K]): void;
  resetLayout(): void;
  open(view: View): void;
}
export const Studio = createContext<StudioState | null>(null);
export function useStudio() {
  const state = useContext(Studio);
  if (!state) throw new Error('Workbench context is missing.');
  return state;
}
export function localTime(date: string) {
  return new Date(date).toLocaleTimeString([], { hour12: false });
}
