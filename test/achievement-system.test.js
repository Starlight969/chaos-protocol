import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(
  relativePath
) {
  return import(
    path.join(root, relativePath)
  );
}

test('achievement system defines the five specified achievements', async () => {
  const {
    ACHIEVEMENT_DEFINITIONS,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  assert.equal(
    ACHIEVEMENT_DEFINITIONS.length,
    5
  );

  assert.deepEqual(
    ACHIEVEMENT_DEFINITIONS.map(
      (achievement) =>
        achievement.id
    ),
    [
      ACHIEVEMENT_IDS.unbreakable,
      ACHIEVEMENT_IDS
        .adaptationMaster,
      ACHIEVEMENT_IDS
        .chaosSurvivor,
      ACHIEVEMENT_IDS.untouchable,
      ACHIEVEMENT_IDS.glitchHunter
    ]
  );
});

test('achievement ids are unique', async () => {
  const {
    ACHIEVEMENT_DEFINITIONS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const ids =
    ACHIEVEMENT_DEFINITIONS.map(
      (achievement) =>
        achievement.id
    );

  assert.equal(
    new Set(ids).size,
    ids.length
  );
});

test('a fresh achievement profile has no unlocked achievements', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  assert.equal(
    manager.getUnlockedCount(),
    0
  );

  assert.equal(
    manager.getDiscoveredMutationCount(),
    0
  );

  assert.equal(
    manager.getUnlockedAchievements()
      .length,
    0
  );

  assert.equal(
    manager.getLockedAchievements()
      .length,
    5
  );
});

test('UNBREAKABLE requires sixty seconds in one run', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    survivalMs: 59999
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.unbreakable
    ),
    false
  );

  const result =
    manager.evaluateRun({
      survivalMs: 60000
    });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.unbreakable
    ),
    true
  );

  assert.deepEqual(
    result.newlyUnlocked.map(
      (achievement) =>
        achievement.id
    ),
    [
      ACHIEVEMENT_IDS.unbreakable
    ]
  );
});

test('separate short runs do not combine for UNBREAKABLE', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    survivalMs: 30000
  });

  manager.evaluateRun({
    survivalMs: 30000
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.unbreakable
    ),
    false
  );
});

test('ADAPTATION MASTER requires five mutations survived in one run', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    mutationsSurvived: 4
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .adaptationMaster
    ),
    false
  );

  manager.evaluateRun({
    mutationsSurvived: 5
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .adaptationMaster
    ),
    true
  );
});

test('separate mutation counts do not combine for ADAPTATION MASTER', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    mutationsSurvived: 3
  });

  manager.evaluateRun({
    mutationsSurvived: 2
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .adaptationMaster
    ),
    false
  );
});

test('CHAOS SURVIVOR requires completing Classic Level 10', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    modeId: 'classic',
    levelId: 9,
    completed: true,
    survivalMs: 60000
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .chaosSurvivor
    ),
    false
  );

  manager.evaluateRun({
    modeId: 'daily',
    levelId: 10,
    completed: true,
    survivalMs: 90000
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .chaosSurvivor
    ),
    false
  );

  manager.evaluateRun({
    modeId: 'classic',
    levelId: 10,
    completed: true,
    survivalMs: 60000
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS
        .chaosSurvivor
    ),
    true
  );
});

test('UNTOUCHABLE requires a completed collision-free run', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const failedRun =
    new AchievementManager();

  failedRun.evaluateRun({
    completed: false,
    survivalMs: 45000,
    collisions: 0
  });

  assert.equal(    failedRun.isUnlocked(
      ACHIEVEMENT_IDS.untouchable
    ),
    false
  );

  const damagedRun =
    new AchievementManager();

  damagedRun.evaluateRun({
    completed: true,
    survivalMs: 60000,
    collisions: 1
  });

  assert.equal(
    damagedRun.isUnlocked(
      ACHIEVEMENT_IDS.untouchable
    ),
    false
  );

  const cleanRun =
    new AchievementManager();

  cleanRun.evaluateRun({
    completed: true,
    survivalMs: 60000,
    collisions: 0
  });

  assert.equal(
    cleanRun.isUnlocked(
      ACHIEVEMENT_IDS.untouchable
    ),
    true
  );
});

test('a zero-duration result cannot unlock UNTOUCHABLE', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    completed: true,
    survivalMs: 0,
    collisions: 0
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.untouchable
    ),
    false
  );
});

test('GLITCH HUNTER requires all fifty valid mutation ids', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const {
    ALL_MUTATIONS
  } = await load(
    'src/chaos/mutations/index.js'
  );

  const mutationIds =
    ALL_MUTATIONS.map(
      (mutation) => mutation.id
    );

  assert.equal(
    mutationIds.length,
    50
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    discoveredMutationIds:
      mutationIds.slice(0, 49)
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.glitchHunter
    ),
    false
  );

  manager.evaluateRun({
    discoveredMutationIds: [
      mutationIds[49]
    ]
  });

  assert.equal(
    manager.isUnlocked(
      ACHIEVEMENT_IDS.glitchHunter
    ),
    true
  );
});

test('mutation discoveries accumulate across runs', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const {
    ALL_MUTATIONS
  } = await load(
    'src/chaos/mutations/index.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    discoveredMutationIds:
      ALL_MUTATIONS
        .slice(0, 10)
        .map(
          (mutation) =>
            mutation.id
        )
  });

  manager.evaluateRun({
    activatedMutationIds:
      ALL_MUTATIONS
        .slice(10, 20)
        .map(
          (mutation) =>
            mutation.id
        )
  });

  assert.equal(
    manager.getDiscoveredMutationCount(),
    20
  );
});

test('unknown and duplicate mutation ids are ignored', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  const first =
    manager.evaluateRun({
      discoveredMutationIds: [
        'mirror-mode',
        'mirror-mode',
        'not-a-real-mutation'
      ]
    });

  const second =
    manager.evaluateRun({
      discoveredMutationIds: [
        'mirror-mode'
      ]
    });

  assert.deepEqual(
    first.newlyDiscoveredMutationIds,
    ['mirror-mode']
  );

  assert.equal(
    second
      .newlyDiscoveredMutationIds
      .length,
    0
  );

  assert.equal(
    manager.getDiscoveredMutationCount(),
    1
  );
});

test('an unlocked achievement is not awarded twice', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  const first =
    manager.evaluateRun({
      survivalMs: 60000
    });

  const second =
    manager.evaluateRun({
      survivalMs: 90000
    });

  assert.equal(
    first.newlyUnlocked.some(
      (achievement) =>
        achievement.id ===
        ACHIEVEMENT_IDS.unbreakable
    ),
    true
  );

  assert.equal(
    second.newlyUnlocked.some(
      (achievement) =>
        achievement.id ===
        ACHIEVEMENT_IDS.unbreakable
    ),
    false
  );
});

test('multiple achievements can unlock from one run', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  const result =
    manager.evaluateRun({
      modeId: 'classic',
      levelId: 10,
      completed: true,
      survivalMs: 60000,
      mutationsSurvived: 5,
      collisions: 0
    });

  assert.deepEqual(
    result.newlyUnlocked.map(
      (achievement) =>
        achievement.id
    ),
    [
      ACHIEVEMENT_IDS.unbreakable,
      ACHIEVEMENT_IDS
        .adaptationMaster,
      ACHIEVEMENT_IDS
        .chaosSurvivor,
      ACHIEVEMENT_IDS.untouchable
    ]
  );
});

test('achievement state serializes and restores safely', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS,
    ACHIEVEMENT_STATE_VERSION
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    survivalMs: 60000,
    discoveredMutationIds: [
      'mirror-mode',
      'ice-age'
    ]
  });

  const state =
    manager.serialize();

  assert.equal(
    state.version,
    ACHIEVEMENT_STATE_VERSION
  );

  const restored =
    new AchievementManager(
      JSON.stringify(state)
    );

  assert.equal(
    restored.isUnlocked(
      ACHIEVEMENT_IDS.unbreakable
    ),
    true
  );

  assert.equal(
    restored.hasDiscoveredMutation(
      'mirror-mode'
    ),
    true
  );

  assert.equal(
    restored.getDiscoveredMutationCount(),
    2
  );

  assert.equal(
    restored.metrics.bestSurvivalMs,
    60000
  );
});

test('corrupted achievement state falls back safely', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager(
      '{broken-json'
    );

  assert.equal(
    manager.getUnlockedCount(),
    0
  );

  assert.equal(
    manager.getDiscoveredMutationCount(),
    0
  );

  assert.equal(
    manager.metrics.bestSurvivalMs,
    0
  );
});

test('unknown stored ids are discarded during hydration', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager({
      unlockedIds: [
        'unbreakable',
        'not-real'
      ],
      discoveredMutationIds: [
        'mirror-mode',
        'not-real'
      ]
    });

  assert.equal(
    manager.getUnlockedCount(),
    1
  );

  assert.equal(
    manager.getDiscoveredMutationCount(),
    1
  );
});

test('achievement progress is capped at its target', async () => {
  const {
    AchievementManager,
    ACHIEVEMENT_IDS
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager.evaluateRun({
    survivalMs: 180000,
    mutationsSurvived: 50
  });

  const survivalProgress =
    manager.getProgress(
      ACHIEVEMENT_IDS.unbreakable
    );

  const adaptationProgress =
    manager.getProgress(
      ACHIEVEMENT_IDS
        .adaptationMaster
    );

  assert.equal(
    survivalProgress.current,
    60000
  );

  assert.equal(
    survivalProgress.ratio,
    1
  );

  assert.equal(
    adaptationProgress.current,
    5
  );

  assert.equal(
    adaptationProgress.ratio,
    1
  );
});

test('reset clears achievements discoveries and metrics', async () => {
  const {
    AchievementManager
  } = await load(
    'src/systems/AchievementManager.js'
  );

  const manager =
    new AchievementManager();

  manager
    .evaluateRun({
      survivalMs: 60000,
      discoveredMutationIds: [
        'mirror-mode'
      ]
    });

  manager.reset();

  assert.equal(
    manager.getUnlockedCount(),
    0
  );

  assert.equal(
    manager.getDiscoveredMutationCount(),
    0
  );

  assert.equal(
    manager.metrics.bestSurvivalMs,
    0
  );

  assert.equal(
    manager.metrics
      .bestMutationsSurvived,
    0
  );
});
