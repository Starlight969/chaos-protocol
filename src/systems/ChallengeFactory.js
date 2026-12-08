import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import { MAX_CLASSIC_LEVEL } from '../config/constants.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import { hashSeed, normaliseCustomConfig } from '../modes/ModeRuntime.js';
import { createChallenge } from './ChallengeManager.js';

const DEFAULT_POOL = Object.freeze(ALL_MUTATIONS.slice(0, 12).map((mutation) => mutation.id));

function clamp(value, minimum, maximum, fallback) {
  const candidate = Math.round(Number(value));

  if (!Number.isFinite(candidate)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, candidate));
}

function resolvePool(pool) {
  if (!Array.isArray(pool)) {
    return [...DEFAULT_POOL];
  }

  const unique = [...new Set(pool.filter((id) => typeof id === 'string'))];

  if (unique.length >= 3) {
    return unique;
  }

  const filler = DEFAULT_POOL.filter((id) => !unique.includes(id));

  return [...unique, ...filler].slice(0, Math.max(3, unique.length + 3));
}

export function challengeFromCustomConfig(customConfig, overrides = {}) {
  const custom = normaliseCustomConfig(customConfig);
  const pool = resolvePool(custom.selectedMutationIds);

  return createChallenge({
    seed: custom.seed,
    levelId: clamp(overrides.levelId, 1, MAX_CLASSIC_LEVEL, 1),
    durationSeconds: clamp(custom.durationSeconds, 30, 300, 90),
    difficulty: clamp(3 + custom.maxActiveMutations * 2, 1, 10, 6),
    selectedMutationIds: pool,
    mutationIntervalMinMs: clamp(custom.mutationIntervalMinMs, 2500, 30000, 5000),
    mutationIntervalMaxMs: clamp(custom.mutationIntervalMaxMs, 3000, 45000, 10000),
    maxActiveMutations: Math.min(clamp(custom.maxActiveMutations, 1, 3, 2), pool.length),
    scoringRules: overrides.scoringRules
  });
}

export function challengeFromRunResult(result = {}) {
  if (result.friendChallenge) {
    return createChallenge(result.friendChallenge);
  }

  if (result.customConfig) {
    return challengeFromCustomConfig(result.customConfig, {
      levelId: result.levelId
    });
  }

  const pool = resolvePool(
    Array.isArray(result.mutationPool) && result.mutationPool.length >= 3
      ? result.mutationPool
      : result.activatedMutationIds
  );

  const levelId =
    result.modeId === GAME_MODES.classic || result.modeId === GAME_MODES.friendDuel
      ? clamp(result.levelId, 1, MAX_CLASSIC_LEVEL, 1)
      : 1;

  const durationSeconds = clamp(
    result.targetDurationSeconds ?? Math.round((result.survivalMs ?? 0) / 1000),
    30,
    300,
    90
  );

  return createChallenge({
    seed: hashSeed(
      `CHAOS-PROTOCOL:SHARE:${result.modeId ?? 'classic'}:${levelId}:${durationSeconds}:${pool.join(',')}`
    ),
    levelId,
    durationSeconds,
    difficulty: clamp(result.difficulty ?? result.scoreBreakdown?.difficulty, 1, 10, 6),
    selectedMutationIds: pool,
    mutationIntervalMinMs: 5000,
    mutationIntervalMaxMs: 10000,
    maxActiveMutations: Math.min(3, pool.length)
  });
}

export function describeChallenge(challenge) {
  return [
    ['CHALLENGE ID', challenge.challengeId],
    ['LEVEL', `CLASSIC ${String(challenge.levelId).padStart(2, '0')}`],
    ['DURATION', `${challenge.durationSeconds}s`],
    ['DIFFICULTY', String(challenge.difficulty)],
    ['SEED', String(challenge.seed >>> 0).padStart(10, '0')],
    ['POOL', `${challenge.mutationSequence.pool.length} mutations`],
    [
      'CADENCE',
      `${(challenge.mutationIntervalMinMs / 1000).toFixed(1)}s - ${(
        challenge.mutationIntervalMaxMs / 1000
      ).toFixed(1)}s`
    ],
    ['MAX STACK', String(challenge.maxActiveMutations)]
  ];
}
