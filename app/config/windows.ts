import {readFileSync, writeFileSync} from 'fs';
import {join} from 'path';

import {app} from 'electron';
import type {BrowserWindow} from 'electron';

export const defaults = {
  windowPosition: [50, 50] as [number, number],
  windowSize: [540, 380] as [number, number]
};

const file = join(app.getPath('userData'), 'config.json');

export function get() {
  let saved: Partial<typeof defaults> = {};
  try {
    saved = JSON.parse(readFileSync(file, 'utf8'));
  } catch (_err) {
    // nothing saved yet
  }
  const {windowPosition: position, windowSize: size} = {...defaults, ...saved};
  return {position, size};
}

export function recordState(win: BrowserWindow) {
  try {
    writeFileSync(file, JSON.stringify({windowPosition: win.getPosition(), windowSize: win.getSize()}));
  } catch (err) {
    console.error('window state not saved', err);
  }
}
