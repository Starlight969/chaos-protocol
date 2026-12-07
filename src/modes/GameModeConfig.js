export const GAME_MODES = Object.freeze({
  classic: 'classic',
  endless: 'endless',
  custom: 'custom',
  daily: 'daily',
  survival: 'survival',
  roulette: 'roulette',
  boss: 'boss',
  friendDuel: 'friend-duel'
});

export const GAME_MODE_CONFIGS = Object.freeze({
  [GAME_MODES.classic]: Object.freeze({
    id: GAME_MODES.classic,
    name: 'CLASSIC',
    available: true,
    description:
      'Ten structured levels with progressive mutation rules.',
    durationType: 'level',
    winCondition: 'survive-timer',
    seedType: 'level',
    mutationIntervalMinMs: 7000,
    mutationIntervalMaxMs: 15000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.endless]: Object.freeze({
    id: GAME_MODES.endless,
    name: 'ENDLESS CHAOS',
    available: true,
    description:
      'No timer limit. Difficulty rises every 30 seconds.',
    durationType: 'endless',
    winCondition: 'high-score',
    seedType: 'run',
    mutationIntervalMinMs: 8500,
    mutationIntervalMaxMs: 13500,
    maxActiveMutations: 3
  }),

  [GAME_MODES.custom]: Object.freeze({
    id: GAME_MODES.custom,
    name: 'CUSTOM CHAOS',
    available: true,
    description:
      'Choose mutation pools, cadence, duration and stacking.',
    durationType: 'custom',
    winCondition: 'survive-timer',
    seedType: 'custom',
    mutationIntervalMinMs: 8000,
    mutationIntervalMaxMs: 13000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.daily]: Object.freeze({
    id: GAME_MODES.daily,
    name: 'DAILY DISASTER',
    available: true,
    description:
      'A shared 90-second challenge seeded by the UTC date.',
    durationType: 'fixed',
    durationSeconds: 90,
    winCondition: 'survive-timer',
    seedType: 'utc-date',
    mutationIntervalMinMs: 5000,
    mutationIntervalMaxMs: 9000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.survival]: Object.freeze({
    id: GAME_MODES.survival,
    name: 'SURVIVAL',
    available: false,
    description:
      'Increasing hazard waves and limited integrity.',
    durationType: 'endless',
    winCondition: 'waves',
    seedType: 'run',
    mutationIntervalMinMs: 6000,
    mutationIntervalMaxMs: 13000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.roulette]: Object.freeze({
    id: GAME_MODES.roulette,
    name: 'MUTATION ROULETTE',
    available: false,
    description:
      'Rapid mutations with short recovery windows.',
    durationType: 'fixed',
    durationSeconds: 90,
    winCondition: 'survive-timer',
    seedType: 'run',
    mutationIntervalMinMs: 3500,
    mutationIntervalMaxMs: 7000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.boss]: Object.freeze({
    id: GAME_MODES.boss,
    name: 'BOSS MODE',
    available: false,
    description:
      'Hand-built high-difficulty mutation combinations.',
    durationType: 'fixed',
    durationSeconds: 120,
    winCondition: 'survive-timer',
    seedType: 'run',
    mutationIntervalMinMs: 4500,
    mutationIntervalMaxMs: 9000,
    maxActiveMutations: 3
  }),

  [GAME_MODES.friendDuel]: Object.freeze({
    id: GAME_MODES.friendDuel,
    name: 'FRIEND DUEL',
    available: false,
    description:
      'Play the same URL-encoded challenge as a friend.',
    durationType: 'challenge',
    winCondition: 'score-comparison',
    seedType: 'challenge',
    mutationIntervalMinMs: 5000,
    mutationIntervalMaxMs: 12000,
    maxActiveMutations: 3
  })
});

export function getGameModeConfig(
  modeId = GAME_MODES.classic
) {
  return (
    GAME_MODE_CONFIGS[modeId] ??
    GAME_MODE_CONFIGS[GAME_MODES.classic]
  );
}

export function isGameModeAvailable(modeId) {
  return getGameModeConfig(modeId).available;
}

export function getAvailableGameModes() {
  return Object.values(
    GAME_MODE_CONFIGS
  ).filter((mode) => mode.available);
}
