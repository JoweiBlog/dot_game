import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = join(project, 'build', 'wechatgame');
const limit = 4_000_000;
const [mode, directory] = process.argv.slice(2);

function build() {
  const installedCreator = 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';
  const creator = process.env.COCOS_CREATOR
    || (process.platform === 'win32' && existsSync(installedCreator) ? installedCreator : 'CocosCreator');
  // An inherited ELECTRON_RUN_AS_NODE makes Creator run as plain Node and reject --project.
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = spawnSync(creator, ['--project', '.', '--build', 'configPath=tools/wechatgame-build.json'], {
    cwd: project,
    stdio: 'inherit',
    windowsHide: true,
    env,
  });
  if (result.error) throw result.error;
  if (result.status !== 36) throw new Error('Cocos Creator build failed (exit ' + (result.status ?? result.signal) + ').');
}

function packageSizes(root) {
  const manifest = JSON.parse(readFileSync(join(root, 'game.json'), 'utf8'));
  if (!statSync(join(root, 'game.js')).isFile()) throw new Error('Missing WeChat game.js.');
  if (!Array.isArray(manifest.subpackages) || !manifest.subpackages.length) {
    throw new Error('No WeChat subpackages declared in game.json.');
  }
  const subpackages = manifest.subpackages.map(({ name, root: path }) => ({
    name,
    path: typeof path === 'string' ? path.replace(/\/+$/, '') : '',
    bytes: 0,
  }));
  for (const entry of subpackages) {
    if (!entry.name || !entry.path || !entry.path.split('/').every(part => part && part !== '.' && part !== '..' && !/[\\:]/.test(part))
      || subpackages.some(other => other !== entry && (other.name === entry.name
        || other.path === entry.path || entry.path.startsWith(other.path + '/')))) {
      throw new Error('Invalid or overlapping WeChat subpackage: ' + entry.name);
    }
    if (!statSync(join(root, entry.path, 'game.js')).isFile()) {
      throw new Error('Missing entry point for subpackage: ' + entry.name);
    }
  }

  const main = { name: 'main package', bytes: 0 };
  function count(directory, prefix = '', current = main) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = prefix + entry.name;
      const fullPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        count(fullPath, path + '/', subpackages.find(item => item.path === path) ?? current);
      } else if (entry.isFile()) {
        current.bytes += statSync(fullPath).size;
      } else {
        throw new Error('Unexpected file type in WeChat output: ' + path);
      }
    }
  }
  count(root);
  return [main, ...subpackages];
}

try {
  if (mode === undefined) build();
  else if (mode !== '--check-only') throw new Error('Usage: build_wechatgame.mjs [--check-only [directory]]');

  const sizes = packageSizes(directory ? resolve(directory) : output);
  for (const { name, bytes } of sizes) {
    console.log(name + ': ' + bytes.toLocaleString('en-US') + ' B' + (bytes > limit ? ' [OVER 4 MB]' : ''));
  }
  console.log('Total: ' + sizes.reduce((sum, item) => sum + item.bytes, 0).toLocaleString('en-US') + ' B');
  if (sizes.some(item => item.bytes > limit)) throw new Error('Each WeChat package must be at most 4,000,000 bytes.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
