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

const SAMPLE_OPTIONS = Object.freeze({
  seed: 305419896,
  levelId: 6,
  durationSeconds: 90,
  difficulty: 8,

  selectedMutationIds: [
    'mirror-mode',
    'ice-age',
    'rgb-distortion',
    'moving-obstacles',
    'deja-vu'
  ],

  mutationIntervalMinMs: 5000,
  mutationIntervalMaxMs: 9000,
  maxActiveMutations: 3,

  scoringRules: {
    survival: 40,
    accuracy: 25,
    obstacles: 20,
    adaptation: 15
  }
});

test('friend duel briefing scene file exists', () => {
  assert.equal(
    exists(
      'src/scenes/FriendDuelBriefingScene.js'
    ),
    true
  );
});

test('constants expose the friend duel briefing scene key', () => {
  const source = read(
    'src/config/constants.js'
  );

  assert.ok(
    source.includes(
      "friendDuelBriefing: 'FriendDuelBriefingScene'"
    )
  );
});

test('game config registers the friend duel briefing scene', () => {
  const source = read(
    'src/gameConfig.js'
  );

  assert.match(
    source,
    /\bFriendDuelBriefingScene\b/
  );
});

test('main wires the challenge manager before Phaser starts', () => {
  const source = read('src/main.js');

  assert.ok(
    source.includes('ChallengeManager')
  );

  assert.ok(
    source.includes(
      'challengeManager.loadFromLocation'
    )
  );

  assert.ok(
    source.includes('game: null')
  );

  assert.ok(
    source.indexOf(
      'window.CHAOS_PROTOCOL'
    ) < source.indexOf(
      'new Phaser.Game'
    )
  );

  assert.ok(
    source.includes("version: '0.8.1'")
  );
});

test('friend duel remains unavailable by default in the static mode config', async () => {
  const {
    GAME_MODES,
    getGameModeConfig,
    getAvailableGameModes
  } = await load(
    'src/modes/GameModeConfig.js'
  );

  assert.equal(
    getGameModeConfig(
      GAME_MODES.friendDuel
    ).available,
    false
  );

  assert.equal(
    getAvailableGameModes()
      .map((mode) => mode.id)
      .includes(
        GAME_MODES.friendDuel
      ),
    false
  );
});

test('challenge manager creates friend duel launch data', async () => {
  const {
    ChallengeManager
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const manager =
    new ChallengeManager();

  const challenge =
    manager.setCurrentChallenge(
      SAMPLE_OPTIONS
    );

  const launchData =
    manager.getLaunchData();

  assert.equal(
    launchData.modeId,
    'friend-duel'
  );

  assert.equal(
    launchData.friendChallenge,
    challenge
  );
});

test('menu enables friend duel only from challenge summary state', () => {
  const source = read(
    'src/scenes/MenuScene.js'
  );

  assert.ok(
    source.includes(
      'getFriendDuelEntry'
    )
  );

  assert.ok(
    source.includes(
      "challengeSummary.status === 'loaded'"
    )
  );

  assert.ok(
    source.includes(
      "challengeSummary.status === 'invalid'"
    )
  );

  assert.ok(
    source.includes(
      'SCENE_KEYS.friendDuelBriefing'
    )
  );

  assert.ok(
    source.includes(
      'FRIEND DUEL / READY'
    )
  );

  assert.ok(
    source.includes(
      'FRIEND DUEL / INVALID LINK'
    )
  );
});

test('briefing scene starts gameplay only through challenge launch data', () => {
  const source = read(
    'src/scenes/FriendDuelBriefingScene.js'
  );

  assert.ok(
    source.includes(
      'manager.getLaunchData()'
    )
  );

  assert.ok(
    source.includes(
      'START FRIEND DUEL'
    )
  );

  assert.ok(
    source.includes(
      'INVALID CHALLENGE LINK'
    )
  );

  assert.ok(
    source.includes('NO DUEL LOADED')
  );

  assert.ok(
    source.includes('KeyCodes.ESC')
  );
});

test('game scene accepts friend duel only with a loaded challenge', () => {
  const source = read(
    'src/scenes/GameScene.js'
  );

  for (
    const marker of [
      'resolveFriendChallenge',
      'canLaunchFriendDuel',
      'GAME_MODES.friendDuel',
      'friendDuelAllowed',
      'friendChallenge',
      'mutationSequence.pool',
      'challenge.challengeId'
    ]
  ) {
    assert.ok(
      source.includes(marker),
      `Missing ${marker}`
    );
  }
});

test('friend duel applies challenge runtime parameters', () => {
  const source = read(
    'src/scenes/GameScene.js'
  );

  const normalizedSource =
    source.replace(/\s+/g, ' ');

  for (
    const marker of [
      'seed: challenge.seed',
      'difficulty: challenge.difficulty',
      'allowedMutationIds:',
      'challenge.mutationSequence.pool',
      'mutationIntervalMinMs:',
      'challenge.mutationIntervalMinMs',
      'mutationIntervalMaxMs:',
      'challenge.mutationIntervalMaxMs',
      'maxActiveMutations:',
      'challenge.maxActiveMutations',
      'this.roundDurationSeconds =',
      'challenge.durationSeconds',
      'scoringWeights:',
      'challenge.scoringRules'
    ]
  ) {
    assert.ok(
      normalizedSource.includes(marker),
      `Missing ${marker}`
    );
  }
});

test('game scene passes friend duel scoring weights into ScoreManager', () => {
  const source = read(
    'src/scenes/GameScene.js'
  );

  assert.ok(
    source.includes(
      'weights:'
    )
  );

  assert.ok(
    source.includes(
      'this.runConfig.scoringWeights'
    )
  );

  assert.ok(
    source.includes(
      '[GAME_MODES.friendDuel]: 1'
    )
  );
});

test('game scene records deterministic mutation activation order', () => {
  const source = read(
    'src/scenes/GameScene.js'
  );

  assert.ok(
    source.includes(
      'activatedMutationLog'
    )
  );

  assert.ok(
    source.includes(
      'this.activatedMutationLog.push'
    )
  );

  assert.ok(
    source.includes(
      'activatedMutationLog:'
    )
  );
});
