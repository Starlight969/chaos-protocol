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

function createStorage() {
  const values = new Map();

  return {
    values,

    getItem(key) {
      return values.get(key) ?? null;
    },

    setItem(key, value) {
      values.set(key, value);
    }
  };
}

test('classic progression persists across reloads', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const storage = createStorage();

  const runtime =
    new RuntimeState(storage);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 5200,
    grade: 'B',
    survivalMs: 60000,
    collisions: 1,
    mutationsSurvived: 3
  });

  const reloaded =
    new RuntimeState(storage);

  assert.equal(
    reloaded.unlockedLevel,
    2
  );

  assert.equal(
    reloaded.isLevelCompleted(1),
    true
  );

  assert.equal(
    reloaded.isLevelUnlocked(2),
    true
  );
});

test('a reload keeps the stored level record', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const storage = createStorage();

  const runtime =
    new RuntimeState(storage);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 3,
    completed: true,
    score: 7400,
    grade: 'A',
    survivalMs: 60000,
    collisions: 0
  });

  const reloaded =
    new RuntimeState(storage);

  const record =
    reloaded.getLevelRecord(3);

  assert.equal(
    record.bestScore,
    7400
  );

  assert.equal(
    record.bestGrade,
    'A'
  );

  assert.equal(
    record.fewestCollisions,
    0
  );
});

test('a worse run never lowers a level record', async () => {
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
    score: 9000,
    grade: 'S',
    survivalMs: 60000,
    collisions: 0
  });

  runtime.recordRun({
    modeId: 'classic',
    levelId: 2,
    completed: false,
    score: 1200,
    grade: 'F',
    survivalMs: 12000,
    collisions: 3
  });

  const record =
    runtime.getLevelRecord(2);

  assert.equal(
    record.bestScore,
    9000
  );

  assert.equal(
    record.bestGrade,
    'S'
  );

  assert.equal(
    record.bestSurvivalMs,
    60000
  );
});

test('best grade only moves upward', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: false,
    score: 100,
    grade: 'D',
    survivalMs: 9000,
    collisions: 3
  });

  assert.equal(
    runtime.getLevelRecord(1)
      .bestGrade,
    'D'
  );

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 1
  });

  assert.equal(
    runtime.getLevelRecord(1)
      .bestGrade,
    'B'
  );

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: false,
    score: 300,
    grade: 'F',
    survivalMs: 4000,
    collisions: 3
  });

  assert.equal(
    runtime.getLevelRecord(1)
      .bestGrade,
    'B'
  );
});

test('fewest collisions starts unset then tracks the minimum', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  assert.equal(
    runtime.getLevelRecord(4)
      .fewestCollisions,
    null
  );

  runtime.recordRun({
    modeId: 'classic',
    levelId: 4,
    completed: true,
    score: 3000,
    grade: 'C',
    survivalMs: 60000,
    collisions: 2
  });

  runtime.recordRun({
    modeId: 'classic',
    levelId: 4,
    completed: true,
    score: 3100,
    grade: 'C',
    survivalMs: 60000,
    collisions: 5
  });

  assert.equal(
    runtime.getLevelRecord(4)
      .fewestCollisions,
    2
  );
});

test('attempts and completions are counted separately', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  for (
    let index = 0;
    index < 3;
    index += 1
  ) {
    runtime.recordRun({
      modeId: 'classic',
      levelId: 5,
      completed: index === 2,
      score: 1000 * index,
      grade: 'C',
      survivalMs: 20000,
      collisions: 1
    });
  }

  const record =
    runtime.getLevelRecord(5);

  assert.equal(record.attempts, 3);
  assert.equal(record.completions, 1);
});

test('non-classic runs never create level records', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'daily',
    levelId: 10,
    completed: true,
    score: 9000,
    grade: 'S',
    survivalMs: 90000,
    collisions: 0
  });

  assert.equal(
    runtime.hasLevelRecord(10),
    false
  );

  assert.equal(
    runtime.unlockedLevel,
    1
  );
});

test('career totals accumulate across every mode', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 1,
    mutationsSurvived: 4
  });

  runtime.recordRun({
    modeId: 'endless',
    levelId: 0,
    completed: false,
    score: 6200,
    grade: 'A',
    survivalMs: 72000,
    collisions: 3,
    mutationsSurvived: 6
  });

  const totals =
    runtime.getCareerTotals();

  assert.equal(totals.runs, 2);
  assert.equal(totals.completions, 1);

  assert.equal(
    totals.totalSurvivalMs,
    132000
  );

  assert.equal(
    totals.totalCollisions,
    4
  );

  assert.equal(
    totals.totalMutationsSurvived,
    10
  );

  assert.equal(
    totals.bestScore,
    6200
  );

  assert.equal(
    totals.bestGrade,
    'A'
  );
});

test('career totals count obstacles avoided from the score breakdown', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 0,
    scoreBreakdown: {
      statistics: {
        obstaclesAvoided: 14
      },
      performance: {
        accuracy: 0.82
      }
    }
  });

  assert.equal(
    runtime.getCareerTotals()
      .totalObstaclesAvoided,
    14
  );

  assert.equal(
    runtime.getLevelRecord(1)
      .bestAccuracy,
    0.82
  );
});

test('getLevelRecord returns a neutral default for an unplayed level', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  const record =
    runtime.getLevelRecord(9);

  assert.equal(record.attempts, 0);
  assert.equal(record.bestScore, 0);
  assert.equal(record.bestGrade, null);

  assert.equal(
    record.fewestCollisions,
    null
  );
});

test('progression summary reports campaign completion', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 0
  });

  const summary =
    runtime.getProgressionSummary();

  assert.equal(
    summary.completedCount,
    1
  );

  assert.equal(
    summary.totalLevels,
    10
  );

  assert.equal(
    summary.unlockedLevel,
    2
  );

  assert.equal(summary.runs, 1);
});

test('reset clears progression records and persisted state', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const storage = createStorage();

  const runtime =
    new RuntimeState(storage);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 0
  });

  runtime.resetProgress();

  assert.equal(
    runtime.unlockedLevel,
    1
  );

  assert.equal(
    runtime.getClassicCompletionCount(),
    0
  );

  assert.equal(
    runtime.hasLevelRecord(1),
    false
  );

  assert.equal(
    runtime.getCareerTotals().runs,
    0
  );

  const reloaded =
    new RuntimeState(storage);

  assert.equal(
    reloaded.unlockedLevel,
    1
  );

  assert.equal(
    reloaded.hasLevelRecord(1),
    false
  );
});

test('corrupted progression state falls back to a clean profile', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const storage = createStorage();

  storage.setItem(
    'chaos-protocol-progression-v1',
    '{not-valid-json'
  );

  const runtime =
    new RuntimeState(storage);

  assert.equal(
    runtime.unlockedLevel,
    1
  );

  assert.equal(
    runtime.completedLevels.length,
    0
  );

  assert.equal(
    runtime.getCareerTotals().runs,
    0
  );
});

test('out of range stored levels are discarded', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const storage = createStorage();

  storage.setItem(
    'chaos-protocol-progression-v1',
    JSON.stringify({
      version: 1,
      unlockedLevel: 99,
      completedLevels: [1, 44, -2],
      levelRecords: {
        1: {
          attempts: 2,
          bestScore: 500
        },
        77: {
          attempts: 9,
          bestScore: 9999
        }
      },
      totals: {}
    })
  );

  const runtime =
    new RuntimeState(storage);

  assert.equal(
    runtime.unlockedLevel,
    10
  );

  assert.deepEqual(
    runtime.completedLevels,
    [1]
  );

  assert.equal(
    runtime.hasLevelRecord(77),
    false
  );

  assert.equal(
    runtime.getLevelRecord(1)
      .bestScore,
    500
  );
});

test('progression works without any storage', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const runtime =
    new RuntimeState(null);

  runtime.recordRun({
    modeId: 'classic',
    levelId: 1,
    completed: true,
    score: 4000,
    grade: 'B',
    survivalMs: 60000,
    collisions: 0
  });

  assert.equal(
    runtime.unlockedLevel,
    2
  );

  assert.equal(
    runtime.getCareerTotals().runs,
    1
  );
});

test('the progression state version is exported', async () => {
  const {
    PROGRESSION_STATE_VERSION
  } = await load(
    'src/systems/RuntimeState.js'
  );

  assert.equal(
    PROGRESSION_STATE_VERSION,
    1
  );
});

test('obstacle manager implements near miss detection', () => {
  const source = read(
    'src/gameplay/ObstacleManager.js'
  );

  for (
    const marker of [
      'NEAR_MISS_RADIUS',
      'CLEAR_RADIUS',
      'chaosArmed',
      'chaosContact',
      'trackNearMiss',
      'getDistanceToHazard'
    ]
  ) {
    assert.ok(
      source.includes(marker),
      `Missing ${marker}`
    );
  }
});

test('obstacle manager only counts an untouched hazard', () => {
  const source = read(
    'src/gameplay/ObstacleManager.js'
  );

  assert.ok(
    source.includes(
      'if (!hazard.chaosContact) {'
    )
  );

  assert.ok(
    source.includes(
      'this.avoidedSinceLastRead += 1;'
    )
  );
});

test('consuming the avoided count resets it', () => {
  const source = read(
    'src/gameplay/ObstacleManager.js'
  );

  const index = source.indexOf(
    'consumeAvoidedCount()'
  );

  assert.ok(index > -1);

  const body = source.slice(
    index,
    index + 240
  );

  assert.ok(
    body.includes(
      'this.avoidedSinceLastRead = 0;'
    )
  );
});

test('level select and menu surface stored progression', () => {
  const levelSelect = read(
    'src/scenes/LevelSelectScene.js'
  );

  const menu = read(
    'src/scenes/MenuScene.js'
  );

  assert.ok(
    levelSelect.includes(
      'getLevelRecord'
    )
  );

  assert.ok(
    levelSelect.includes(
      'formatRecordLine'
    )
  );

  assert.ok(
    menu.includes(
      'getProgressionSummary'
    )
  );

  assert.ok(
    menu.includes('CAMPAIGN')
  );
});
