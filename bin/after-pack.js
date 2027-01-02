// electron-builder's afterPack: checks the native binaries, sets the UUID of the app and signs it ad hoc.
// electron-builder itself signs only on macOS, rcodesign works on Linux as well.
const {execFileSync} = require('child_process');
const {createHash} = require('crypto');
const fs = require('fs');
const path = require('path');

const MACHO_64 = 0xfeedfacf;
const ARM64 = 0x0100000c;
const LC_UUID = 0x1b;

function assertArm64(file) {
  const header = fs.readFileSync(file).subarray(0, 8);
  if (header.readUInt32LE(0) !== MACHO_64 || header.readUInt32LE(4) !== ARM64) {
    throw new Error(`${file} is not a macOS arm64 binary`);
  }
}

// macOS tells apps apart by this UUID when it grants access to the local network. Electron's prebuilt binary has the
// same one in every app.
function setUuid(file, appId) {
  const binary = fs.readFileSync(file);
  const commands = binary.readUInt32LE(16);
  for (let i = 0, offset = 32; i < commands; i++, offset += binary.readUInt32LE(offset + 4)) {
    if (binary.readUInt32LE(offset) !== LC_UUID) continue;
    const uuid = binary.subarray(offset + 8, offset + 24);
    const hash = createHash('sha256').update(appId).update(uuid).digest();
    hash[6] = (hash[6] & 0x0f) | 0x80;
    hash[8] = (hash[8] & 0x3f) | 0x80;
    hash.copy(uuid, 0, 0, 16);
    fs.writeFileSync(file, binary);
    return;
  }
  throw new Error(`${file} has no UUID`);
}

exports.default = async (context) => {
  const name = context.packager.appInfo.productFilename;
  const app = path.join(context.appOutDir, `${name}.app`);
  // Not "Hyper": macOS also remembers the path, and a permission of another Hyper at the same path blocks this one.
  const executable = path.join(app, 'Contents', 'MacOS', context.packager.config.mac.extendInfo.CFBundleExecutable);
  const modules = path.join(app, 'Contents', 'Resources', 'app.asar.unpacked', 'node_modules');
  const helper = path.join(modules, 'node-pty', 'prebuilds', 'darwin-arm64', 'spawn-helper');
  [
    executable,
    helper,
    path.join(modules, 'node-pty', 'prebuilds', 'darwin-arm64', 'pty.node'),
    path.join(modules, 'native-process-working-directory', 'build', 'Release', 'native-process-working-directory.node'),
    path.join(modules, 'quine-electron-drag-click', 'build', 'Release', 'electron_drag_click.node')
  ].forEach(assertArm64);
  fs.accessSync(helper, fs.constants.X_OK);

  setUuid(executable, context.packager.appInfo.macBundleIdentifier);
  execFileSync('rcodesign', ['sign', app], {stdio: 'inherit'});
};
