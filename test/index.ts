import fs from 'fs/promises';
import path from 'path';

import test from 'ava';
import {_electron} from 'playwright';
import type {ElectronApplication} from 'playwright';

let app: ElectronApplication;

test.before(async () => {
  app = await _electron.launch({
    executablePath: path.join(__dirname, '../dist/mac-arm64/Hyper.app/Contents/MacOS/Hyper')
  });
  await app.firstWindow();
});

test.after(async () => {
  await app
    .evaluate(({BrowserWindow}) =>
      BrowserWindow.getFocusedWindow()
        ?.capturePage()
        .then((img) => img.toPNG().toString('base64'))
    )
    .then((img) => Buffer.from(img || '', 'base64'))
    .then(async (imageBuffer) => {
      await fs.writeFile(`dist/tmp/${process.platform}_test.png`, imageBuffer);
    });
  await app.close();
});

test('see if dev tools are open', async (t) => {
  const result = app.evaluate(({webContents}) => {
    const focused = webContents.getFocusedWebContents();
    const isDevOpen = focused?.isDevToolsOpened();
    return Boolean(isDevOpen);
  });

  t.false(await result);
});
