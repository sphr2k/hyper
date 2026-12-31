// Packages
import {app, dialog, Menu} from 'electron';
import type {BrowserWindow} from 'electron';

// Utilities
import {execCommand} from '../commands';
import {getConfig, getKeymaps} from '../config';
import {icon} from '../config/paths';
import {getRendererTypes} from '../utils/renderer-utils';

import darwinMenu from './menus/darwin';
import editMenu from './menus/edit';
import helpMenu from './menus/help';
import shellMenu from './menus/shell';
import toolsMenu from './menus/tools';
import viewMenu from './menus/view';
import windowMenu from './menus/window';

const appName = app.name;
const appVersion = app.getVersion();

let menu_: Menu;

export const createMenu = () => {
  // We take only first shortcut in array for each command
  const allCommandKeys = getKeymaps();
  const commandKeys = Object.keys(allCommandKeys).reduce((result: Record<string, string>, command) => {
    result[command] = allCommandKeys[command][0];
    return result;
  }, {});

  const showAbout = () => {
    const rendererCounts = Object.values(getRendererTypes()).reduce((acc: Record<string, number>, type) => {
      acc[type] = acc[type] ? acc[type] + 1 : 1;
      return acc;
    }, {});
    const renderers = Object.entries(rendererCounts)
      .map(([type, count]) => type + (count > 1 ? ` (${count})` : ''))
      .join(', ');

    void dialog.showMessageBox({
      title: `About ${appName}`,
      message: `${appName} ${appVersion}`,
      detail: `
        Renderers: ${renderers}

        Based on the fork by QUINE Global
        Copyright © 2025

        Created by Guillermo Rauch
        Copyright © 2022 Vercel, Inc.
      `
        .split('\n')
        .map((z) => z.trim())
        .join('\n'),
      buttons: [],
      icon: icon
    });
  };
  const menu = [
    darwinMenu(commandKeys, execCommand, showAbout),
    shellMenu(
      commandKeys,
      (command, focusedWindow) => execCommand(command, focusedWindow as BrowserWindow | undefined),
      getConfig().profiles.map((p) => p.name)
    ),
    editMenu(commandKeys, execCommand),
    viewMenu(commandKeys, execCommand),
    toolsMenu(execCommand),
    windowMenu(commandKeys, execCommand),
    helpMenu()
  ];

  return menu;
};

export const buildMenu = (template: Electron.MenuItemConstructorOptions[]): Electron.Menu => {
  menu_ = Menu.buildFromTemplate(template);
  return menu_;
};
