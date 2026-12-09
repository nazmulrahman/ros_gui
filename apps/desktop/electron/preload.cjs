const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studio', {
  packages: {
    catalog: (host, distro) => ipcRenderer.invoke('packages:catalog', host, distro),
    preview: (host, distro, name) => ipcRenderer.invoke('packages:preview', host, distro, name),
    install: (id) => ipcRenderer.invoke('packages:install', id),
  },
  graph: () => ipcRenderer.invoke('graph:snapshot'),
  inspect: () => ipcRenderer.invoke('environment:inspect'),
});
