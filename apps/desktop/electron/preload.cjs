const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studio', {
  graph: () => ipcRenderer.invoke('graph:snapshot'),
  inspect: () => ipcRenderer.invoke('environment:inspect'),
});
