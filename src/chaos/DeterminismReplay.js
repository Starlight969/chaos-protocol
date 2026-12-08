import { CHAOS_CONFIG } from '../config/constants.js';
import { MutationCompatibility } from './MutationCompatibility.js';
import { MutationRegistry } from './MutationRegistry.js';
import { MutationScheduler } from './MutationScheduler.js';
import { SeededRandom } from './SeededRandom.js';
import { ALL_MUTATIONS } from './mutations/index.js';
import { hashSeed } from '../modes/ModeRuntime.js';

export const REPLAY_SCHEMA_VERSION = 1;

function normalisePool(config) {
  const supplied = config.allowedMutationIds ?? config.mutationSequence?.pool ?? ALL_MUTATIONS.map((mutation) => mutation.id);
  if (!Array.isArray(supplied)) return [];
  const known = new Set(ALL_MUTATIONS.map((mutation) => mutation.id));
  return [...new Set(supplied)].filter((id) => known.has(id));
}

function createScheduler(seed) {
  const registry = new MutationRegistry();
  registry.registerAll(ALL_MUTATIONS);
  return new MutationScheduler(registry, new MutationCompatibility(), new SeededRandom(seed));
}

export function estimateDrawCount(options = {}) {
  const durationMs = Math.max(0, Number(options.durationSeconds) || 0) * 1000;
  const minMs = Math.max(1000, Number(options.mutationIntervalMinMs) || CHAOS_CONFIG.minMutationIntervalMs);
  const maxMs = Math.max(minMs, Number(options.mutationIntervalMaxMs) || CHAOS_CONFIG.maxMutationIntervalMs);
  return durationMs === 0 ? 0 : Math.max(1, Math.floor(durationMs / ((minMs + maxMs) / 2)));
}

export function planSelectionOrder(options = {}) {
  const pool = normalisePool(options);
  const draws = Math.max(0, Math.floor(Number(options.draws) || 0));
  if (!pool.length || !draws) return [];
  const seed = (Number(options.seed) >>> 0) || 1;
  const difficulty = Number.isFinite(Number(options.difficulty)) ? Number(options.difficulty) : 1;
  const maxActive = Math.max(1, Math.floor(Number(options.maxActiveMutations) || CHAOS_CONFIG.maxActiveMutations));
  const scheduler = createScheduler(seed);
  const activeIds = [];
  const selected = [];
  for (let index = 0; index < draws; index += 1) {
    const mutation = scheduler.pickNext(activeIds, difficulty, pool);
    if (!mutation) break;
    selected.push(mutation.id);
    activeIds.push(mutation.id);
    if (activeIds.length >= maxActive) activeIds.shift();
  }
  return selected;
}

export function buildDeterminismFingerprint(config = {}) {
  const pool = normalisePool(config).sort();
  const canonical = [
    'seed:' + ((Number(config.seed) >>> 0) || 1),
    'difficulty:' + (Number(config.difficulty) || 1),
    'pool:' + pool.join('|'),
    'maxActive:' + (Number(config.maxActiveMutations) || CHAOS_CONFIG.maxActiveMutations),
    'duration:' + (Number(config.durationSeconds ?? config.roundDurationSeconds) || 0),
    'minMs:' + (Number(config.mutationIntervalMinMs) || CHAOS_CONFIG.minMutationIntervalMs),
    'maxMs:' + (Number(config.mutationIntervalMaxMs) || CHAOS_CONFIG.maxMutationIntervalMs)
  ].join('::');
  return 'rf-' + hashSeed(canonical).toString(16).padStart(8, '0');
}

export function compareSequences(expected = [], actual = []) {
  const a = Array.isArray(expected) ? expected : [];
  const b = Array.isArray(actual) ? actual : [];
  const length = Math.min(a.length, b.length);
  let firstDivergenceIndex = -1;
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) { firstDivergenceIndex = index; break; }
  }
  if (firstDivergenceIndex === -1 && a.length !== b.length) firstDivergenceIndex = length;
  return { match: firstDivergenceIndex === -1, firstDivergenceIndex, expectedLength: a.length, actualLength: b.length };
}

export function planChallengeTimeline(challenge = {}) {
  const durationSeconds = challenge.durationSeconds ?? challenge.roundDurationSeconds ?? 60;
  return planSelectionOrder({
    seed: challenge.seed,
    difficulty: challenge.difficulty,
    allowedMutationIds: challenge.mutationSequence?.pool ?? challenge.allowedMutationIds,
    maxActiveMutations: challenge.maxActiveMutations,
    draws: estimateDrawCount({ durationSeconds, mutationIntervalMinMs: challenge.mutationIntervalMinMs, mutationIntervalMaxMs: challenge.mutationIntervalMaxMs })
  });
}
