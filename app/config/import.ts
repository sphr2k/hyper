import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'fs';
import {join} from 'path';

import type {rawConfig} from '../../typings/config';
import notify from '../notify';

import {_init} from './init';
import {cfgDir, cfgPath, defaultCfg, defaultKeymap, schemaFile, schemaPath} from './paths';

let defaultConfig: rawConfig;

const _importConf = () => {
  try {
    mkdirSync(cfgDir, {recursive: true});
    copyFileSync(schemaPath, join(cfgDir, schemaFile));
    if (!existsSync(cfgPath)) {
      copyFileSync(defaultCfg, cfgPath);
    }
  } catch (err) {
    console.error(err);
  }

  let defaultCfgRaw = '{}';
  try {
    defaultCfgRaw = readFileSync(defaultCfg, 'utf8');
  } catch (err) {
    console.log(err);
  }
  const _defaultCfg = JSON.parse(defaultCfgRaw) as rawConfig;

  // Importing the default keymap
  let content = '{}';
  try {
    content = readFileSync(defaultKeymap, 'utf8');
  } catch (err) {
    console.error(err);
  }
  const mapping = JSON.parse(content) as Record<string, string | string[]>;
  _defaultCfg.keymaps = mapping;

  // Import user config
  let userCfg: rawConfig;
  try {
    userCfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  } catch (_err) {
    notify("Couldn't parse config file. Using default config instead.");
    userCfg = JSON.parse(defaultCfgRaw);
  }

  return {userCfg, defaultCfg: _defaultCfg};
};

export const _import = () => {
  const imported = _importConf();
  defaultConfig = imported.defaultCfg;
  const result = _init(imported.userCfg, imported.defaultCfg);
  return result;
};

export const getDefaultConfig = () => {
  if (!defaultConfig) {
    defaultConfig = _importConf().defaultCfg;
  }
  return defaultConfig;
};
