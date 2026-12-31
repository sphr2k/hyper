// Builds the app into target/, from where electron-builder packages it. Only the native modules stay packages.
import {$, type BunPlugin} from 'bun';
import {cp, mkdir, rm} from 'node:fs/promises';
import path from 'node:path';

import {transformAsync} from '@babel/core';

import app from '../app/package.json';

const root = path.resolve(import.meta.dir, '..');
const target = path.join(root, 'target');
const source = (file: string) => path.join(root, file);

// Scopes the CSS in <style jsx>.
const styledJSX: BunPlugin = {
  name: 'styled-jsx',
  setup(build) {
    build.onLoad({filter: /\/lib\/.*\.tsx$/}, async ({path: file}) => {
      const result = await transformAsync(await Bun.file(file).text(), {
        filename: file,
        cwd: root,
        presets: ['@babel/preset-react', '@babel/preset-typescript'],
        plugins: [['styled-jsx/babel', {vendorPrefixes: false}]]
      });
      return {loader: 'js', contents: result!.code!};
    });
  }
};

const options = {
  target: 'node',
  format: 'cjs',
  minify: true,
  define: {'process.env.NODE_ENV': '"production"'}
} as const;

await rm(target, {recursive: true, force: true});
await mkdir(path.join(target, 'config'), {recursive: true});
await $`typescript-json-schema typings/config.d.ts rawConfig -o app/config/schema.json --required --skipLibCheck`.cwd(
  root
);
await Promise.all([
  Bun.build({
    ...options,
    entrypoints: [source('app/index.ts')],
    outdir: target,
    external: ['electron', ...Object.keys(app.dependencies)]
  }),
  Bun.build({
    ...options,
    entrypoints: [source('lib/index.tsx')],
    outdir: path.join(target, 'renderer'),
    naming: 'bundle.[ext]',
    external: ['electron'],
    plugins: [styledJSX]
  }),
  cp(source('assets'), path.join(target, 'renderer', 'assets'), {recursive: true}),
  cp(source('app/static'), path.join(target, 'static'), {recursive: true}),
  cp(source('app/keymaps'), path.join(target, 'keymaps'), {recursive: true}),
  // A release sets VERSION, such as v1.2.0. Every other build keeps the version of the source.
  Bun.write(
    path.join(target, 'package.json'),
    JSON.stringify({...app, version: /^v(\d+\.\d+\.\d+)$/.exec(process.env.VERSION ?? '')?.[1] ?? app.version}, null, 2)
  ),
  ...['index.html', 'bun.lock', 'config/config-default.json', 'config/schema.json'].map((file) =>
    cp(source(`app/${file}`), path.join(target, file))
  )
]);
await $`bun install --frozen-lockfile --ignore-scripts`.cwd(target);
await $`node bin/build-native.mjs`.cwd(root);
