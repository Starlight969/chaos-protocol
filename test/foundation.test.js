import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

test('required scene files exist', () => {
  for (const scene of ['BootScene', 'PreloadScene', 'MenuScene']) {
    assert.equal(exists(`src/scenes/${scene}.js`), true, `Missing ${scene}`);
  }
});

test('game config registers the foundation scenes', () => {
  const source = read('src/gameConfig.js');

  for (const scene of ['BootScene', 'PreloadScene', 'MenuScene']) {
    assert.match(source, new RegExp(`\\b${scene}\\b`));
  }
});

test('constants expose the documented arena and palette', () => {
  const source = read('src/config/constants.js');

  assert.ok(source.includes('GAME_WIDTH = 960'));
  assert.ok(source.includes('GAME_HEIGHT = 720'));
  assert.ok(source.includes('0x8b5cf6'));
  assert.ok(source.includes('0x22d3ee'));
});

test('package.json pins the expected toolchain', () => {
  const packageJson = JSON.parse(read('package.json'));

  assert.equal(packageJson.type, 'module');
  assert.equal(packageJson.dependencies.phaser, '3.90.0');
  assert.equal(packageJson.devDependencies.vite, '7.2.2');
});

test('index.html uses a relative module entry', () => {
  const source = read('index.html');

  assert.ok(source.includes('src="./src/main.js"'));
  assert.equal(/src=["']\/src\/main\.js["']/.test(source), false);
});
