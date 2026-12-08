import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const load = (file) => import(path.join(root, file));
const config = { seed: 778899, difficulty: 4, allowedMutationIds: ['mirror-mode', 'ice-age', 'rotating-arena', 'spotlight', 'time-warp'], maxActiveMutations: 3, mutationIntervalMinMs: 5000, mutationIntervalMaxMs: 9000, durationSeconds: 90 };

test('selection order is deterministic for identical scheduler inputs', async () => {
  const { planSelectionOrder } = await load('src/chaos/DeterminismReplay.js');
  assert.deepEqual(planSelectionOrder({ ...config, draws: 12 }), planSelectionOrder({ ...config, draws: 12 }));
});

test('selection order responds to seed changes', async () => {
  const { planSelectionOrder } = await load('src/chaos/DeterminismReplay.js');
  assert.notDeepEqual(planSelectionOrder({ ...config, draws: 12, seed: 111 }), planSelectionOrder({ ...config, draws: 12, seed: 222 }));
});

test('empty pool and zero draws produce empty results', async () => {
  const { planSelectionOrder } = await load('src/chaos/DeterminismReplay.js');
  assert.deepEqual(planSelectionOrder({ seed: 1, allowedMutationIds: [], draws: 5 }), []);
  assert.deepEqual(planSelectionOrder({ seed: 1, allowedMutationIds: ['mirror-mode'], draws: 0 }), []);
});

test('unknown mutation IDs are ignored', async () => {
  const { planSelectionOrder } = await load('src/chaos/DeterminismReplay.js');
  const result = planSelectionOrder({ seed: 42, allowedMutationIds: ['not-real', 'mirror-mode'], draws: 4, maxActiveMutations: 1 });
  assert.ok(result.length > 0);
  assert.ok(result.every((id) => id === 'mirror-mode'));
});

test('sequence comparison reports divergence and length mismatch', async () => {
  const { compareSequences } = await load('src/chaos/DeterminismReplay.js');
  assert.equal(compareSequences(['a', 'b', 'c'], ['a', 'b', 'x']).firstDivergenceIndex, 2);
  assert.equal(compareSequences(['a', 'b', 'c'], ['a', 'b']).firstDivergenceIndex, 2);
  assert.equal(compareSequences(['a', 'b'], ['a', 'b']).match, true);
});

test('fingerprint ignores mutation pool ordering', async () => {
  const { buildDeterminismFingerprint } = await load('src/chaos/DeterminismReplay.js');
  assert.equal(buildDeterminismFingerprint({ ...config, allowedMutationIds: ['mirror-mode', 'ice-age'] }), buildDeterminismFingerprint({ ...config, allowedMutationIds: ['ice-age', 'mirror-mode'] }));
});

test('challenge timeline accepts challenge manager shaped data', async () => {
  const { planChallengeTimeline } = await load('src/chaos/DeterminismReplay.js');
  const challenge = { ...config, mutationSequence: { pool: config.allowedMutationIds } };
  assert.deepEqual(planChallengeTimeline(challenge), planChallengeTimeline(challenge));
});

test('verifier handles absent challenge and documents live comparison limits', async () => {
  const { verifyChallengeDeterminism, compareReplayAgainstLiveLog } = await load('src/dev/verifyChallengeDeterminism.js');
  assert.equal(verifyChallengeDeterminism(null).deterministic, false);
  assert.match(compareReplayAgainstLiveLog(config, []).note, /not a frame-exact replay/);
});
