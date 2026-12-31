// electron-builder's afterPack: checks the native binaries and signs the app ad hoc. electron-builder itself signs
// only on macOS, rcodesign works on Linux as well.
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const MACHO_64 = 0xfeedfacf;
const ARM64 = 0x0100000c;

function assertArm64(file) {
  const header = fs.readFileSync(file).subarray(0, 8);
  if (header.readUInt32LE(0) !== MACHO_64 || header.readUInt32LE(4) !== ARM64) {
    throw new Error(`${file} is not a macOS arm64 binary`);
  }
}

exports.default = async (context) => {
  const name = context.packager.appInfo.productFilename;
  const app = path.join(context.appOutDir, `${name}.app`);
  const modules = path.join(app, 'Contents', 'Resources', 'app.asar.unpacked', 'node_modules');
  const helper = path.join(modules, 'node-pty', 'prebuilds', 'darwin-arm64', 'spawn-helper');
  [
    path.join(app, 'Contents', 'MacOS', name),
    helper,
    path.join(modules, 'node-pty', 'prebuilds', 'darwin-arm64', 'pty.node'),
    path.join(modules, 'native-process-working-directory', 'build', 'Release', 'native-process-working-directory.node'),
    path.join(modules, 'quine-electron-drag-click', 'build', 'Release', 'electron_drag_click.node')
  ].forEach(assertArm64);
  fs.accessSync(helper, fs.constants.X_OK);

  execFileSync('rcodesign', ['sign', app], {stdio: 'inherit'});
};
