export const CHALLENGE_HISTORY_STORAGE_KEY = 'chaos-protocol-challenge-attempts-v1';
export const CHALLENGE_HISTORY_VERSION = 1;
export const MAX_ATTEMPTS_PER_CHALLENGE = 20;
export const MAX_TRACKED_CHALLENGES = 25;

const GRADE_ORDER = Object.freeze(['F', 'D', 'C', 'B', 'A', 'S']);

function createMemoryStorage() {
  const map = new Map();

  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

function resolveStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    const probe = 'chaos-protocol-history-probe';
    globalThis.localStorage.setItem(probe, '1');
    globalThis.localStorage.removeItem(probe);

    return globalThis.localStorage;
  } catch {
    return createMemoryStorage();
  }
}

function toPositiveInteger(value) {
  const candidate = Math.round(Number(value));

  return Number.isFinite(candidate) && candidate > 0 ? candidate : 0;
}

function normaliseAttempt(attempt = {}) {
  return {
    score: toPositiveInteger(attempt.score),
    survivalMs: toPositiveInteger(attempt.survivalMs),
    collisions: toPositiveInteger(attempt.collisions),
    mutationsSurvived: toPositiveInteger(attempt.mutationsSurvived),
    completed: attempt.completed === true,
    grade: GRADE_ORDER.includes(attempt.grade) ? attempt.grade : 'F',
    recordedAt:
      typeof attempt.recordedAt === 'string' && attempt.recordedAt.length > 0
        ? attempt.recordedAt
        : new Date().toISOString()
  };
}

function isBetter(candidate, current) {
  if (!current) {
    return true;
  }

  if (candidate.score !== current.score) {
    return candidate.score > current.score;
  }

  if (candidate.survivalMs !== current.survivalMs) {
    return candidate.survivalMs > current.survivalMs;
  }

  return candidate.collisions < current.collisions;
}

export class ChallengeHistory {
  constructor(storage = null) {
    this.storage = resolveStorage(storage);
    this.state = this.load();
  }

  load() {
    const empty = { version: CHALLENGE_HISTORY_VERSION, challenges: {} };

    try {
      const raw = this.storage.getItem(CHALLENGE_HISTORY_STORAGE_KEY);

      if (!raw) {
        return empty;
      }

      const parsed = JSON.parse(raw);

      if (!parsed || parsed.version !== CHALLENGE_HISTORY_VERSION) {
        return empty;
      }

      const challenges = {};

      for (const [challengeId, attempts] of Object.entries(parsed.challenges ?? {})) {
        if (typeof challengeId !== 'string' || !Array.isArray(attempts)) {
          continue;
        }

        challenges[challengeId] = attempts
          .slice(0, MAX_ATTEMPTS_PER_CHALLENGE)
          .map((attempt) => normaliseAttempt(attempt));
      }

      return { version: CHALLENGE_HISTORY_VERSION, challenges };
    } catch {
      return empty;
    }
  }

  save() {
    try {
      this.storage.setItem(CHALLENGE_HISTORY_STORAGE_KEY, JSON.stringify(this.state));

      return true;
    } catch {
      return false;
    }
  }

  trimChallenges() {
    const ids = Object.keys(this.state.challenges);

    if (ids.length <= MAX_TRACKED_CHALLENGES) {
      return;
    }

    const sorted = ids.sort((first, second) => {
      const firstTime = this.state.challenges[first].at(-1)?.recordedAt ?? '';
      const secondTime = this.state.challenges[second].at(-1)?.recordedAt ?? '';

      return firstTime < secondTime ? -1 : 1;
    });

    for (const id of sorted.slice(0, ids.length - MAX_TRACKED_CHALLENGES)) {
      delete this.state.challenges[id];
    }
  }

  recordAttempt(challengeId, attempt) {
    if (typeof challengeId !== 'string' || challengeId.length === 0) {
      return null;
    }

    const entry = normaliseAttempt(attempt);
    const attempts = this.state.challenges[challengeId] ?? [];

    attempts.push(entry);

    this.state.challenges[challengeId] = attempts.slice(-MAX_ATTEMPTS_PER_CHALLENGE);

    this.trimChallenges();
    this.save();

    return entry;
  }

  getAttempts(challengeId) {
    return (this.state.challenges[challengeId] ?? []).map((attempt) => ({ ...attempt }));
  }

  getAttemptCount(challengeId) {
    return this.state.challenges[challengeId]?.length ?? 0;
  }

  getBestAttempt(challengeId) {
    let best = null;

    for (const attempt of this.state.challenges[challengeId] ?? []) {
      if (isBetter(attempt, best)) {
        best = attempt;
      }
    }

    return best ? { ...best } : null;
  }

  getRankedAttempts(challengeId) {
    return this.getAttempts(challengeId).sort((first, second) => {
      if (isBetter(first, second)) return -1;
      if (isBetter(second, first)) return 1;
      return 0;
    });
  }

  getComparison(challengeId) {
    const rawAttempts = this.state.challenges[challengeId] ?? [];
    const latestIndex = rawAttempts.length - 1;
    let bestIndex = -1;
    let bestEntry = null;

    rawAttempts.forEach((attempt, index) => {
      if (isBetter(attempt, bestEntry)) {
        bestEntry = attempt;
        bestIndex = index;
      }
    });

    const best = bestEntry ? { ...bestEntry } : null;
    const latest = latestIndex >= 0 ? { ...rawAttempts[latestIndex] } : null;

    return {
      challengeId,
      scope: 'local-device',
      attemptCount: rawAttempts.length,
      best,
      latest,
      latestIsBest: Boolean(best && latest && bestIndex === latestIndex),
      scoreGapToBest: best && latest ? best.score - latest.score : 0
    };
  }

  clearChallenge(challengeId) {
    delete this.state.challenges[challengeId];
    this.save();

    return this;
  }

  clearAll() {
    this.state = { version: CHALLENGE_HISTORY_VERSION, challenges: {} };
    this.save();

    return this;
  }
}
