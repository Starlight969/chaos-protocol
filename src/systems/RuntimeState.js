import { MAX_CLASSIC_LEVEL } from '../config/constants.js';

export class RuntimeState {
  constructor() {
    this.unlockedLevel = 1;
    this.completedLevels = [];
    this.lastResult = null;
    this.sessionRuns = 0;
  }

  isLevelUnlocked(levelId) {
    return Number(levelId) <= this.unlockedLevel;
  }

  isLevelCompleted(levelId) {
    return this.completedLevels.includes(Number(levelId));
  }

  recordRun(result) {
    this.sessionRuns += 1;
    this.lastResult = result;

    if (!result.completed) {
      return this;
    }

    const levelId = Number(result.levelId) || 1;

    if (!this.completedLevels.includes(levelId)) {
      this.completedLevels.push(levelId);
      this.completedLevels.sort((left, right) => left - right);
    }

    this.unlockedLevel = Math.min(
      MAX_CLASSIC_LEVEL,
      Math.max(this.unlockedLevel, levelId + 1)
    );

    return this;
  }
}
