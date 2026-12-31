// Puts the macOS arm64 binaries of the native modules into target/node_modules, on macOS or cross-compiled on Linux.
// All of them use Node-API, so they do not depend on the version of Electron. node-pty ships its own prebuilt binary.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cache = path.join(root, 'cache');
const modules = path.join(root, 'target', 'node_modules');
const run = (command, args) => execFileSync(command, args, {stdio: 'inherit'});

const sdk = {
  name: 'MacOSX15.5.sdk',
  url: 'https://github.com/joseluisq/macosx-sdks/releases/download/15.5/MacOSX15.5.sdk.tar.xz',
  sha256: 'c15cf0f3f17d714d1aa5a642da8e118db53d79429eb015771ba816aa7c6c1cbd'
};

async function downloadSDK() {
  const directory = path.join(cache, sdk.name);
  if (existsSync(directory)) return directory;
  const response = await fetch(sdk.url);
  if (!response.ok) throw new Error(`${sdk.url}: HTTP ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const digest = createHash('sha256').update(archive).digest('hex');
  if (digest !== sdk.sha256) throw new Error(`${sdk.url}: expected SHA-256 ${sdk.sha256}, got ${digest}`);
  const file = path.join(cache, `${sdk.name}.tar.xz`);
  const unpacked = path.join(cache, 'sdk');
  rmSync(unpacked, {recursive: true, force: true});
  mkdirSync(unpacked, {recursive: true});
  writeFileSync(file, archive);
  run('tar', ['-xJf', file, '-C', unpacked]);
  renameSync(path.join(unpacked, sdk.name), directory);
  rmSync(file);
  return directory;
}

const sysroot =
  process.platform === 'darwin'
    ? execFileSync('xcrun', ['--sdk', 'macosx', '--show-sdk-path'], {encoding: 'utf8'}).trim()
    : await downloadSDK();
const linker = process.platform === 'darwin' ? [] : ['-fuse-ld=lld'];
// node_api.h ships with Node.
const nodeHeaders = path.join(path.dirname(process.execPath), '..', 'include', 'node');

function compile(name, source, output, frameworks = []) {
  const directory = path.join(modules, name);
  const napi = path.dirname(createRequire(path.join(directory, 'package.json')).resolve('node-addon-api/package.json'));
  const release = path.join(directory, 'build', 'Release');
  mkdirSync(release, {recursive: true});
  run('clang++', [
    ...['--target=arm64-apple-macos12.0', '-isysroot', sysroot, ...linker],
    ...['-std=c++20', '-stdlib=libc++', '-O2', '-fno-exceptions', '-DNAPI_DISABLE_CPP_EXCEPTIONS'],
    ...['-DNODE_GYP_MODULE_NAME=addon', '-I', nodeHeaders, '-I', napi],
    ...['-bundle', '-undefined', 'dynamic_lookup', ...frameworks.flatMap((framework) => ['-framework', framework])],
    ...['-o', path.join(release, output), path.join(directory, source)]
  ]);
  console.log(`built ${output}`);
}

compile('native-process-working-directory', 'src/darwin.cc', 'native-process-working-directory.node');
compile('quine-electron-drag-click', 'electron_drag_click.mm', 'electron_drag_click.node', ['Cocoa']);

// The npm package lacks the executable bit.
chmodSync(path.join(modules, 'node-pty', 'prebuilds', 'darwin-arm64', 'spawn-helper'), 0o755);
