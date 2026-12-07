import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(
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

test('challenge manager exposes schema constants', async () => {
  const {
    CHALLENGE_SCHEMA_VERSION,
    CHALLENGE_QUERY_PARAMETER,
    CHALLENGE_SEQUENCE_TYPE
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.equal(
    CHALLENGE_SCHEMA_VERSION,
    1
  );

  assert.equal(
    CHALLENGE_QUERY_PARAMETER,
    'challenge'
  );

  assert.equal(
    CHALLENGE_SEQUENCE_TYPE,
    'seeded-scheduler-v1'
  );
});

test('a challenge receives a deterministic ID', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const first =
    createChallenge(SAMPLE_OPTIONS);

  const second =
    createChallenge(SAMPLE_OPTIONS);

  assert.equal(
    first.challengeId,
    second.challengeId
  );

  assert.match(
    first.challengeId,
    /^CP1-[0-9A-F]{8}$/
  );
});

test('the same challenge produces the same token', async () => {
  const {
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.equal(
    encodeChallenge(SAMPLE_OPTIONS),
    encodeChallenge(SAMPLE_OPTIONS)
  );
});

test('challenge tokens are URL safe', async () => {
  const {
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const token =
    encodeChallenge(SAMPLE_OPTIONS);

  assert.match(
    token,
    /^[A-Za-z0-9_-]+$/
  );

  assert.equal(
    token.includes('='),
    false
  );

  assert.equal(
    token.includes('+'),
    false
  );

  assert.equal(
    token.includes('/'),
    false
  );
});

test('challenge encoding round trips without data loss', async () => {
  const {
    decodeChallenge,
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const token =
    encodeChallenge(SAMPLE_OPTIONS);

  const challenge =
    decodeChallenge(token);

  assert.equal(
    challenge.seed,
    SAMPLE_OPTIONS.seed
  );

  assert.equal(
    challenge.levelId,
    6
  );

  assert.equal(
    challenge.durationSeconds,
    90
  );

  assert.equal(
    challenge.difficulty,
    8
  );

  assert.deepEqual(
    challenge.mutationSequence.pool,
    SAMPLE_OPTIONS
      .selectedMutationIds
  );

  assert.equal(
    challenge.maxActiveMutations,
    3
  );
});

test('decoded challenges are frozen', async () => {
  const {
    decodeChallenge,
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const challenge =
    decodeChallenge(
      encodeChallenge(SAMPLE_OPTIONS)
    );

  assert.equal(
    Object.isFrozen(challenge),
    true
  );

  assert.equal(
    Object.isFrozen(
      challenge.mutationSequence
    ),
    true
  );

  assert.equal(
    Object.isFrozen(
      challenge.mutationSequence.pool
    ),
    true
  );

  assert.equal(
    Object.isFrozen(
      challenge.scoringRules
    ),
    true
  );
});

test('scoring rules are normalised to ratios', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const challenge =
    createChallenge(SAMPLE_OPTIONS);

  assert.deepEqual(
    challenge.scoringRules,
    {
      survival: 0.4,
      accuracy: 0.25,
      obstacles: 0.2,
      adaptation: 0.15
    }
  );
});

test('duplicate mutation IDs are removed without reordering the pool', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const challenge =
    createChallenge({
      ...SAMPLE_OPTIONS,

      selectedMutationIds: [
        'mirror-mode',
        'ice-age',
        'mirror-mode',
        'rgb-distortion'
      ]
    });

  assert.deepEqual(
    challenge.mutationSequence.pool,
    [
      'mirror-mode',
      'ice-age',
      'rgb-distortion'
    ]
  );
});

test('unknown mutation IDs are rejected', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,

        selectedMutationIds: [
          'mirror-mode',
          'ice-age',
          'not-a-real-mutation'
        ]
      }),

    /Unknown mutation ID/
  );
});

test('challenges require at least three mutations', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,

        selectedMutationIds: [
          'mirror-mode',
          'ice-age'
        ]
      }),

    /at least three unique mutations/
  );
});

test('challenge bounds reject invalid durations', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        durationSeconds: 10
      }),

    /durationSeconds/
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        durationSeconds: 400
      }),

    /durationSeconds/
  );
});

test('challenge bounds reject invalid levels and difficulty', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        levelId: 11
      }),

    /levelId/
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        difficulty: 0
      }),

    /difficulty/
  );
});

test('mutation cadence must contain a recovery gap', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        mutationIntervalMinMs: 8000,
        mutationIntervalMaxMs: 8200
      }),

    /at least 500ms greater/
  );
});

test('a tampered token fails its integrity check', async () => {
  const {
    decodeChallenge,
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const token =
    encodeChallenge(SAMPLE_OPTIONS);

  const lastCharacter =
    token.at(-1);

  const replacement =
    lastCharacter === 'A'
      ? 'B'
      : 'A';

  const tampered =
    token.slice(0, -1) +
    replacement;

  assert.throws(
    () =>
      decodeChallenge(tampered)
  );
});

test('an unsupported challenge version is rejected', async () => {
  const {
    createChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  assert.throws(
    () =>
      createChallenge({
        ...SAMPLE_OPTIONS,
        version: 99
      }),

    /Unsupported challenge version/
  );
});

test('search parsing returns none without a challenge parameter', async () => {
  const {
    parseChallengeSearch
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const result =
    parseChallengeSearch(
      '?utm_source=test'
    );

  assert.equal(
    result.status,
    'none'
  );

  assert.equal(
    result.challenge,
    null
  );

  assert.equal(
    result.error,
    null
  );
});

test('search parsing loads a valid challenge', async () => {
  const {
    encodeChallenge,
    parseChallengeSearch
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const token =
    encodeChallenge(SAMPLE_OPTIONS);

  const result =
    parseChallengeSearch(
      `?challenge=${token}`
    );

  assert.equal(
    result.status,
    'loaded'
  );

  assert.equal(
    result.challenge.seed,
    SAMPLE_OPTIONS.seed
  );

  assert.equal(result.error, null);
});

test('search parsing reports invalid challenges without throwing', async () => {
  const {
    parseChallengeSearch
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const result =
    parseChallengeSearch(
      '?challenge=not_valid!'
    );

  assert.equal(
    result.status,
    'invalid'
  );

  assert.equal(
    result.challenge,
    null
  );

  assert.equal(
    typeof result.error,
    'string'
  );

  assert.ok(result.error.length > 0);
});

test('share URLs preserve the GitHub Pages repository path', async () => {
  const {
    createChallengeUrl
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const url =
    createChallengeUrl(
      SAMPLE_OPTIONS,
      'https://starlight969.github.io/chaos-protocol/?source=menu#old'
    );

  const parsed = new URL(url);

  assert.equal(
    parsed.pathname,
    '/chaos-protocol/'
  );

  assert.equal(
    parsed.searchParams.get('source'),
    'menu'
  );

  assert.ok(
    parsed.searchParams.get(
      'challenge'
    )
  );

  assert.equal(parsed.hash, '');
});

test('removing a challenge preserves other URL parameters', async () => {
  const {
    removeChallengeFromUrl
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const url =
    removeChallengeFromUrl(
      'https://example.com/chaos/?challenge=abc&source=friend#arena'
    );

  const parsed = new URL(url);

  assert.equal(
    parsed.searchParams.has(
      'challenge'
    ),
    false
  );

  assert.equal(
    parsed.searchParams.get('source'),
    'friend'
  );

  assert.equal(parsed.hash, '');
});

test('manager stores a challenge loaded from search', async () => {
  const {
    ChallengeManager,
    encodeChallenge
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const manager =
    new ChallengeManager();

  const token =
    encodeChallenge(SAMPLE_OPTIONS);

  const result =
    manager.loadFromSearch(
      `?challenge=${token}`
    );

  assert.equal(
    result.status,
    'loaded'
  );

  assert.equal(
    manager.hasLoadedChallenge(),
    true
  );

  assert.equal(
    manager.currentChallenge
      .challengeId,
    result.challenge.challengeId
  );
});

test('manager creates Friend Duel launch data', async () => {
  const {
    ChallengeManager
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const manager =
    new ChallengeManager();

  assert.equal(
    manager.getLaunchData(),
    null
  );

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
    launchData.friendChallenge.seed,
    SAMPLE_OPTIONS.seed
  );
});

test('manager summaries never expose mutable internals', async () => {
  const {
    ChallengeManager
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const manager =
    new ChallengeManager();

  manager.setCurrentChallenge(
    SAMPLE_OPTIONS
  );

  assert.deepEqual(
    manager.getSummary(),
    {
      status: 'loaded',

      challengeId:
        manager.currentChallenge
          .challengeId,

      durationSeconds: 90,
      difficulty: 8,
      mutationCount: 5,
      error: null
    }
  );
});

test('manager clear removes the loaded challenge', async () => {
  const {
    ChallengeManager
  } = await load(
    'src/systems/ChallengeManager.js'
  );

  const manager =
    new ChallengeManager();

  manager.setCurrentChallenge(
    SAMPLE_OPTIONS
  );

  manager.clear();

  assert.equal(
    manager.status,
    'none'
  );

  assert.equal(
    manager.currentChallenge,
    null
  );

  assert.equal(
    manager.currentToken,
    null
  );

  assert.equal(
    manager.hasLoadedChallenge(),
    false
  );
});
