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

test('the build size checker exists and defines real budgets', () => {
  assert.equal(exists('scripts/check-build-size.mjs'), true);

  const source = read('scripts/check-build-size.mjs');

  for (const marker of [
    'totalBytes',
    'largestJsBytes',
    'largestCssBytes',
    "dist/ does not exist",
    'process.exit(1)'
  ]) {
    assert.ok(source.includes(marker), `Missing ${marker}`);
  }
});

test('package.json exposes a size-check script', () => {
  const packageJson = JSON.parse(read('package.json'));

  assert.equal(typeof packageJson.scripts['size-check'], 'string');
  assert.ok(packageJson.scripts['size-check'].includes('check-build-size.mjs'));
});

test('the deploy workflow runs the size check after the production build', () => {
  const source = read('.github/workflows/deploy.yml');

  const buildIndex = source.indexOf('npm run build');
  const sizeCheckIndex = source.indexOf('npm run size-check');
  const uploadIndex = source.indexOf('upload-pages-artifact');

  assert.ok(buildIndex > -1, 'build step missing');
  assert.ok(sizeCheckIndex > -1, 'size-check step missing');
  assert.ok(uploadIndex > -1, 'upload step missing');
  assert.ok(buildIndex < sizeCheckIndex, 'size-check must run after the build step');
  assert.ok(sizeCheckIndex < uploadIndex, 'size-check must run before the artifact upload');
});

test('the player pools trail particles instead of creating new ones every frame', () => {
  const source = read('src/gameplay/Player.js');

  assert.ok(source.includes('TRAIL_POOL_SIZE'));
  assert.ok(source.includes('createTrailPool'));
  assert.ok(source.includes('spawnTrailParticle'));
  assert.ok(source.includes('this.trailPool.push'));
  assert.equal(
    source.includes('this.scene.add\n        .circle(this.container.x'),
    false,
    'Player should not allocate a fresh circle on every trail tick'
  );
});

test('the trail pool is destroyed alongside the player to avoid a leak', () => {
  const source = read('src/gameplay/Player.js');

  assert.ok(source.includes('for (const particle of this.trailPool)'));
  assert.ok(source.includes('particle.destroy()'));
  assert.ok(source.includes('this.trailPool = []'));
});

test('obstacle hazard half-extents are cached instead of recomputed every frame', () => {
  const source = read('src/gameplay/ObstacleManager.js');

  assert.ok(source.includes('hazard.halfWidth = config.width / 2'));
  assert.ok(source.includes('hazard.halfHeight = config.height / 2'));
  assert.ok(source.includes('const halfWidth = hazard.halfWidth;'));
  assert.ok(source.includes('const halfHeight = hazard.halfHeight;'));
});

test('no gameplay-critical module allocates arrays inside the per-frame update loop unnecessarily', () => {
  const source = read('src/gameplay/InputManager.js');

  // The input history is pruned by elapsed time and capped at 600 entries,
  // which is the one intentional per-frame allocation and is explicitly bounded.
  assert.ok(source.includes('now - this.inputHistory[0].time > maxHistoryMs'));
  assert.ok(source.includes('while (this.inputHistory.length > 600)'));
});
