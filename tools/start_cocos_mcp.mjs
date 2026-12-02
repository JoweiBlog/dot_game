import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const sdkVersion = '0.2.0-beta.2';
const windows = process.platform === 'win32';
const sdk = process.env.COCOS_CLI_ENTRY || (windows && process.env.APPDATA
  ? join(process.env.APPDATA, 'cocos-default', 'cocos-4.0.0-beta.2', 'dist', 'cli.js') : '');
const electron = process.env.COCOS_CLI_ELECTRON || (windows && process.env.LOCALAPPDATA
  ? join(process.env.LOCALAPPDATA, 'CocosCliRuntime', '42.3.0', 'electron.exe') : '');

function start() {
  if (!sdk || !existsSync(sdk)) throw new Error('Set COCOS_CLI_ENTRY to the official COCOS CLI dist/cli.js file.');
  if (!electron || !existsSync(electron)) throw new Error('Set COCOS_CLI_ELECTRON to the Electron 42.3.0 executable.');
  const entry = resolve(sdk);
  const installed = JSON.parse(readFileSync(join(dirname(entry), '..', 'package.json'), 'utf8'));
  if (installed.name !== 'cocos-cli' || installed.version !== sdkVersion) {
    throw new Error('This integration expects official cocos-cli ' + sdkVersion + '.');
  }

  // The 4.x CLI can update project settings during initialization.
  const temporary = join(project, 'temp');
  mkdirSync(temporary, { recursive: true });
  const snapshot = mkdtempSync(join(temporary, 'cocos-cli-project-'));
  try {
    for (const name of ['package.json', 'tsconfig.json', 'assets', 'settings']) {
      cpSync(join(project, name), join(snapshot, name), { recursive: true });
    }
    const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1', COCOS_CLI_SCRIPT: entry, COCOS_CLI_PROJECT: snapshot };
    // Commander treats an Electron binary opened without its app as a packaged executable.
    const bootstrap = [
      'const entry = process.env.COCOS_CLI_SCRIPT;',
      'const args = ["--no-interactive", "start-mcp-server", "--project", process.env.COCOS_CLI_PROJECT, "--port", "9527"];',
      'process.argv = process.defaultApp ? [process.execPath, entry, ...args] : [process.execPath, ...args];',
      'require(entry);',
    ].join(' ');
    const result = spawnSync(resolve(electron), ['-e', bootstrap], { cwd: snapshot, env, stdio: 'inherit', windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0 && result.status !== 130 && result.signal !== 'SIGINT') {
      throw new Error('COCOS CLI exited with ' + (result.status ?? result.signal) + '.');
    }
  } finally {
    if (dirname(snapshot) === temporary && basename(snapshot).startsWith('cocos-cli-project-')) {
      rmSync(snapshot, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}

try {
  start();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
