import type {configOptions} from '../../typings/config';

import {ipcRenderer} from './ipc';

window.profileName = ipcRenderer.sendSync('getProfileName') as string;

export function getConfig() {
  return ipcRenderer.sendSync('getConfig') as configOptions;
}

export function subscribe(fn: (event: Electron.IpcRendererEvent, ...args: any[]) => void) {
  ipcRenderer.on('config change', fn);
  return () => {
    ipcRenderer.removeListener('config change', fn);
  };
}
