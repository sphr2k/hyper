// Drives the app from the newest ZIP in dist/ on a Mac without showing a window: `bun run smoke`.
// With --clipboard it also tests copy and paste, which replaces what is in the clipboard.
import {execFileSync} from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {_electron} from 'playwright';

if (process.env.CI || process.platform !== 'darwin') {
  console.log('skipped: the smoke test runs only on a local Mac');
  process.exit(0);
}

const directory = realpathSync(mkdtempSync(path.join(tmpdir(), 'hyper-smoke-')));
const file = (name) => path.join(directory, name);
const config = {shell: '/bin/bash', shellArgs: ['--norc', '--noprofile'], copyOnSelect: true, defaultSSHApp: true};
mkdirSync(file('Hyper'));
writeFileSync(file('Hyper/hyper.json'), JSON.stringify({config}));

const dist = path.resolve(import.meta.dirname, '../dist');
const [archive] = readdirSync(dist)
  .filter((name) => name.endsWith('-mac-arm64.zip'))
  .map((name) => path.join(dist, name))
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
if (!archive) throw new Error('dist/ has no ZIP, run `mise run package` first');
console.log(path.basename(archive));
execFileSync('ditto', ['-x', '-k', archive, directory]);

const app = await _electron.launch({
  executablePath: file('Hyper.app/Contents/MacOS/Hyper'),
  args: [`--user-data-dir=${file('data')}`],
  env: {...process.env, XDG_CONFIG_HOME: directory}
});
const errors = [];
let failed = false;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition) => {
  for (let i = 0; i < 60; i++) {
    if (await condition()) return true;
    await pause(100);
  }
  return false;
};
const check = async (name, condition) => {
  const passed = await until(condition);
  failed ||= !passed;
  console.log(passed ? 'pass' : 'FAIL', name);
};
const content = (name) => (existsSync(file(name)) ? readFileSync(file(name), 'utf8') : '');

try {
  await app.evaluate(({app: main, BrowserWindow}) => {
    main.setActivationPolicy('accessory');
    BrowserWindow.prototype.show = () => {};
    main.on('browser-window-created', (_event, win) => win.webContents.setBackgroundThrottling(false));
  });
  const page = await app.firstWindow();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const run = async (command) => {
    await page.keyboard.type(command);
    await page.keyboard.press('Enter');
  };
  const emit = async (event) => {
    await app.evaluate(({BrowserWindow}, name) => BrowserWindow.getAllWindows()[0].rpc.emit(name, {}), event);
    await pause(1500);
  };

  await page.waitForSelector('.xterm-screen', {state: 'attached'});
  await pause(1500);
  await run(`cd ${directory}; echo $((40+2)) > shell`);
  await check('shell', () => content('shell') === '42\n');

  await run('cat > keys');
  await pause(300);
  await page.keyboard.type('a');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('b');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+d');
  await check('Shift+Enter', () => content('keys') === 'a\x1b\nb\n');

  await run('stty size > before');
  await until(() => content('before'));
  await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].setSize(1000, 700));
  await pause(1500);
  await run('stty size > after');
  await check('resize', () => content('after') && content('after') !== content('before'));

  if (process.argv.includes('--clipboard')) {
    writeFileSync(file("it's a file"), '');
    execFileSync('osascript', ['-e', `set the clipboard to POSIX file "${file("it's a file")}"`]);
    await page.keyboard.type('printf %s ');
    await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].webContents.paste());
    await pause(800);
    await run(' > pasted');
    await check('paste a file from Finder', () => content('pasted') === file("it's a file"));

    await run('clear; echo selected');
    await pause(600);
    const box = await page.locator('.xterm-screen').first().boundingBox();
    await page.mouse.dblclick(box.x + 20, box.y + 8);
    await check('copy on select', async () => (await app.evaluate(({clipboard}) => clipboard.readText())) === 'selected');
  }

  await emit('termgroup add req');
  await run('pwd > directory');
  await check('a new tab keeps the directory', () => content('directory') === `${directory}\n`);
  await emit('split request vertical');
  await check('split', async () => (await page.locator('.splitpane_divider').count()) === 1);
  await check(`no errors ${errors.join('\n')}`, () => errors.length === 0);
} finally {
  await app.close();
  rmSync(directory, {recursive: true, force: true});
}
process.exit(failed ? 1 : 0);
