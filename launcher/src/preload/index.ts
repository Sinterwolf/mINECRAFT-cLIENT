import { contextBridge, ipcRenderer } from 'electron';

/**
 * The only surface the renderer ever touches. Nothing here grants raw
 * filesystem/child_process access -- every call is a narrow, named IPC
 * round-trip into the main process, which is the actual security boundary.
 */
const api = {
  auth: {
    login: () => ipcRenderer.invoke('auth:login'),
    silentLogin: () => ipcRenderer.invoke('auth:silentLogin'),
    logout: () => ipcRenderer.invoke('auth:logout'),
  },
  versions: {
    list: () => ipcRenderer.invoke('versions:list'),
  },
  game: {
    launch: (versionId: string) => ipcRenderer.invoke('game:launch', versionId),
    onLog: (callback: (line: string) => void) => {
      const listener = (_event: unknown, line: string) => callback(line);
      ipcRenderer.on('game:log', listener);
      return () => ipcRenderer.removeListener('game:log', listener);
    },
    onExit: (callback: (code: number | null) => void) => {
      const listener = (_event: unknown, code: number | null) => callback(code);
      ipcRenderer.on('game:exit', listener);
      return () => ipcRenderer.removeListener('game:exit', listener);
    },
  },
  background: {
    pick: () => ipcRenderer.invoke('background:pick'),
    get: () => ipcRenderer.invoke('background:get'),
  },
};

contextBridge.exposeInMainWorld('launcherApi', api);

export type LauncherApi = typeof api;
