// This module exports paths, names, and other metadata that is referenced
import {statSync} from 'fs';
import {homedir} from 'os';
import {resolve, join} from 'path';

import {app} from 'electron';

const cfgFile = 'hyper.json';
const defaultCfgFile = 'config-default.json';
const schemaFile = 'schema.json';
const homeDirectory = homedir();
// The build's target directory, or app.asar
const root = app.getAppPath();

// If the user defines XDG_CONFIG_HOME they definitely want their config there
let cfgDir = process.env.XDG_CONFIG_HOME
  ? join(process.env.XDG_CONFIG_HOME, 'Hyper')
  : join(homeDirectory, '.config', 'Hyper');

let cfgPath = join(cfgDir, cfgFile);
const schemaPath = join(root, 'config', schemaFile);

const devDir = resolve(root, '..');
const devCfg = join(devDir, cfgFile);
const defaultCfg = join(root, 'config', defaultCfgFile);

if (!app.isPackaged) {
  // if a local config file exists, use it
  try {
    statSync(devCfg);
    cfgPath = devCfg;
    cfgDir = devDir;
    console.log('using config file:', cfgPath);
  } catch (_err) {
    // ignore
  }
}

const cliScriptPath = join(process.resourcesPath, 'bin/hyper');
const cliLinkPath = '/usr/local/bin/hyper';

const icon = join(root, 'static/icon96x96.png');

const defaultKeymap = join(root, 'keymaps/darwin.json');

export {
  cfgDir,
  cfgPath,
  defaultCfg,
  icon,
  defaultKeymap,
  cliScriptPath,
  cliLinkPath,
  homeDirectory,
  schemaFile,
  schemaPath
};
