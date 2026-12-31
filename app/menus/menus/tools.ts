import type {BrowserWindow, MenuItemConstructorOptions} from 'electron';

const toolsMenu = (
  execCommand: (command: string, focusedWindow?: BrowserWindow) => void
): MenuItemConstructorOptions => {
  return {
    label: 'Tools',
    submenu: [
      {
        label: 'Install Hyper CLI command in PATH',
        click() {
          execCommand('cli:install');
        }
      }
    ]
  };
};

export default toolsMenu;
