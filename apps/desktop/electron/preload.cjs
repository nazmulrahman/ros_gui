const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studio', {
  workspace: {
    choose: create => ipcRenderer.invoke('workspace:choose',create),
    create: (parent,name) => ipcRenderer.invoke('workspace:create',parent,name),
    state: () => ipcRenderer.invoke('workspace:state'),
    generate: (name,email,maintainer,buildType,nodeName) => ipcRenderer.invoke('workspace:generate',name,email,maintainer,buildType,nodeName),
    createNode: (packageName,nodeName) => ipcRenderer.invoke('workspace:create-node',packageName,nodeName),
    source: () => ipcRenderer.invoke('workspace:source'),
    inspectPackage: name => ipcRenderer.invoke('workspace:inspect-package',name),
    readParameters: (name,filename) => ipcRenderer.invoke('workspace:read-parameters',name,filename),
    inspectLaunch: (name,target) => ipcRenderer.invoke('workspace:inspect-launch',name,target),
    startPackage: (name,kind,target,args,params) => ipcRenderer.invoke('workspace:start-package',name,kind,target,args,params),
    build: () => ipcRenderer.invoke('workspace:build'),
    cancel: () => ipcRenderer.invoke('workspace:cancel'),
  },
  packages: {
    catalog: (host, distro) => ipcRenderer.invoke('packages:catalog', host, distro),
    log: () => ipcRenderer.invoke('packages:log'),
    onOutput: callback => {
      const listener = (_event, chunk) => callback(chunk);
      ipcRenderer.on('packages:output', listener);
      return () => ipcRenderer.removeListener('packages:output', listener);
    },
    install: (host, distro, name) => ipcRenderer.invoke('packages:install', host, distro, name),
  },
  serviceTemplate: (name,type) => ipcRenderer.invoke('service:template',name,type),
  callService: (name,type,request) => ipcRenderer.invoke('service:call',name,type,request),
  interfaces: () => ipcRenderer.invoke('interfaces:list'),
  interface: name => ipcRenderer.invoke('interface:show', name),
  graph: () => ipcRenderer.invoke('graph:snapshot'),
  inspect: () => ipcRenderer.invoke('environment:inspect'),
});
