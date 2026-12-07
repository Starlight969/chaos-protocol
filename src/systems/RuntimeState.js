import {
  MAX_CLASSIC_LEVEL
} from '../config/constants.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';

const STORAGE_KEY =
  'chaos-protocol-mode-bests-v1';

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

    this.loadModeBests();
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
        (left, right) => left - right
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

  loadModeBests() {
    if (!this.storage) {
      return;
    }

    try {
      const raw =
        this.storage.getItem(STORAGE_KEY);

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
      // Gameplay continues when storage is unavailable.
    }
  }
}
