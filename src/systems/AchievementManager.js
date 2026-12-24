import {
  ALL_MUTATIONS
} from '../chaos/mutations/index.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';

export const ACHIEVEMENT_STATE_VERSION = 1;

export const ACHIEVEMENT_IDS =
  Object.freeze({
    unbreakable: 'unbreakable',
    adaptationMaster:
      'adaptation-master',
    chaosSurvivor:
      'chaos-survivor',
    untouchable: 'untouchable',
    glitchHunter: 'glitch-hunter'
  });

export const ACHIEVEMENT_DEFINITIONS =
  Object.freeze([
    Object.freeze({
      id: ACHIEVEMENT_IDS.unbreakable,
      name: 'UNBREAKABLE',
      description:
        'Survive for at least 60 seconds in a single run.',
      requirement:
        'SURVIVE 60 SECONDS',
      target: 60000,
      unit: 'milliseconds'
    }),

    Object.freeze({
      id:
        ACHIEVEMENT_IDS
          .adaptationMaster,
      name: 'ADAPTATION MASTER',
      description:
        'Survive five mutations in a single run.',
      requirement:
        'SURVIVE 5 MUTATIONS',
      target: 5,
      unit: 'mutations'
    }),

    Object.freeze({
      id:
        ACHIEVEMENT_IDS
          .chaosSurvivor,
      name: 'CHAOS SURVIVOR',
      description:
        'Complete Classic Level 10: Total Chaos.',
      requirement:
        'COMPLETE TOTAL CHAOS',
      target: 1,
      unit: 'completion'
    }),

    Object.freeze({
      id: ACHIEVEMENT_IDS.untouchable,
      name: 'UNTOUCHABLE',
      description:
        'Complete a timed run without a collision.',
      requirement:
        'COMPLETE WITH 0 COLLISIONS',
      target: 1,
      unit: 'completion'
    }),

    Object.freeze({
      id:
        ACHIEVEMENT_IDS.glitchHunter,
      name: 'GLITCH HUNTER',
      description:
        'Discover every mutation in the library.',
      requirement:
        `DISCOVER ALL ${ALL_MUTATIONS.length} MUTATIONS`,
      target: ALL_MUTATIONS.length,
      unit: 'mutations'
    })
  ]);

const VALID_ACHIEVEMENT_IDS =
  new Set(
    ACHIEVEMENT_DEFINITIONS.map(
      (achievement) => achievement.id
    )
  );

const VALID_MUTATION_IDS =
  new Set(
    ALL_MUTATIONS.map(
      (mutation) => mutation.id
    )
  );

function normaliseNumber(
  value,
  fallback = 0
) {
  const numeric = Number(value);

  return Number.isFinite(numeric)
    ? numeric
    : fallback;
}

function normaliseCount(
  value,
  fallback = 0
) {
  return Math.max(
    0,
    Math.floor(
      normaliseNumber(value, fallback)
    )
  );
}

function normaliseDuration(
  value,
  fallback = 0
) {
  return Math.max(
    0,
    normaliseNumber(value, fallback)
  );
}

function normaliseStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [
    ...new Set(
      value.filter(
        (item) =>
          typeof item === 'string'
      )
    )
  ];
}

function createEmptyMetrics() {
  return {
    bestSurvivalMs: 0,
    bestMutationsSurvived: 0,
    completedTotalChaos: false,
    completedUntouchableRun: false
  };
}

function parseState(state) {
  if (typeof state !== 'string') {
    return state;
  }

  try {
    return JSON.parse(state);
  } catch {
    return {};
  }
}

function collectMutationIds(result = {}) {
  const candidates = [
    result.discoveredMutationIds,
    result.activatedMutationIds,
    result.mutationIds
  ];

  const collected = [];

  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) {
      continue;
    }

    collected.push(...candidate);
  }

  return normaliseStringArray(
    collected
  ).filter(
    (mutationId) =>
      VALID_MUTATION_IDS.has(mutationId)
  );
}

function clampRatio(value) {
  return Math.min(
    1,
    Math.max(0, value)
  );
}

export class AchievementManager {
  constructor(state = {}) {
    this.unlockedIds = new Set();
    this.discoveredMutationIds =
      new Set();

    this.metrics =
      createEmptyMetrics();

    this.hydrate(state);
  }

  hydrate(state = {}) {
    const parsed =
      parseState(state);

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      return this;
    }

    this.unlockedIds =
      new Set(
        normaliseStringArray(
          parsed.unlockedIds
        ).filter(
          (achievementId) =>
            VALID_ACHIEVEMENT_IDS.has(
              achievementId
            )
        )
      );

    this.discoveredMutationIds =
      new Set(
        normaliseStringArray(
          parsed.discoveredMutationIds
        ).filter(
          (mutationId) =>
            VALID_MUTATION_IDS.has(
              mutationId
            )
        )
      );

    const metrics =
      parsed.metrics &&
      typeof parsed.metrics === 'object' &&
      !Array.isArray(parsed.metrics)
        ? parsed.metrics
        : {};

    this.metrics = {
      bestSurvivalMs:
        normaliseDuration(
          metrics.bestSurvivalMs
        ),

      bestMutationsSurvived:
        normaliseCount(
          metrics.bestMutationsSurvived
        ),

      completedTotalChaos:
        Boolean(
          metrics.completedTotalChaos
        ),

      completedUntouchableRun:
        Boolean(
          metrics
            .completedUntouchableRun
        )
    };

    return this;
  }

  reset() {
    this.unlockedIds.clear();
    this.discoveredMutationIds.clear();

    this.metrics =
      createEmptyMetrics();

    return this;
  }

  isUnlocked(achievementId) {
    return this.unlockedIds.has(
      achievementId
    );
  }

  hasDiscoveredMutation(
    mutationId
  ) {
    return (
      VALID_MUTATION_IDS.has(
        mutationId
      ) &&
      this.discoveredMutationIds.has(
        mutationId
      )
    );
  }

  getUnlockedCount() {
    return this.unlockedIds.size;
  }

  getDiscoveredMutationCount() {
    return (
      this.discoveredMutationIds.size
    );
  }

  getTotalAchievementCount() {
    return (
      ACHIEVEMENT_DEFINITIONS.length
    );
  }

  getTotalMutationCount() {
    return VALID_MUTATION_IDS.size;
  }

  recordDiscoveredMutations(
    mutationIds
  ) {
    const newlyDiscovered = [];

    for (
      const mutationId of
      normaliseStringArray(
        mutationIds
      )
    ) {
      if (
        !VALID_MUTATION_IDS.has(
          mutationId
        ) ||
        this.discoveredMutationIds.has(
          mutationId
        )
      ) {
        continue;
      }

      this.discoveredMutationIds.add(
        mutationId
      );

      newlyDiscovered.push(
        mutationId
      );
    }

    return newlyDiscovered;
  }

  updateMetrics(result = {}) {
    const survivalMs =
      normaliseDuration(
        result.survivalMs
      );

    const mutationsSurvived =
      normaliseCount(
        result.mutationsSurvived
      );

    this.metrics.bestSurvivalMs =
      Math.max(
        this.metrics.bestSurvivalMs,
        survivalMs
      );

    this.metrics
      .bestMutationsSurvived =
      Math.max(
        this.metrics
          .bestMutationsSurvived,
        mutationsSurvived
      );

    const completed =
      Boolean(result.completed);

    const collisions =
      normaliseCount(
        result.collisions
      );

    if (
      completed &&
      survivalMs > 0 &&
      collisions === 0
    ) {
      this.metrics
        .completedUntouchableRun =
        true;
    }

    const modeId =
      result.modeId ??
      GAME_MODES.classic;

    const levelId =
      normaliseCount(
        result.levelId
      );

    if (
      modeId === GAME_MODES.classic &&
      completed &&
      levelId === 10
    ) {
      this.metrics
        .completedTotalChaos =
        true;
    }

    return this;
  }

  meetsRequirement(
    achievementId
  ) {
    switch (achievementId) {
      case ACHIEVEMENT_IDS.unbreakable:
        return (
          this.metrics
            .bestSurvivalMs >= 60000
        );

      case ACHIEVEMENT_IDS
        .adaptationMaster:
        return (
          this.metrics
            .bestMutationsSurvived >= 5
        );

      case ACHIEVEMENT_IDS
        .chaosSurvivor:
        return (
          this.metrics
            .completedTotalChaos
        );

      case ACHIEVEMENT_IDS.untouchable:
        return (
          this.metrics
            .completedUntouchableRun
        );

      case ACHIEVEMENT_IDS.glitchHunter:
        return (
          this.discoveredMutationIds
            .size >=
          VALID_MUTATION_IDS.size
        );

      default:
        return false;
    }
  }

  evaluateRun(result = {}) {
    const runMutationIds =
      collectMutationIds(result);

    const newlyDiscoveredMutationIds =
      this.recordDiscoveredMutations(
        runMutationIds
      );

    this.updateMetrics(result);

    const newlyUnlocked = [];

    for (
      const achievement of
      ACHIEVEMENT_DEFINITIONS
    ) {
      if (
        this.unlockedIds.has(
          achievement.id
        ) ||
        !this.meetsRequirement(
          achievement.id
        )
      ) {
        continue;
      }

      this.unlockedIds.add(
        achievement.id
      );

      newlyUnlocked.push(
        achievement
      );
    }

    return {
      newlyUnlocked,
      newlyDiscoveredMutationIds,
      unlockedCount:
        this.getUnlockedCount(),
      totalAchievements:
        this.getTotalAchievementCount(),
      discoveredMutationCount:
        this.getDiscoveredMutationCount(),
      totalMutations:
        this.getTotalMutationCount()
    };
  }

  getProgress(achievementId) {
    const definition =
      ACHIEVEMENT_DEFINITIONS.find(
        (achievement) =>
          achievement.id ===
          achievementId
      );

    if (!definition) {
      return null;
    }

    let current = 0;

    switch (achievementId) {
      case ACHIEVEMENT_IDS.unbreakable:
        current =
          this.metrics.bestSurvivalMs;
        break;

      case ACHIEVEMENT_IDS
        .adaptationMaster:
        current =
          this.metrics
            .bestMutationsSurvived;
        break;

      case ACHIEVEMENT_IDS
        .chaosSurvivor:
        current =
          this.metrics
            .completedTotalChaos
            ? 1
            : 0;
        break;

      case ACHIEVEMENT_IDS.untouchable:
        current =
          this.metrics
            .completedUntouchableRun
            ? 1
            : 0;
        break;

      case ACHIEVEMENT_IDS.glitchHunter:
        current =
          this.discoveredMutationIds
            .size;
        break;

      default:
        current = 0;
    }

    const cappedCurrent =
      Math.min(
        definition.target,
        current
      );

    return {
      current: cappedCurrent,
      target: definition.target,
      ratio:
        definition.target > 0
          ? clampRatio(
              cappedCurrent /
                definition.target
            )
          : 0,
      unit: definition.unit,
      unlocked:
        this.isUnlocked(
          achievementId
        )
    };
  }

  getAchievements() {
    return (
      ACHIEVEMENT_DEFINITIONS.map(
        (definition) => ({
          ...definition,
          progress:
            this.getProgress(
              definition.id
            )
        })
      )
    );
  }

  getUnlockedAchievements() {
    return this.getAchievements().filter(
      (achievement) =>
        achievement.progress.unlocked
    );
  }

  getLockedAchievements() {
    return this.getAchievements().filter(
      (achievement) =>
        !achievement.progress.unlocked
    );
  }

  serialize() {
    return {
      version:
        ACHIEVEMENT_STATE_VERSION,

      unlockedIds:
        ACHIEVEMENT_DEFINITIONS
          .map(
            (achievement) =>
              achievement.id
          )
          .filter(
            (achievementId) =>
              this.unlockedIds.has(
                achievementId
              )
          ),

      discoveredMutationIds:
        ALL_MUTATIONS
          .map(
            (mutation) =>
              mutation.id
          )
          .filter(
            (mutationId) =>
              this.discoveredMutationIds.has(
                mutationId
              )
          ),

      metrics: {
        ...this.metrics
      }
    };
  }

  toJSON() {
    return this.serialize();
  }
}

export function createAchievementManager(
  state = {}
) {
  return new AchievementManager(
    state
  );
}
