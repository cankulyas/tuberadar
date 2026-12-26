const { contextBridge, ipcRenderer } = require('electron') as typeof import('electron');

contextBridge.exposeInMainWorld('api', {
  call: (name: string, ...args: unknown[]) => ipcRenderer.invoke(name, ...args),
});
