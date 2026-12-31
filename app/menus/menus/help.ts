import {app, shell} from 'electron';
import type {MenuItemConstructorOptions} from 'electron';

const repository = 'https://github.com/sphr2k/hyper';

const helpMenu = (): MenuItemConstructorOptions => {
  return {
    role: 'help',
    submenu: [
      {
        label: `${app.name} on GitHub`,
        click() {
          void shell.openExternal(repository);
        }
      },
      {
        label: 'Report Issue',
        click() {
          void shell.openExternal(`${repository}/issues/new`);
        }
      }
    ]
  };
};

export default helpMenu;
