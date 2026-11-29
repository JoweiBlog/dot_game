/** Verify the repository conventions without loading the Cocos engine. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFileSync(join(root, path), 'utf8');
function files(path) {
  return readdirSync(join(root, path), { withFileTypes: true }).flatMap(entry => {
    const child = join(path, entry.name);
    return entry.isDirectory() ? files(child) : [child];
  });
}
for (const path of ['cocos', 'src', 'prototype', 'assets/scripts/shared']) {
  assert.ok(!existsSync(join(root, path)), `Obsolete directory: ${path}`);
}
for (const path of ['assets/scenes', 'assets/scripts/battle', 'assets/scripts/config',
  'assets/scripts/presentation', 'assets/scripts/debug', 'assets/resources', 'settings',
  'art-source', 'tools', 'tests', 'docs/architecture']) {
  assert.ok(existsSync(join(root, path)), `Missing directory: ${path}`);
}
const ids = new Set();
for (const path of files('assets')) {
  if (path.endsWith('.meta')) {
    const { uuid } = JSON.parse(read(path));
    assert.ok(uuid && !ids.has(uuid), `Missing or duplicate asset UUID: ${path}`);
    ids.add(uuid);
    assert.ok(existsSync(join(root, path.slice(0, -5))), `Orphan metadata: ${path}`);
  } else {
    assert.ok(existsSync(join(root, `${path}.meta`)), `Missing metadata: ${path}`);
  }
}
for (const path of files('assets/scripts').filter(path => /\.(js|ts)$/.test(path))) {
  for (const match of read(path).matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const specifier = match[1];
    if (/^assets\/scripts\/(battle|config)\//.test(path)) {
      assert.ok(specifier.startsWith('.'), `Rules must use local engine-independent imports: ${path}`);
    }
    if (!specifier.startsWith('.')) continue;
    const target = resolve(root, dirname(path), specifier);
    assert.ok([target, `${target}.ts`, `${target}.js`].some(existsSync), `Broken import: ${path} -> ${specifier}`);
  }
}
for (const path of ['README.md', ...files('docs'), ...files('art-source')].filter(path => path.endsWith('.md'))) {
  for (const match of read(path).matchAll(/\]\(([^)]+)\)/g)) {
    const target = match[1].split('#')[0];
    if (!target || target.includes('://')) continue;
    assert.ok(existsSync(resolve(root, dirname(path), target)), `Broken link: ${path} -> ${target}`);
  }
}
console.log(`Project structure, module imports, documentation links and ${ids.size} asset UUIDs verified.`);
