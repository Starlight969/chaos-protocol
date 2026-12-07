import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(
    path.join(root, relativePath)
  );
}

test('game mode config exposes all planned modes', async () => {
  const {
    GAME_MODES,
    GAME_MODE_CONFIGS
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  const ids = [
    GAME_MODES.classic,
    GAME_MODES.endless,
    GAME_MODES.custom,
    GAME_MODES.daily,
    GAME_MODES.survival,
    GAME_MODES.roulette,
    GAME_MODES.boss,
    GAME_MODES.friendDuel
  ];

  assert.equal(ids.length, 8);

  for (const id of ids) {
    assert.ok(
      GAME_MODE_CONFIGS[id],
      `Missing mode config: ${id}`
    );
  }
});

test('only Classic is available in Milestone 6A', async () => {
  const {
    GAME_MODES,
    getAvailableGameModes,
    isGameModeAvailable
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  const available =
    getAvailableGameModes();

  assert.deepEqual(
    available.map((mode) => mode.id),
    [GAME_MODES.classic]
  );

  assert.equal(
    isGameModeAvailable(
      GAME_MODES.classic
    ),
    true
  );

  assert.equal(
    isGameModeAvailable(
      GAME_MODES.endless
    ),
    false
  );
});

test('unknown mode ids safely fall back to Classic', async () => {
  const {
    GAME_MODES,
    getGameModeConfig
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  assert.equal(
    getGameModeConfig('not-a-mode').id,
    GAME_MODES.classic
  );
});

test('all ten Classic levels have complete mutation configurations', async () => {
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

    assert.ok(
      level.mutationIntervalMinMs <=
        level.mutationIntervalMaxMs,
      `Level ${level.id} has an invalid interval`
    );

    assert.ok(
      level.maxActiveMutations >= 1 &&
        level.maxActiveMutations <= 3,
      `Level ${level.id} has an invalid stack limit`
    );
  }
});

test('Classic levels use progressive durations and stack limits', async () => {
  const {
    CLASSIC_LEVELS
  } = await load(
    'src/levels/levelDefinitions.js'
  );

  assert.deepEqual(
    CLASSIC_LEVELS.map(
      (level) => level.durationSeconds
    ),
    [45, 50, 55, 60, 60, 60, 65, 70, 75, 90]
  );

  assert.deepEqual(
    CLASSIC_LEVELS.map(
      (level) => level.maxActiveMutations
    ),
    [1, 1, 1, 2, 2, 2, 2, 2, 3, 3]
  );
});

test('levels 6 to 10 teach the intended mutation themes', async () => {
  const {
    getClassicLevel
  } = await load(
    'src/levels/levelDefinitions.js'
  );

  assert.ok(
    getClassicLevel(6)
      .mutationPool
      .includes('spotlight')
  );

  assert.ok(
    getClassicLevel(7)
      .mutationPool
      .includes('phantom-players')
  );

  assert.ok(
    getClassicLevel(8)
      .mutationPool
      .includes('time-warp')
  );

  assert.ok(
    getClassicLevel(9)
      .mutationPool
      .includes('keyboard-roulette')
  );

  assert.equal(
    getClassicLevel(10)
      .mutationPool,
    null
  );
});

test('every level mutation id exists in the 50-mutation registry', async () => {
  const {
    CLASSIC_LEVELS
  } = await load(
    'src/levels/levelDefinitions.js'
  );

  const {
    ALL_MUTATIONS
  } = await load(
    'src/chaos/mutations/index.js'
  );

  const ids = new Set(
    ALL_MUTATIONS.map(
      (mutation) => mutation.id
    )
  );

  for (const level of CLASSIC_LEVELS) {
    for (
      const id of
      level.mutationPool ?? []
    ) {
      assert.equal(
        ids.has(id),
        true,
        `Level ${level.id} references missing mutation ${id}`
      );
    }
  }
});

test('scheduler restricts selection to a level mutation pool', async () => {
  const {
    MutationRegistry
  } = await load(
    'src/chaos/MutationRegistry.js'
  );

  const {
    MutationCompatibility
  } = await load(
    'src/chaos/MutationCompatibility.js'
  );

  const {
    MutationScheduler
  } = await load(
    'src/chaos/MutationScheduler.js'
  );

  const {
    SeededRandom
  } = await load(
    'src/chaos/SeededRandom.js'
  );

  const registry =
    new MutationRegistry();

  registry.registerAll([
    {
      id: 'allowed-a',
      weight: 1,
      maxDifficulty: 10
    },
    {
      id: 'allowed-b',
      weight: 1,
      maxDifficulty: 10
    },
    {
      id: 'blocked',
      weight: 100,
      maxDifficulty: 10
    }
  ]);

  const scheduler =
    new MutationScheduler(
      registry,
      new MutationCompatibility([]),
      new SeededRandom(42)
    );

  for (let index = 0; index < 20; index += 1) {
    const mutation =
      scheduler.pickNext(
        [],
        1,
        ['allowed-a', 'allowed-b']
      );

    assert.ok(
      [
        'allowed-a',
        'allowed-b'
      ].includes(mutation.id)
    );
  }
});

test('scheduler honours explicit interval bounds', async () => {
  const {
    MutationScheduler
  } = await load(
    'src/chaos/MutationScheduler.js'
  );

  const {
    SeededRandom
  } = await load(
    'src/chaos/SeededRandom.js'
  );

  const scheduler =
    new MutationScheduler(
      { getAll: () => [] },
      {},
      new SeededRandom(77)
    );

  for (let index = 0; index < 20; index += 1) {
    const interval =
      scheduler.nextIntervalMs(
        1,
        5000,
        7000
      );

    assert.ok(
      interval >= 5000 &&
        interval <= 7000
    );
  }
});
