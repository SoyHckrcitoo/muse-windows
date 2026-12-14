'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('museShell', {
  onSwitchTab: (fn) => ipcRenderer.on('switch-tab', (_e, index) => fn(index)),
  onReload: (fn) => ipcRenderer.on('reload-tab', () => fn()),
  onHome: (fn) => ipcRenderer.on('home-tab', () => fn()),
});
