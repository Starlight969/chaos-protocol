import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
function read(relativePath) { return fs.readFileSync(path.join(root, relativePath), 'utf8'); }
function exists(relativePath) { return fs.existsSync(path.join(root, relativePath)); }
async function load(relativePath) { return import(path.join(root, relativePath)); }

test('release checklist exists and defines hard go no-go gates', () => {
  assert.equal(exists('docs/RELEASE_CHECKLIST.md'), true);
  const source = read('docs/RELEASE_CHECKLIST.md');
  for (const marker of ['GO / NO-GO', 'npm run check', 'npm test', 'npm run build', 'npm run size-check', 'Desktop smoke pass', 'Hard-refresh', 'No console errors', 'Friend Duel and Sharing Gate', 'Settings Gate', 'Rollback', 'Do not publish the `1.0.0` tag']) {
    assert.ok(source.includes(marker), `Release checklist missing ${marker}`);
  }
});

test('package scripts expose every release validation command', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.version, '0.8.2');
  assert.equal(pkg.scripts.check, 'node scripts/check-project.mjs');
  assert.equal(pkg.scripts.test, 'node --test');
  assert.equal(pkg.scripts.build, 'npm run check && npm test && vite build');
  assert.equal(pkg.scripts.preview, 'vite preview');
  assert.equal(pkg.scripts['size-check'], 'node scripts/check-build-size.mjs');
});

test('main exposes the release candidate runtime version', () => {
  const source = read('src/main.js');
  assert.ok(source.includes("version: '0.8.2'"));
  assert.ok(source.includes('settings: settingsManager.values'));
  assert.ok(source.includes('challengeHistory'));
  assert.ok(source.includes('lastRun: null'));
});

test('vite and the deploy workflow are safe for GitHub Pages subpaths', () => {
  const vite = read('vite.config.js'), workflow = read('.github/workflows/deploy.yml'), index = read('index.html');
  for (const marker of ['VITE_BASE_PATH', 'GITHUB_REPOSITORY', 'base: getBasePath()']) assert.ok(vite.includes(marker), `vite.config.js missing ${marker}`);
  for (const marker of ['actions/configure-pages', 'npm run build', 'npm run size-check', 'upload-pages-artifact', 'actions/deploy-pages']) assert.ok(workflow.includes(marker), `deploy workflow missing ${marker}`);
  assert.ok(index.includes('src="./src/main.js"'));
  assert.equal(index.includes('src="/src/main.js"'), false);
});

test('grade thresholds stay aligned with ScoreManager', async () => {
  const { GRADE_THRESHOLDS, getPerformanceGrade } = await load('src/systems/ScoreManager.js');
  assert.deepEqual(GRADE_THRESHOLDS.map(({ grade, minimumPerformance }) => [grade, minimumPerformance]), [['S', 0.92], ['A', 0.8], ['B', 0.65], ['C', 0.5], ['D', 0.35], ['F', 0]]);
  assert.equal(getPerformanceGrade(0.92), 'S');
  assert.equal(getPerformanceGrade(0.8), 'A');
  assert.equal(getPerformanceGrade(0.65), 'B');
  assert.equal(getPerformanceGrade(0.5), 'C');
  assert.equal(getPerformanceGrade(0.35), 'D');
});

test('How to Play derives grades from ScoreManager', () => {
  const source = read('src/scenes/HowToPlayScene.js');
  assert.ok(source.includes('GRADE_THRESHOLDS'));
  assert.ok(source.includes("from '../systems/ScoreManager.js'"));
  for (const stale of ['S 90%', 'B 68%', 'C 55%', 'D 40%']) assert.equal(source.includes(stale), false);
});

test('static mode configuration keeps unfinished modes unavailable', async () => {
  const { GAME_MODES, getGameModeConfig } = await load('src/modes/GameModeConfig.js');
  for (const mode of [GAME_MODES.friendDuel, GAME_MODES.survival, GAME_MODES.roulette, GAME_MODES.boss]) assert.equal(getGameModeConfig(mode).available, false);
  for (const mode of [GAME_MODES.classic, GAME_MODES.endless, GAME_MODES.custom, GAME_MODES.daily]) assert.equal(getGameModeConfig(mode).available, true);
});

test('release checklist covers all ten classic levels', () => {
  const source = read('docs/RELEASE_CHECKLIST.md');
  for (const marker of ['01 THE BEGINNING', '02 MIRROR WORLD', '03 KEYBOARD CHAOS', '04 GRAVITY SHIFT', '05 SPIN CYCLE', '06 BLIND SPOT', '07 DOUBLE TROUBLE', '08 TIME WARP', '09 CONTROL ROULETTE', '10 TOTAL CHAOS']) assert.ok(source.includes(marker), `Release checklist missing ${marker}`);
});

test('release checklist points to the public URL and repository', () => {
  const source = read('docs/RELEASE_CHECKLIST.md');
  assert.ok(source.includes('https://starlight969.github.io/chaos-protocol/'));
  assert.ok(source.includes('https://github.com/Starlight969/chaos-protocol'));
});
