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

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export class RuntimeState {
  constructor(
    storage = getBrowserStorage()
  ) {
    this.storage = storage;
    this.unlockedLevel = 1;
    this.completedLevels = [];
    this.lastResult = null;
    this.sessionRuns = 0;
    this.modeBests = {};

    this.achievements =
      new AchievementManager();

    this.lastAchievementResult = null;

    this.loadModeBests();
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

    this.lastAchievementResult =
      this.achievements.evaluateRun(
        result
      );

    this.saveAchievements();

    if (
      modeId !== GAME_MODES.classic ||
      !result.completed
    ) {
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

    return this;
  }

  resetProgress() {
    this.unlockedLevel = 1;
    this.completedLevels = [];
    this.lastResult = null;
    this.modeBests = {};
    this.lastAchievementResult = null;

    this.achievements.reset();

    this.saveModeBests();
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
        this.modeBests = parsed;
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
