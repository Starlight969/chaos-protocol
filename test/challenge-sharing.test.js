import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function createFakeStorage() {
  const map = new Map();

  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

const CUSTOM_CONFIG = Object.freeze({
  seed: 4242,
  durationSeconds: 120,
  mutationIntervalMinMs: 6000,
  mutationIntervalMaxMs: 11000,
  maxActiveMutations: 2,
  selectedMutationIds: ['mirror-mode', 'ice-age', 'spotlight', 'moving-walls']
});

test('challenge history uses its own versioned storage key', async () => {
  const { CHALLENGE_HISTORY_STORAGE_KEY, CHALLENGE_HISTORY_VERSION } = await load(
    'src/systems/ChallengeHistory.js'
  );

  assert.equal(CHALLENGE_HISTORY_STORAGE_KEY, 'chaos-protocol-challenge-attempts-v1');
  assert.equal(CHALLENGE_HISTORY_VERSION, 1);
});

test('challenge history falls back to memory when storage is unavailable', async () => {
  const { ChallengeHistory } = await load('src/systems/ChallengeHistory.js');
  const history = new ChallengeHistory();

  history.recordAttempt('CP1-ABCDEF01', { score: 100, survivalMs: 1000, grade: 'C' });

  assert.equal(history.getAttemptCount('CP1-ABCDEF01'), 1);
});

test('challenge history records and ranks attempts', async () => {
  const { ChallengeHistory } = await load('src/systems/ChallengeHistory.js');
  const history = new ChallengeHistory(createFakeStorage());

  history.recordAttempt('CP1-00000001', {
    score: 4200,
    survivalMs: 60000,
    collisions: 2,
    grade: 'B',
    recordedAt: '2026-12-01T10:00:00.000Z'
  });

  history.recordAttempt('CP1-00000001', {
    score: 5900,
    survivalMs: 90000,
    collisions: 0,
    grade: 'S',
    completed: true,
    recordedAt: '2026-12-01T10:10:00.000Z'
  });

  const ranked = history.getRankedAttempts('CP1-00000001');

  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].score, 5900);
  assert.equal(history.getBestAttempt('CP1-00000001').grade, 'S');
});

test('challenge history comparison is explicitly local', async () => {
  const { ChallengeHistory } = await load('src/systems/ChallengeHistory.js');
  const history = new ChallengeHistory(createFakeStorage());

  history.recordAttempt('CP1-00000002', {
    score: 1000,
    survivalMs: 20000,
    grade: 'D',
    recordedAt: '2026-12-08T10:00:00.000Z'
  });
  history.recordAttempt('CP1-00000002', {
    score: 800,
    survivalMs: 18000,
    grade: 'F',
    recordedAt: '2026-12-08T10:01:00.000Z'
  });

  const comparison = history.getComparison('CP1-00000002');

  assert.equal(comparison.scope, 'local-device');
  assert.equal(comparison.attemptCount, 2);
  assert.equal(comparison.best.score, 1000);
  assert.equal(comparison.latestIsBest, false);
  assert.equal(comparison.scoreGapToBest, 200);
});

test('challenge history survives corrupted stored data', async () => {
  const { CHALLENGE_HISTORY_STORAGE_KEY, ChallengeHistory } = await load(
    'src/systems/ChallengeHistory.js'
  );

  const storage = createFakeStorage();

  storage.setItem(CHALLENGE_HISTORY_STORAGE_KEY, '{not valid json');

  const history = new ChallengeHistory(storage);

  assert.equal(history.getAttemptCount('CP1-00000003'), 0);
});

test('challenge history caps attempts per challenge', async () => {
  const { ChallengeHistory, MAX_ATTEMPTS_PER_CHALLENGE } = await load(
    'src/systems/ChallengeHistory.js'
  );

  const history = new ChallengeHistory(createFakeStorage());

  for (let index = 0; index < MAX_ATTEMPTS_PER_CHALLENGE + 5; index += 1) {
    history.recordAttempt('CP1-00000004', { score: index, survivalMs: index * 10 });
  }

  assert.equal(history.getAttemptCount('CP1-00000004'), MAX_ATTEMPTS_PER_CHALLENGE);
});

test('custom chaos configurations become valid challenges', async () => {
  const { challengeFromCustomConfig } = await load('src/systems/ChallengeFactory.js');
  const challenge = challengeFromCustomConfig(CUSTOM_CONFIG);

  assert.equal(challenge.durationSeconds, 120);
  assert.equal(challenge.maxActiveMutations, 2);
  assert.deepEqual(challenge.mutationSequence.pool, CUSTOM_CONFIG.selectedMutationIds);
});

test('custom chaos challenges survive an encode and decode round trip', async () => {
  const { challengeFromCustomConfig } = await load('src/systems/ChallengeFactory.js');
  const { decodeChallenge, encodeChallenge } = await load('src/systems/ChallengeManager.js');

  const challenge = challengeFromCustomConfig(CUSTOM_CONFIG);
  const restored = decodeChallenge(encodeChallenge(challenge));

  assert.equal(restored.challengeId, challenge.challengeId);
  assert.equal(restored.seed, challenge.seed);
});

test('run results become deterministic challenges', async () => {
  const { challengeFromRunResult } = await load('src/systems/ChallengeFactory.js');

  const result = {
    modeId: 'classic',
    levelId: 4,
    targetDurationSeconds: 75,
    difficulty: 7,
    survivalMs: 75000,
    mutationPool: ['mirror-mode', 'reverse-gravity', 'rotating-arena', 'time-warp']
  };

  const first = challengeFromRunResult(result);
  const second = challengeFromRunResult(result);

  assert.equal(first.challengeId, second.challengeId);
  assert.equal(first.levelId, 4);
  assert.equal(first.durationSeconds, 75);
  assert.equal(first.difficulty, 7);
});

test('run results with a short mutation pool are padded to a valid challenge', async () => {
  const { challengeFromRunResult } = await load('src/systems/ChallengeFactory.js');

  const challenge = challengeFromRunResult({
    modeId: 'endless',
    levelId: 0,
    survivalMs: 41000,
    activatedMutationIds: ['mirror-mode']
  });

  assert.ok(challenge.mutationSequence.pool.length >= 3);
  assert.equal(challenge.levelId, 1);
  assert.equal(challenge.durationSeconds, 41);
});

test('an existing friend challenge is reused unchanged', async () => {
  const { challengeFromRunResult } = await load('src/systems/ChallengeFactory.js');
  const { createChallenge } = await load('src/systems/ChallengeManager.js');

  const original = createChallenge({
    seed: 909090,
    levelId: 9,
    durationSeconds: 60,
    difficulty: 9,
    selectedMutationIds: ['mirror-mode', 'ice-age', 'black-hole']
  });

  const rebuilt = challengeFromRunResult({ friendChallenge: original });

  assert.equal(rebuilt.challengeId, original.challengeId);
});

test('challenge descriptions expose readable rows', async () => {
  const { challengeFromCustomConfig, describeChallenge } = await load(
    'src/systems/ChallengeFactory.js'
  );

  const rows = describeChallenge(challengeFromCustomConfig(CUSTOM_CONFIG));

  assert.equal(rows.length, 8);
  assert.equal(rows[0][0], 'CHALLENGE ID');
  assert.ok(rows.every(([label, value]) => typeof label === 'string' && typeof value === 'string'));
});

test('clipboard helper reports a manual result for empty text', async () => {
  const { copyTextToClipboard, CLIPBOARD_METHODS } = await load('src/ui/clipboard.js');
  const result = await copyTextToClipboard('');

  assert.equal(result.ok, false);
  assert.equal(result.method, CLIPBOARD_METHODS.manual);
});

test('clipboard helper uses the async API when available', async () => {
  const { copyTextToClipboard, CLIPBOARD_METHODS } = await load('src/ui/clipboard.js');
  const original = globalThis.navigator;
  let copied = null;

  Object.defineProperty(globalThis, 'navigator', {
    value: {
      clipboard: {
        writeText: async (text) => {
          copied = text;
        }
      }
    },
    configurable: true
  });

  const result = await copyTextToClipboard('https://example.com/?challenge=abc');

  if (original) {
    Object.defineProperty(globalThis, 'navigator', { value: original, configurable: true });
  } else {
    delete globalThis.navigator;
  }

  assert.equal(result.ok, true);
  assert.equal(result.method, CLIPBOARD_METHODS.async);
  assert.equal(copied, 'https://example.com/?challenge=abc');
});

test('share scene wires copy, play and attempt comparison', () => {
  const source = read('src/scenes/ShareChallengeScene.js');

  for (const marker of [
    'SCENE_KEYS.share',
    'copyTextToClipboard',
    'createChallengeUrl',
    'challengeFromRunResult',
    'challengeFromCustomConfig',
    'LOCAL ATTEMPTS ON THIS DEVICE',
    'PLAY THIS DUEL',
    'COPY LINK',
    'KeyCodes.ESC'
  ]) {
    assert.ok(source.includes(marker), `Missing ${marker}`);
  }
});

test('home screen exposes the share scene', () => {
  const source = read('src/scenes/HomeScene.js');

  assert.ok(source.includes('SCENE_KEYS.share'));
  assert.ok(source.includes('CHALLENGE & SHARE'));
});

test('game scene publishes the last run and records duel attempts', () => {
  const source = read('src/scenes/GameScene.js');

  for (const marker of [
    'CHAOS_PROTOCOL.lastRun',
    'challengeHistory?.recordAttempt',
    'mutationPool:',
    'customConfig:',
    'difficulty: this.runConfig.difficulty'
  ]) {
    assert.ok(source.includes(marker), `Missing ${marker}`);
  }
});

test('main registers challenge history and last run state', () => {
  const source = read('src/main.js');

  assert.ok(source.includes('ChallengeHistory'));
  assert.ok(source.includes('challengeHistory'));
  assert.ok(source.includes('lastRun: null'));
  assert.ok(source.includes("version: '0.8.2'"));
});
