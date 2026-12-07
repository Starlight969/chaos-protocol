import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(
    path.join(root, relativePath)
  );
}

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

test('stats and how to play scene files exist', () => {
  assert.equal(
    exists('src/scenes/StatsScene.js'),
    true
  );

  assert.equal(
    exists('src/scenes/HowToPlayScene.js'),
    true
  );

  assert.equal(
    exists('src/content/howToPlayContent.js'),
    true
  );
});

test('game config registers the stats and guide scenes', () => {
  const source = read('src/gameConfig.js');

  assert.match(source, /\bStatsScene\b/);
  assert.match(source, /\bHowToPlayScene\b/);
});

test('scene keys include stats and howToPlay', () => {
  const source = read(
    'src/config/constants.js'
  );

  assert.ok(
    source.includes("stats: 'StatsScene'")
  );

  assert.ok(
    source.includes(
      "howToPlay: 'HowToPlayScene'"
    )
  );
});

test('getLevelRecords returns all ten levels with defaults', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  const records =
    runtime.getLevelRecords();

  assert.equal(
    Object.keys(records).length,
    10
  );

  for (
    let levelId = 1;
    levelId <= 10;
    levelId += 1
  ) {
    assert.equal(
      records[levelId].attempts,
      0
    );

    assert.equal(
      records[levelId].bestGrade,
      null
    );
  }
});

test('getLevelRecords returns copies not live references', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 2,
    completed: true,
    score: 3000,
    grade: 'C',
    survivalMs: 60000,
    collisions: 1
  });

  const records =
    runtime.getLevelRecords();

  records[2].bestScore = 999999;

  assert.equal(
    runtime.getLevelRecord(2).bestScore,
    3000
  );
});

test('getModeBests returns every mode with a default entry', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const {
    GAME_MODES
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'endless',
    levelId: 0,
    completed: false,
    score: 4100,
    survivalMs: 41000
  });

  const bests = runtime.getModeBests();

  assert.equal(
    Object.keys(bests).length,
    Object.values(GAME_MODES).length
  );

  assert.equal(
    bests.endless.score,
    4100
  );

  assert.equal(bests.boss.score, 0);
  assert.equal(
    bests.boss.completed,
    false
  );
});

test('how to play content derives category counts from the registry', async () => {
  const {
    MUTATION_CATEGORY_GUIDE,
    getMutationCountByCategory
  } = await load(
    'src/content/howToPlayContent.js'
  );

  const counts =
    getMutationCountByCategory();

  assert.equal(
    MUTATION_CATEGORY_GUIDE.length,
    5
  );

  assert.equal(counts.control, 12);
  assert.equal(counts.physics, 10);
  assert.equal(counts.visual, 10);
  assert.equal(
    counts.environmental,
    10
  );
  assert.equal(counts.deception, 8);

  const total = Object.values(
    counts
  ).reduce((sum, value) => sum + value, 0);

  assert.equal(total, 50);
});

test('scoring guide weights match the score manager and sum to one', async () => {
  const {
    getScoringGuide
  } = await load(
    'src/content/howToPlayContent.js'
  );

  const {
    SCORE_WEIGHTS
  } = await load(
    'src/systems/ScoreManager.js'
  );

  const guide = getScoringGuide();

  assert.equal(guide.length, 4);

  for (const entry of guide) {
    assert.equal(
      entry.weight,
      SCORE_WEIGHTS[entry.id],
      `Weight mismatch for ${entry.id}`
    );
  }

  const total = guide.reduce(
    (sum, entry) => sum + entry.weight,
    0
  );

  assert.ok(
    Math.abs(total - 1) < 0.0001
  );
});

test('game loop steps reflect the chaos configuration', async () => {
  const {
    GAME_LOOP_STEPS
  } = await load(
    'src/content/howToPlayContent.js'
  );

  const {
    CHAOS_CONFIG
  } = await load(
    'src/config/constants.js'
  );

  assert.equal(GAME_LOOP_STEPS.length, 5);

  const joined = GAME_LOOP_STEPS.join(' ');

  assert.ok(
    joined.includes(
      `${(
        CHAOS_CONFIG.warningDurationMs / 1000
      ).toFixed(1)} seconds`
    )
  );

  assert.ok(
    joined.includes(
      `Up to ${CHAOS_CONFIG.maxActiveMutations} mutations`
    )
  );
});

test('player guide reflects player configuration', async () => {
  const {
    getPlayerGuide
  } = await load(
    'src/content/howToPlayContent.js'
  );

  const {
    PLAYER_CONFIG
  } = await load(
    'src/config/constants.js'
  );

  const guide = getPlayerGuide();

  assert.equal(
    guide.integrity,
    PLAYER_CONFIG.maxIntegrity
  );

  assert.equal(
    guide.maxSpeed,
    PLAYER_CONFIG.maxSpeed
  );

  assert.equal(
    guide.invulnerabilitySeconds,
    PLAYER_CONFIG.invulnerabilityMs / 1000
  );
});

test('how to play content never imports Phaser', () => {
  const source = read(
    'src/content/howToPlayContent.js'
  );

  assert.equal(
    source.includes("from 'phaser'"),
    false
  );

  assert.equal(
    source.includes('Phaser.'),
    false
  );
});

test('stats scene reads only runtime getters', () => {
  const source = read(
    'src/scenes/StatsScene.js'
  );

  for (
    const marker of [
      'getCareerTotals',
      'getAchievementSummary',
      'getModeBest',
      'getLevelRecords',
      'isLevelUnlocked',
      'isLevelCompleted'
    ]
  ) {
    assert.ok(
      source.includes(marker),
      `Missing ${marker}`
    );
  }

  assert.equal(
    source.includes('runtime.levelRecords'),
    false
  );

  assert.equal(
    source.includes('runtime.totals'),
    false
  );
});

test('how to play scene is driven by the content module', () => {
  const source = read(
    'src/scenes/HowToPlayScene.js'
  );

  for (
    const marker of [
      "from '../content/howToPlayContent.js'",
      'CONTROL_GUIDE',
      'GAME_LOOP_STEPS',
      'MUTATION_CATEGORY_GUIDE',
      'getScoringGuide',
      'getMutationCountByCategory',
      'getPlayerGuide'
    ]
  ) {
    assert.ok(
      source.includes(marker),
      `Missing ${marker}`
    );
  }
});

test('menu links to how to play and stats', () => {
  const source = read(
    'src/scenes/MenuScene.js'
  );

  assert.ok(
    source.includes('SCENE_KEYS.howToPlay')
  );

  assert.ok(
    source.includes('SCENE_KEYS.stats')
  );

  assert.ok(
    source.includes(
      'SCENE_KEYS.achievements'
    )
  );
});

test('every scene with a back button handles escape', () => {
  for (
    const scene of [
      'StatsScene',
      'HowToPlayScene',
      'AchievementsScene',
      'LevelSelectScene'
    ]
  ) {
    const source = read(
      `src/scenes/${scene}.js`
    );

    assert.ok(
      source.includes('KeyCodes.ESC'),
      `${scene} lacks escape handling`
    );
  }
});
