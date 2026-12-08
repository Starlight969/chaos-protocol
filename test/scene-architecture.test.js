import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

function read(relativePath) {
  return fs.readFileSync(
    path.join(root, relativePath),
    'utf8'
  );
}

function exists(relativePath) {
  return fs.existsSync(
    path.join(root, relativePath)
  );
}

const SCENES = [
  'BootScene',
  'PreloadScene',
  'HomeScene',
  'CreditsScene',
  'MenuScene',
  'LevelSelectScene',
  'GameScene',
  'PauseScene',
  'ResultsScene'
];

test('every milestone 2 scene file exists', () => {
  for (const scene of SCENES) {
    assert.equal(
      exists(`src/scenes/${scene}.js`),
      true,
      `Missing ${scene}`
    );
  }
});

test('game config registers every scene', () => {
  const source = read('src/gameConfig.js');

  for (const scene of SCENES) {
    assert.match(
      source,
      new RegExp(`\\b${scene}\\b`)
    );
  }
});

test('scene keys cover the full navigation set', () => {
  const source = read(
    'src/config/constants.js'
  );

  for (const [key, value] of [
    ['boot', 'BootScene'],
    ['preload', 'PreloadScene'],
    ['menu', 'HomeScene'],
    ['credits', 'CreditsScene'],
    ['play', 'MenuScene'],
    ['levelSelect', 'LevelSelectScene'],
    ['game', 'GameScene'],
    ['pause', 'PauseScene'],
    ['results', 'ResultsScene']
  ]) {
    assert.ok(
      source.includes(`${key}: '${value}'`),
      `Missing scene key ${key}`
    );
  }
});

test('exactly ten classic levels are defined', () => {
  const source = read(
    'src/levels/levelDefinitions.js'
  );

  const matches =
    source.match(/^\s{4}id:\s\d+,$/gm) ??
    [];

  assert.equal(matches.length, 10);
});

test('runtime state unlocks the next level', async () => {
  const module = await import(
    path.join(
      root,
      'src/systems/RuntimeState.js'
    )
  );

  const runtime =
    new module.RuntimeState();

  assert.equal(runtime.unlockedLevel, 1);
  assert.equal(
    runtime.isLevelUnlocked(2),
    false
  );

  runtime.recordRun({
    levelId: 1,
    completed: true,
    score: 5000,
    survivalMs: 45000
  });

  assert.equal(runtime.unlockedLevel, 2);
  assert.equal(
    runtime.isLevelUnlocked(2),
    true
  );

  assert.equal(
    runtime.isLevelCompleted(1),
    true
  );
});

test('incomplete runs do not unlock levels', async () => {
  const module = await import(
    path.join(
      root,
      'src/systems/RuntimeState.js'
    )
  );

  const runtime =
    new module.RuntimeState();

  runtime.recordRun({
    levelId: 1,
    completed: false,
    score: 1200,
    survivalMs: 14000
  });

  assert.equal(runtime.unlockedLevel, 1);
  assert.equal(runtime.completedLevels.length, 0);
  assert.equal(runtime.sessionRuns, 1);
});

test('level unlocking is capped at ten', async () => {
  const module = await import(
    path.join(
      root,
      'src/systems/RuntimeState.js'
    )
  );

  const runtime =
    new module.RuntimeState();

  runtime.recordRun({
    levelId: 10,
    completed: true,
    score: 9000,
    survivalMs: 90000
  });

  assert.equal(runtime.unlockedLevel, 10);
});
