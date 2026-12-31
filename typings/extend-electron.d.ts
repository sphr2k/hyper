import type {Server} from '../app/rpc';

declare global {
  namespace Electron {
    interface App {
      config: typeof import('../app/config');
      getWindows: () => Set<BrowserWindow>;
      getLastFocusedWindow: () => BrowserWindow | null;
      windowCallback?: (win: BrowserWindow) => void;
      createWindow: (
        fn?: (win: BrowserWindow) => void,
        options?: {size?: [number, number]; position?: [number, number]},
        profileName?: string
      ) => BrowserWindow;
    }

    // type Server = import('./rpc').Server;
    interface BrowserWindow {
      uid: string;
      sessions: Map<any, any>;
      focusTime: number;
      clean: () => void;
      rpc: Server;
      profileName: string;
    }
  }
}
