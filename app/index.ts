import {execFile as execFileCallback} from 'child_process';
import {join} from 'path';
import {promisify} from 'util';

import {app, BrowserWindow, ipcMain, Menu, screen} from 'electron';

import * as config from './config';
import {cfgPath} from './config/paths';
import * as AppMenu from './menus/menu';
import {newWindow} from './ui/window';
import {installCLI} from './utils/cli-install';
import {parseSSHUrl} from './utils/ssh-url';
import * as windowUtils from './utils/window-utils';

const isDev = !app.isPackaged;

// Print diagnostic information for a few arguments instead of running Hyper.
if (['--help', '-v', '--version'].includes(process.argv[1])) {
  console.log(`Hyper version ${app.getVersion()}`);
  console.log('Hyper does not accept any command line arguments. Please modify the config file instead.');
  console.log(`Hyper configuration file located at: ${cfgPath}`);
  process.exit();
}

const windowSet = new Set<BrowserWindow>([]);

app.config = config;
app.getWindows = () => new Set([...windowSet]); // return a clone

// function to retrieve the last focused window in windowSet;
app.getLastFocusedWindow = () => {
  if (!windowSet.size) {
    return null;
  }
  return Array.from(windowSet).reduce((lastWindow, win) => {
    return win.focusTime > lastWindow.focusTime ? win : lastWindow;
  });
};

console.log('Disabling Chromium GPU blacklist');
app.commandLine.appendSwitch('ignore-gpu-blacklist');

if (process.env.HYPER_DISABLE_GPU) {
  app.commandLine.appendSwitch('in-process-gpu');
}

if (isDev) {
  console.log('running in dev mode');
} else {
  console.log('running in prod mode');
}

// A window reads its config before it draws anything.
ipcMain.on('getProfileName', (event) => {
  event.returnValue = BrowserWindow.fromWebContents(event.sender)!.profileName;
});
ipcMain.on('getConfig', (event) => {
  event.returnValue = config.getWindowConfig(BrowserWindow.fromWebContents(event.sender)!.profileName);
});
ipcMain.handle('getKeymaps', () => config.getKeymaps());

const url = `file://${join(app.getAppPath(), 'index.html')}`;
console.log('electron will open', url);

const appDomain = isDev ? 'com.github.Electron' : app.getName();
promisify(execFileCallback)('defaults', ['write', appDomain, 'ApplePressAndHoldEnabled', '-bool', 'false']).catch(
  (err: Error) => console.error('defaults write failed:', err)
);

app.on('ready', () => {
  console.log(
    '[main] app ready, electron version:',
    process.versions.electron,
    'node:',
    process.versions.node,
    'chrome:',
    process.versions.chrome
  );
  function createWindow(
    fn?: (win: BrowserWindow) => void,
    options: {size?: [number, number]; position?: [number, number]} = {},
    profileName: string = config.getDefaultProfile()
  ) {
    const cfg = config.getWindowConfig(profileName);

    const winSet = config.getWin();
    let [startX, startY] = winSet.position;

    const [width, height] = options.size ? options.size : cfg.windowSize || winSet.size;

    const winPos = options.position;

    // Open the new window roughly the height of the header away from the
    // previous window. This also ensures in multi monitor setups that the
    // new terminal is on the correct screen.
    const focusedWindow = BrowserWindow.getFocusedWindow() || app.getLastFocusedWindow();
    // In case of options defaults position and size, we should ignore the focusedWindow.
    if (winPos !== undefined) {
      [startX, startY] = winPos;
    } else if (focusedWindow) {
      const points = focusedWindow.getPosition();
      const currentScreen = screen.getDisplayNearestPoint({
        x: points[0],
        y: points[1]
      });

      const biggestX = points[0] + 100 + width - currentScreen.bounds.x;
      const biggestY = points[1] + 100 + height - currentScreen.bounds.y;

      if (biggestX > currentScreen.size.width) {
        startX = 50;
      } else {
        startX = points[0] + 34;
      }
      if (biggestY > currentScreen.size.height) {
        startY = 50;
      } else {
        startY = points[1] + 34;
      }
    }

    if (!windowUtils.positionIsValid([startX, startY])) {
      [startX, startY] = config.windowDefaults.windowPosition;
    }

    console.log('[main] creating BrowserWindow', {width, height, x: startX, y: startY});
    const hwin = newWindow({width, height, x: startX, y: startY}, cfg, fn, profileName);
    windowSet.add(hwin);
    console.log('[main] BrowserWindow created, id:', hwin.id);

    hwin.webContents.on('did-start-loading', () => console.log('[main] renderer: did-start-loading'));
    hwin.webContents.on('dom-ready', () => console.log('[main] renderer: dom-ready'));
    hwin.webContents.on('did-finish-load', () => console.log('[main] renderer: did-finish-load'));
    hwin.webContents.on('did-stop-loading', () => console.log('[main] renderer: did-stop-loading'));
    hwin.webContents.on('did-fail-load', (_e, code, desc, url_) => {
      console.error('[main] renderer: did-fail-load', code, desc, url_);
    });
    hwin.webContents.on('render-process-gone', (_e, details) => {
      console.error('[main] renderer: process gone — reason:', details.reason, 'exitCode:', details.exitCode);
    });
    hwin.webContents.on('unresponsive', () => console.warn('[main] renderer: unresponsive'));

    if (isDev) {
      // hwin.webContents.openDevTools({mode: 'detach'});
      hwin.webContents.on('console-message', ({level, message, lineNumber, sourceId}) => {
        console.log(`[renderer:${level}] ${message} (${sourceId}:${lineNumber})`);
      });
    }

    console.log('[main] loading URL:', url);
    void hwin.loadURL(url);

    hwin.once('ready-to-show', () => {
      console.log('[main] renderer: ready-to-show, showing window');
      hwin.show();
    });

    // the window can be closed by the browser process itself
    hwin.on('close', () => {
      hwin.clean();
      windowSet.delete(hwin);
    });

    return hwin;
  }

  // when opening create a new window
  createWindow();

  app.createWindow = createWindow;

  // mac only. when the dock icon is clicked
  // and we don't have any active windows open,
  // we open one
  app.on('activate', () => {
    if (!windowSet.size) {
      createWindow();
    }
  });

  // the app keeps running without windows
  app.on('window-all-closed', () => {});

  const makeMenu = () => {
    const menu = AppMenu.createMenu();

    const dockMenu = Menu.buildFromTemplate([
      {
        label: 'New Window',
        click() {
          createWindow();
        }
      }
    ]);
    app.dock?.setMenu(dockMenu);

    Menu.setApplicationMenu(AppMenu.buildMenu(menu));
  };

  makeMenu();
  config.subscribe(makeMenu);
  if (!isDev) {
    // check if should be set/removed as default ssh protocol client
    if (config.getConfig().defaultSSHApp && !app.isDefaultProtocolClient('ssh')) {
      console.log('Setting Hyper as default client for ssh:// protocol');
      app.setAsDefaultProtocolClient('ssh');
    } else if (!config.getConfig().defaultSSHApp && app.isDefaultProtocolClient('ssh')) {
      console.log('Removing Hyper from default client for ssh:// protocol');
      app.removeAsDefaultProtocolClient('ssh');
    }
    void installCLI(false);
  }
});

/**
 * Get last focused BrowserWindow or create new if none and callback
 * @param callback Function to call with the BrowserWindow
 */
function GetWindow(callback: (win: BrowserWindow) => void) {
  const lastWindow = app.getLastFocusedWindow();
  if (lastWindow) {
    callback(lastWindow);
  } else if (!lastWindow && {}.hasOwnProperty.call(app, 'createWindow')) {
    app.createWindow(callback);
  } else {
    // If createWindow doesn't exist yet ('ready' event was not fired),
    // sets his callback to an app.windowCallback property.
    app.windowCallback = callback;
  }
}

app.on('open-file', (_event, path) => {
  GetWindow((win: BrowserWindow) => {
    win.rpc.emit('open file', {path});
  });
});

app.on('open-url', (_event, sshUrl) => {
  // The URL comes from whatever asked the OS to open it, so it is only
  // forwarded once it has been validated as a plain ssh destination.
  const destination = parseSSHUrl(sshUrl);
  if (!destination) {
    console.warn('Ignoring ssh:// URL: not a valid ssh destination');
    return;
  }

  GetWindow((win: BrowserWindow) => {
    win.rpc.emit('open ssh', destination);
  });
});
