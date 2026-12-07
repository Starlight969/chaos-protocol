import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(
    path.join(root, relativePath)
  );
}

test('Milestone 6B exposes all planned modes', async () => {
  const {
    GAME_MODES,
    GAME_MODE_CONFIGS
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  const ids = Object.values(GAME_MODES);

  assert.equal(ids.length, 8);

  for (const id of ids) {
    assert.ok(
      GAME_MODE_CONFIGS[id],
      `Missing mode config: ${id}`
    );
  }
});

test('Classic Endless Custom and Daily are available', async () => {
  const {
    GAME_MODES,
    getAvailableGameModes
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  assert.deepEqual(
    getAvailableGameModes().map(
      (mode) => mode.id
    ),
    [
      GAME_MODES.classic,
      GAME_MODES.endless,
      GAME_MODES.custom,
      GAME_MODES.daily
    ]
  );
});

test('Daily Disaster is deterministic by UTC date', async () => {
  const {
    createDailyChallenge
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  const date =
    new Date('2026-12-07T22:00:00Z');

  const first =
    createDailyChallenge(date);

  const second =
    createDailyChallenge(date);

  assert.deepEqual(first, second);
  assert.equal(
    first.dateKey,
    '2026-12-07'
  );
  assert.equal(
    first.durationSeconds,
    90
  );
  assert.ok(first.seed > 0);
});

test('different UTC dates produce different daily seeds', async () => {
  const {
    createDailyChallenge
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  const first = createDailyChallenge(
    new Date('2026-12-07T12:00:00Z')
  );

  const second = createDailyChallenge(
    new Date('2026-12-08T12:00:00Z')
  );

  assert.notEqual(
    first.seed,
    second.seed
  );
});

test('custom config removes duplicate and unknown mutation ids', async () => {
  const {
    normaliseCustomConfig
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  const config =
    normaliseCustomConfig({
      selectedMutationIds: [
        'mirror-mode',
        'mirror-mode',
        'ice-age',
        'not-real'
      ],
      durationSeconds: 120,
      maxActiveMutations: 2,
      cadenceId: 'rapid'
    });

  assert.deepEqual(
    config.selectedMutationIds,
    ['mirror-mode', 'ice-age']
  );

  assert.equal(
    config.durationSeconds,
    120
  );

  assert.equal(
    config.maxActiveMutations,
    2
  );

  assert.equal(
    config.cadenceId,
    'rapid'
  );
});

test('custom validation requires at least three mutations', async () => {
  const {
    validateCustomConfig
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  const result =
    validateCustomConfig({
      selectedMutationIds: [
        'mirror-mode',
        'ice-age'
      ],
      maxActiveMutations: 2
    });

  assert.equal(result.valid, false);

  assert.match(
    result.errors[0],
    /at least three/i
  );
});

test('custom validation checks compatible stack capacity', async () => {
  const {
    hasCompatibleStack
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  assert.equal(
    hasCompatibleStack(
      [
        'inverted-universe',
        'mirror-mode',
        'control-swap'
      ],
      3
    ),
    false
  );

  assert.equal(
    hasCompatibleStack(
      [
        'mirror-mode',
        'ice-age',
        'rgb-distortion'
      ],
      3
    ),
    true
  );
});

test('Endless mode escalates every 30 seconds', async () => {
  const {
    getEndlessPhase
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  assert.equal(
    getEndlessPhase(0).phase,
    1
  );

  assert.equal(
    getEndlessPhase(29999).phase,
    1
  );

  assert.equal(
    getEndlessPhase(30000).phase,
    2
  );

  assert.equal(
    getEndlessPhase(90000).phase,
    4
  );
});

test('Endless escalation increases stacking and shortens cadence', async () => {
  const {
    getEndlessPhase
  } = await load(
    'src/modes/ModeRuntime.js'
  );

  const early = getEndlessPhase(0);
  const late = getEndlessPhase(150000);

  assert.ok(
    late.difficulty >
      early.difficulty
  );

  assert.ok(
    late.maxActiveMutations >=
      early.maxActiveMutations
  );

  assert.ok(
    late.mutationIntervalMinMs <
      early.mutationIntervalMinMs
  );
});

test('all ten Classic levels remain configured', async () => {
  const {
    CLASSIC_LEVELS,
    isClassicLevelConfigured
  } = await load(
    'src/levels/levelDefinitions.js'
  );

  assert.equal(
    CLASSIC_LEVELS.length,
    10
  );

  for (const level of CLASSIC_LEVELS) {
    assert.equal(
      isClassicLevelConfigured(level),
      true,
      `Level ${level.id} is incomplete`
    );
  }
});

test('RuntimeState stores independent mode bests', async () => {
  const {
    RuntimeState
  } = await load(
    'src/systems/RuntimeState.js'
  );

  const values = new Map();

  const storage = {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    }
  };

  const runtime =
    new RuntimeState(storage);

  runtime.recordRun({
    modeId: 'endless',
    levelId: 0,
    completed: false,
    score: 4200,
    survivalMs: 42000
  });

  runtime.recordRun({
    modeId: 'daily',
    levelId: 0,
    completed: true,
    score: 8000,
    survivalMs: 90000
  });

  assert.equal(
    runtime.getModeBest('endless').score,
    4200
  );

  assert.equal(
    runtime.getModeBest('daily').score,
    8000
  );

  const reloaded =
    new RuntimeState(storage);

  assert.equal(
    reloaded.getModeBest('daily').score,
    8000
  );
});

test('non-Classic runs do not unlock Classic levels', async () => {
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
    survivalMs: 90000
  });

  assert.equal(
    runtime.unlockedLevel,
    1
  );

  assert.equal(
    runtime.completedLevels.length,
    0
  );
});
