import {
  MAX_CLASSIC_LEVEL
} from '../config/constants.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';
import {
  AchievementManager
} from './AchievementManager.js';

const STORAGE_KEY =
  'chaos-protocol-mode-bests-v1';

const ACHIEVEMENT_STORAGE_KEY =
  'chaos-protocol-achievements-v1';

const PROGRESSION_STORAGE_KEY =
  'chaos-protocol-progression-v1';

export const PROGRESSION_STATE_VERSION = 1;

const GRADE_ORDER = Object.freeze([
  'F',
  'D',
  'C',
  'B',
  'A',
  'S'
]);

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function toNumber(value, fallback = 0) {
  const numeric = Number(value);

  return Number.isFinite(numeric)
    ? numeric
    : fallback;
}

function toPositive(value) {
  return Math.max(0, toNumber(value));
}

function toCount(value) {
  return Math.max(
    0,
    Math.floor(toNumber(value))
  );
}

function gradeRank(grade) {
  const index =
    GRADE_ORDER.indexOf(grade);

  return index < 0 ? -1 : index;
}

function betterGrade(
  current,
  candidate
) {
  if (
    gradeRank(candidate) < 0
  ) {
    return current;
  }

  if (
    gradeRank(candidate) >
    gradeRank(current)
  ) {
    return candidate;
  }

  return current;
}

function createEmptyLevelRecord() {
  return {
    attempts: 0,
    completions: 0,
    bestScore: 0,
    bestGrade: null,
    bestSurvivalMs: 0,
    bestAccuracy: 0,
    fewestCollisions: null
  };
}

function createEmptyTotals() {
  return {
    runs: 0,
    completions: 0,
    totalSurvivalMs: 0,
    totalCollisions: 0,
    totalMutationsSurvived: 0,
    totalObstaclesAvoided: 0,
    bestScore: 0,
    bestGrade: null
  };
}

function normaliseLevelRecord(value) {
  const record =
    createEmptyLevelRecord();

  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return record;
  }

  record.attempts = toCount(
    value.attempts
  );

  record.completions = toCount(
    value.completions
  );

  record.bestScore = toCount(
    value.bestScore
  );

  record.bestGrade =
    gradeRank(value.bestGrade) >= 0
      ? value.bestGrade
      : null;

  record.bestSurvivalMs = toPositive(
    value.bestSurvivalMs
  );

  record.bestAccuracy = Math.min(
    1,
    toPositive(value.bestAccuracy)
  );

  record.fewestCollisions =
    value.fewestCollisions === null ||
    value.fewestCollisions === undefined
      ? null
      : toCount(value.fewestCollisions);

  return record;
}

function normaliseTotals(value) {
  const totals = createEmptyTotals();

  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return totals;
  }

  totals.runs = toCount(value.runs);

  totals.completions = toCount(
    value.completions
  );

  totals.totalSurvivalMs = toPositive(
    value.totalSurvivalMs
  );

  totals.totalCollisions = toCount(
    value.totalCollisions
  );

  totals.totalMutationsSurvived =
    toCount(
      value.totalMutationsSurvived
    );

  totals.totalObstaclesAvoided =
    toCount(
      value.totalObstaclesAvoided
    );

  totals.bestScore = toCount(
    value.bestScore
  );

  totals.bestGrade =
    gradeRank(value.bestGrade) >= 0
      ? value.bestGrade
      : null;

  return totals;
}

function readAvoidedCount(result) {
  const fromBreakdown =
    result?.scoreBreakdown?.statistics
      ?.obstaclesAvoided;

  if (
    fromBreakdown !== undefined &&
    fromBreakdown !== null
  ) {
    return toCount(fromBreakdown);
  }

  return toCount(
    result?.obstaclesAvoided
  );
}

function readAccuracy(result) {
  return Math.min(
    1,
    toPositive(
      result?.scoreBreakdown
        ?.performance?.accuracy
    )
  );
}

export class RuntimeState {
  constructor(
    storage = getBrowserStorage()
  ) {
    this.storage = storage;
    this.unlockedLevel = 1;
    this.completedLevels = [];
    this.levelRecords = {};
    this.totals = createEmptyTotals();
    this.lastResult = null;
    this.sessionRuns = 0;
    this.modeBests = {};

    this.achievements =
      new AchievementManager();

    this.lastAchievementResult = null;

    this.loadModeBests();
    this.loadProgression();
    this.loadAchievements();
  }

  isLevelUnlocked(levelId) {
    return (
      Number(levelId) <=
      this.unlockedLevel
    );
  }

  isLevelCompleted(levelId) {
    return this.completedLevels.includes(
      Number(levelId)
    );
  }

  getModeBest(modeId) {
    return (
      this.modeBests[modeId] ?? {
        score: 0,
        survivalMs: 0,
        completed: false
      }
    );
  }

  getModeBests() {
    const output = {};

    for (
      const modeId of
      Object.values(GAME_MODES)
    ) {
      output[modeId] = {
        ...this.getModeBest(modeId)
      };
    }

    return output;
  }

  getLevelRecord(levelId) {
    const key = String(
      toCount(levelId)
    );

    return (
      this.levelRecords[key] ??
      createEmptyLevelRecord()
    );
  }

  getLevelRecords() {
    const output = {};

    for (
      let levelId = 1;
      levelId <= MAX_CLASSIC_LEVEL;
      levelId += 1
    ) {
      output[levelId] = {
        ...this.getLevelRecord(levelId)
      };
    }

    return output;
  }

  hasLevelRecord(levelId) {
    return Boolean(
      this.levelRecords[
        String(toCount(levelId))
      ]
    );
  }

  getCareerTotals() {
    return {
      ...this.totals
    };
  }

  getClassicCompletionCount() {
    return this.completedLevels.length;
  }

  getProgressionSummary() {
    return {
      unlockedLevel:
        this.unlockedLevel,
      completedCount:
        this.getClassicCompletionCount(),
      totalLevels: MAX_CLASSIC_LEVEL,
      runs: this.totals.runs,
      bestScore: this.totals.bestScore,
      bestGrade: this.totals.bestGrade,
      totalSurvivalMs:
        this.totals.totalSurvivalMs
    };
  }

  getAchievements() {
    return this.achievements.getAchievements();
  }

  getAchievementSummary() {
    return {
      unlockedCount:
        this.achievements.getUnlockedCount(),
      totalAchievements:
        this.achievements.getTotalAchievementCount(),
      discoveredMutationCount:
        this.achievements.getDiscoveredMutationCount(),
      totalMutations:
        this.achievements.getTotalMutationCount()
    };
  }

  hasDiscoveredMutation(mutationId) {
    return this.achievements.hasDiscoveredMutation(
      mutationId
    );
  }

  recordRun(result) {
    this.sessionRuns += 1;
    this.lastResult = result;

    const modeId =
      result.modeId ?? GAME_MODES.classic;

    const currentBest =
      this.getModeBest(modeId);

    const nextBest = {
      score: Math.max(
        currentBest.score,
        Number(result.score) || 0
      ),
      survivalMs: Math.max(
        currentBest.survivalMs,
        Number(result.survivalMs) || 0
      ),
      completed:
        currentBest.completed ||
        Boolean(result.completed)
    };

    this.modeBests[modeId] = nextBest;
    this.saveModeBests();

    this.updateTotals(result);

    this.lastAchievementResult =
      this.achievements.evaluateRun(
        result
      );

    this.saveAchievements();

    if (
      modeId === GAME_MODES.classic
    ) {
      this.updateLevelRecord(result);
    }

    if (
      modeId !== GAME_MODES.classic ||
      !result.completed
    ) {
      this.saveProgression();

      return this;
    }

    const levelId =
      Number(result.levelId) || 1;

    if (
      !this.completedLevels.includes(
        levelId
      )
    ) {
      this.completedLevels.push(levelId);

      this.completedLevels.sort(
        (a, b) => a - b
      );
    }

    this.unlockedLevel = Math.min(
      MAX_CLASSIC_LEVEL,
      Math.max(
        this.unlockedLevel,
        levelId + 1
      )
    );

    this.saveProgression();

    return this;
  }

  updateTotals(result) {
    this.totals.runs += 1;

    if (result.completed) {
      this.totals.completions += 1;
    }

    this.totals.totalSurvivalMs +=
      toPositive(result.survivalMs);

    this.totals.totalCollisions +=
      toCount(result.collisions);

    this.totals.totalMutationsSurvived +=
      toCount(result.mutationsSurvived);

    this.totals.totalObstaclesAvoided +=
      readAvoidedCount(result);

    this.totals.bestScore = Math.max(
      this.totals.bestScore,
      toCount(result.score)
    );

    this.totals.bestGrade =
      betterGrade(
        this.totals.bestGrade,
        result.grade
      );

    return this;
  }

  updateLevelRecord(result) {
    const levelId = toCount(
      result.levelId
    );

    if (levelId < 1) {
      return this;
    }

    const key = String(levelId);

    const record =
      this.levelRecords[key] ??
      createEmptyLevelRecord();

    record.attempts += 1;

    if (result.completed) {
      record.completions += 1;
    }

    record.bestScore = Math.max(
      record.bestScore,
      toCount(result.score)
    );

    record.bestGrade = betterGrade(
      record.bestGrade,
      result.grade
    );

    record.bestSurvivalMs = Math.max(
      record.bestSurvivalMs,
      toPositive(result.survivalMs)
    );

    record.bestAccuracy = Math.max(
      record.bestAccuracy,
      readAccuracy(result)
    );

    const collisions = toCount(
      result.collisions
    );

    record.fewestCollisions =
      record.fewestCollisions === null
        ? collisions
        : Math.min(
            record.fewestCollisions,
            collisions
          );

    this.levelRecords[key] = record;

    return this;
  }

  resetProgress() {
    this.unlockedLevel = 1;
    this.completedLevels = [];
    this.levelRecords = {};
    this.totals = createEmptyTotals();
    this.lastResult = null;
    this.modeBests = {};
    this.lastAchievementResult = null;

    this.achievements.reset();

    this.saveModeBests();
    this.saveProgression();
    this.saveAchievements();

    return this;
  }

  loadModeBests() {
    if (!this.storage) {
      return;
    }

    try {
      const raw =
        this.storage.getItem(
          STORAGE_KEY
        );

      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw);

      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed)
      ) {
        const cleaned = {};

        for (const [modeId, entry] of Object.entries(parsed)) {
          if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            continue;
          }

          cleaned[modeId] = {
            score: toCount(entry.score),
            survivalMs: toPositive(entry.survivalMs),
            completed: entry.completed === true
          };
        }

        this.modeBests = cleaned;
      }
    } catch {
      this.modeBests = {};
    }
  }

  saveModeBests() {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.setItem(
        STORAGE_KEY,
        JSON.stringify(this.modeBests)
      );
    } catch {
      // Storage unavailable or full.
    }
  }

  loadProgression() {
    if (!this.storage) {
      return;
    }

    try {
      const raw =
        this.storage.getItem(
          PROGRESSION_STORAGE_KEY
        );

      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw);

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
      ) {
        return;
      }

      this.completedLevels = Array.isArray(
        parsed.completedLevels
      )
        ? [
            ...new Set(
              parsed.completedLevels
                .map((value) =>
                  toCount(value)
                )
                .filter(
                  (value) =>
                    value >= 1 &&
                    value <=
                      MAX_CLASSIC_LEVEL
                )
            )
          ].sort((a, b) => a - b)
        : [];

      this.unlockedLevel = Math.min(
        MAX_CLASSIC_LEVEL,
        Math.max(
          1,
          toCount(parsed.unlockedLevel) ||
            1
        )
      );

      this.levelRecords = {};

      const storedRecords =
        parsed.levelRecords &&
        typeof parsed.levelRecords ===
          'object' &&
        !Array.isArray(
          parsed.levelRecords
        )
          ? parsed.levelRecords
          : {};

      for (
        const [key, value] of
        Object.entries(storedRecords)
      ) {
        const levelId = toCount(key);

        if (
          levelId < 1 ||
          levelId > MAX_CLASSIC_LEVEL
        ) {
          continue;
        }

        this.levelRecords[
          String(levelId)
        ] = normaliseLevelRecord(value);
      }

      this.totals = normaliseTotals(
        parsed.totals
      );
    } catch {
      this.unlockedLevel = 1;
      this.completedLevels = [];
      this.levelRecords = {};
      this.totals = createEmptyTotals();
    }
  }

  saveProgression() {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.setItem(
        PROGRESSION_STORAGE_KEY,
        JSON.stringify({
          version:
            PROGRESSION_STATE_VERSION,
          unlockedLevel:
            this.unlockedLevel,
          completedLevels:
            this.completedLevels,
          levelRecords:
            this.levelRecords,
          totals: this.totals
        })
      );
    } catch {
      // Storage unavailable or full.
    }
  }

  loadAchievements() {
    if (!this.storage) {
      return;
    }

    try {
      const raw =
        this.storage.getItem(
          ACHIEVEMENT_STORAGE_KEY
        );

      if (!raw) {
        return;
      }

      this.achievements.hydrate(raw);
    } catch {
      this.achievements.reset();
    }
  }

  saveAchievements() {
    if (!this.storage) {
      return;
    }

    try {
      this.storage.setItem(
        ACHIEVEMENT_STORAGE_KEY,
        JSON.stringify(
          this.achievements.serialize()
        )
      );
    } catch {
      // Storage unavailable or full.
    }
  }
}
