import { MutationCompatibility } from '../chaos/MutationCompatibility.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';

export const CUSTOM_DURATION_OPTIONS = Object.freeze([
  60,
  90,
  120
]);

export const CUSTOM_STACK_OPTIONS = Object.freeze([
  1,
  2,
  3
]);

export const CUSTOM_CADENCE_OPTIONS = Object.freeze([
  Object.freeze({
    id: 'steady',
    name: 'STEADY',
    minMs: 8000,
    maxMs: 13000
  }),
  Object.freeze({
    id: 'rapid',
    name: 'RAPID',
    minMs: 5000,
    maxMs: 8500
  }),
  Object.freeze({
    id: 'extreme',
    name: 'EXTREME',
    minMs: 3500,
    maxMs: 6000
  })
]);

export const DEFAULT_CUSTOM_MUTATIONS = Object.freeze([
  'mirror-mode',
  'ice-age',
  'rgb-distortion',
  'moving-obstacles',
  'deja-vu'
]);

const MUTATION_IDS = new Set(
  ALL_MUTATIONS.map((mutation) => mutation.id)
);

export function getUtcDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function hashSeed(value) {
  const text = String(value);
  let hash = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0 || 1;
}

export function createDailyChallenge(date = new Date()) {
  const dateKey = getUtcDateKey(date);

  return Object.freeze({
    dateKey,
    seed: hashSeed(`CHAOS-PROTOCOL:${dateKey}`),
    durationSeconds: 90,
    difficulty: 8,
    mutationIntervalMinMs: 5000,
    mutationIntervalMaxMs: 9000,
    maxActiveMutations: 3
  });
}

export function getCadenceConfig(cadenceId) {
  return (
    CUSTOM_CADENCE_OPTIONS.find(
      (option) => option.id === cadenceId
    ) ?? CUSTOM_CADENCE_OPTIONS[0]
  );
}

export function normaliseCustomConfig(config = {}) {
  const selectedMutationIds = [
    ...new Set(
      (
        Array.isArray(config.selectedMutationIds)
          ? config.selectedMutationIds
          : DEFAULT_CUSTOM_MUTATIONS
      ).filter((id) => MUTATION_IDS.has(id))
    )
  ];

  const durationSeconds =
    CUSTOM_DURATION_OPTIONS.includes(
      Number(config.durationSeconds)
    )
      ? Number(config.durationSeconds)
      : CUSTOM_DURATION_OPTIONS[1];

  const maxActiveMutations =
    CUSTOM_STACK_OPTIONS.includes(
      Number(config.maxActiveMutations)
    )
      ? Number(config.maxActiveMutations)
      : 2;

  const cadence = getCadenceConfig(
    config.cadenceId
  );

  const resolvedSelectedIds =
    selectedMutationIds.length > 0
      ? selectedMutationIds
      : [...DEFAULT_CUSTOM_MUTATIONS];

  return {
    selectedMutationIds: resolvedSelectedIds,
    durationSeconds,
    maxActiveMutations,
    cadenceId: cadence.id,
    mutationIntervalMinMs: cadence.minMs,
    mutationIntervalMaxMs: cadence.maxMs,
    seed:
      Number.isFinite(config.seed) &&
      Number(config.seed) > 0
        ? Number(config.seed) >>> 0
        : hashSeed(
            [
              resolvedSelectedIds.join(','),
              durationSeconds,
              maxActiveMutations,
              cadence.id
            ].join(':')
          )
  };
}

export function hasCompatibleStack(
  mutationIds,
  requestedSize,
  compatibility = new MutationCompatibility()
) {
  const uniqueIds = [
    ...new Set(mutationIds)
  ].filter((id) => MUTATION_IDS.has(id));

  const size = Math.max(
    1,
    Math.min(
      Number(requestedSize) || 1,
      uniqueIds.length
    )
  );

  function search(startIndex, chosen) {
    if (chosen.length >= size) {
      return true;
    }

    for (
      let index = startIndex;
      index < uniqueIds.length;
      index += 1
    ) {
      const candidate = uniqueIds[index];

      const compatible = chosen.every(
        (activeId) =>
          compatibility.areCompatible(
            candidate,
            activeId
          )
      );

      if (
        compatible &&
        search(index + 1, [
          ...chosen,
          candidate
        ])
      ) {
        return true;
      }
    }

    return false;
  }

  return search(0, []);
}

export function validateCustomConfig(config) {
  const normalised = normaliseCustomConfig(
    config
  );

  const errors = [];

  if (
    normalised.selectedMutationIds.length < 3
  ) {
    errors.push(
      'Select at least three mutations.'
    );
  }

  if (
    !hasCompatibleStack(
      normalised.selectedMutationIds,
      normalised.maxActiveMutations
    )
  ) {
    errors.push(
      `The selected pool cannot form a compatible stack of ${normalised.maxActiveMutations}.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    config: normalised
  };
}

export function getEndlessPhase(
  elapsedMs
) {
  const phase =
    1 +
    Math.floor(
      Math.max(0, elapsedMs) / 30000
    );

  const difficulty = Math.min(
    10,
    1 + phase
  );

  const maxActiveMutations = Math.min(
    3,
    1 + Math.floor((phase - 1) / 2)
  );

  const mutationIntervalMinMs = Math.max(
    3500,
    8500 - (phase - 1) * 650
  );

  const mutationIntervalMaxMs = Math.max(
    mutationIntervalMinMs + 1800,
    13500 - (phase - 1) * 850
  );

  return {
    phase,
    difficulty,
    maxActiveMutations,
    mutationIntervalMinMs,
    mutationIntervalMaxMs
  };
}
