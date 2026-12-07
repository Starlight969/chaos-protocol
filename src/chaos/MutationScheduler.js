import { CHAOS_CONFIG } from '../config/constants.js';

export class MutationScheduler {
  constructor(registry, compatibility, random) {
    this.registry = registry;
    this.compatibility = compatibility;
    this.random = random;
    this.recentIds = [];
  }

  pickNext(activeIds, difficulty = 1, allowedIds = null) {
    const allowedSet = Array.isArray(allowedIds)
      ? new Set(allowedIds)
      : null;

    const candidates = this.registry.getAll().filter((mutation) => {
      if (allowedSet && !allowedSet.has(mutation.id)) {
        return false;
      }

      if (activeIds.includes(mutation.id)) {
        return false;
      }

      if (
        !this.compatibility.filterCompatible(
          mutation.id,
          activeIds
        )
      ) {
        return false;
      }

      if (
        Number.isFinite(mutation.minDifficulty) &&
        mutation.minDifficulty > difficulty
      ) {
        return false;
      }

      if (
        Number.isFinite(mutation.maxDifficulty) &&
        mutation.maxDifficulty < difficulty
      ) {
        return false;
      }

      return true;
    });

    if (!candidates.length) {
      return null;
    }

    const weights = candidates.map((mutation) => {
      let weight = mutation.weight ?? 1;
      const recentIndex = this.recentIds.indexOf(mutation.id);

      if (recentIndex !== -1) {
        const recency = this.recentIds.length - recentIndex;

        weight = Math.max(
          CHAOS_CONFIG.minWeight,
          weight *
            Math.pow(
              CHAOS_CONFIG.repeatMultiplier,
              recency
            )
        );
      }

      return weight;
    });

    const chosen = this.random.weightedPick(
      candidates,
      weights
    );

    if (chosen) {
      this.recentIds.push(chosen.id);

      if (
        this.recentIds.length >
        CHAOS_CONFIG.historyCapacity
      ) {
        this.recentIds.shift();
      }
    }

    return chosen ?? null;
  }

  nextIntervalMs(
    difficulty = 1,
    minOverrideMs = null,
    maxOverrideMs = null
  ) {
    const defaultMin = Math.max(
      4000,
      CHAOS_CONFIG.minMutationIntervalMs -
        difficulty * 600
    );

    const defaultMax = Math.max(
      defaultMin + 2000,
      CHAOS_CONFIG.maxMutationIntervalMs -
        difficulty * 800
    );

    const requestedMin = Number.isFinite(minOverrideMs)
      ? minOverrideMs
      : defaultMin;

    const requestedMax = Number.isFinite(maxOverrideMs)
      ? maxOverrideMs
      : defaultMax;

    const minMs = Math.max(1000, requestedMin);
    const maxMs = Math.max(minMs, requestedMax);

    return this.random.between(minMs, maxMs);
  }

  resetHistory() {
    this.recentIds = [];
  }
}
