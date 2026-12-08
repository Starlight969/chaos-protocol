export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 720;

export const ROUND_DURATION_SECONDS = 60;
export const COUNTDOWN_SECONDS = 3;

export const ARENA_BOUNDS = Object.freeze({
  x: 58,
  y: 96,
  width: 844,
  height: 558
});

export const COLOURS = Object.freeze({
  background: 0x08090d,
  backgroundSecondary: 0x10111a,
  purple: 0x8b5cf6,
  cyan: 0x22d3ee,
  danger: 0xff416c,
  text: 0xf5f5f7,
  muted: 0x85869a,
  grid: 0x1b1d2a,
  panel: 0x151722,
  success: 0x35f2a6,
  warning: 0xfbbf24
});

export const COLOUR_STRINGS = Object.freeze({
  background: '#08090d',
  backgroundSecondary: '#10111a',
  purple: '#8b5cf6',
  cyan: '#22d3ee',
  danger: '#ff416c',
  text: '#f5f5f7',
  muted: '#85869a',
  grid: '#1b1d2a',
  success: '#35f2a6',
  warning: '#fbbf24'
});

export const SCENE_KEYS = Object.freeze({
  boot: 'BootScene',
  preload: 'PreloadScene',
  menu: 'HomeScene',
  play: 'MenuScene',
  levelSelect: 'LevelSelectScene',
  customChaos: 'CustomChaosScene',
  achievements: 'AchievementsScene',
  stats: 'StatsScene',
  howToPlay: 'HowToPlayScene',
  friendDuelBriefing: 'FriendDuelBriefingScene',
  share: 'ShareChallengeScene',
  credits: 'CreditsScene',
  settings: 'SettingsScene',
  game: 'GameScene',
  pause: 'PauseScene',
  results: 'ResultsScene'
});

export const MAX_CLASSIC_LEVEL = 10;

export const PLAYER_CONFIG = Object.freeze({
  radius: 18,
  maxIntegrity: 3,
  acceleration: 1050,
  maxSpeed: 310,
  drag: 820,
  bounce: 0.18,
  knockback: 420,
  invulnerabilityMs: 1050,
  arenaPadding: 24,
  pointerThreshold: 15
});

export const SCORE_CONFIG = Object.freeze({
  survivalPerSecond: 100,
  collisionPenalty: 125,
  collisionPenaltyMultiplier: 1,
  mutationSurvivedBonus: 250,
  completionBaseBonus: 1000,
  completionDifficultyBonus: 150
});

export const CHAOS_CONFIG = Object.freeze({
  warningDurationMs: 2200,
  minMutationIntervalMs: 8000,
  maxMutationIntervalMs: 18000,
  maxActiveMutations: 3,
  repeatMultiplier: 0.28,
  minWeight: 0.05,
  historyCapacity: 10
});
