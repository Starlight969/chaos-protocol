import { MAX_CLASSIC_LEVEL } from '../config/constants.js';

const CONTROL_FOUNDATIONS = Object.freeze([
  'mirror-mode',
  'random-sensitivity',
  'sticky-controls',
  'moving-obstacles'
]);

const MIRROR_WORLD = Object.freeze([
  'mirror-mode',
  'inverted-universe',
  'control-swap',
  'alternating-controls',
  'moving-obstacles'
]);

const KEYBOARD_CHAOS = Object.freeze([
  'keyboard-roulette',
  'control-swap',
  'diagonal-only',
  'delayed-input',
  'echo-input',
  'teleport-cursor'
]);

const GRAVITY_SHIFT = Object.freeze([
  'moon-gravity',
  'reverse-gravity',
  'zero-gravity',
  'black-hole',
  'magnetic-attraction',
  'magnetic-repulsion',
  'ice-age'
]);

const SPIN_CYCLE = Object.freeze([
  'rotating-arena',
  'camera-zoom',
  'moving-walls',
  'moving-obstacles',
  'pinball-physics',
  'super-bounce',
  'magnetic-walls'
]);

const BLIND_SPOT = Object.freeze([
  'spotlight',
  'temporary-blackout',
  'glitch-vision',
  'pixelation',
  'screen-inversion',
  'rgb-distortion',
  'safe-zone'
]);

const DOUBLE_TROUBLE = Object.freeze([
  'phantom-players',
  'double-vision',
  'visual-afterimage',
  'delayed-obstacles',
  'deja-vu',
  'dimension-shift',
  'portal-storm'
]);

const TIME_WARP = Object.freeze([
  'time-warp',
  'variable-speed',
  'sudden-speed-burst',
  'delayed-input',
  'moving-obstacles',
  'obstacle-rain',
  'crumbling-floor'
]);

const CONTROL_ROULETTE = Object.freeze([
  'inverted-universe',
  'mirror-mode',
  'keyboard-roulette',
  'echo-input',
  'delayed-input',
  'sticky-controls',
  'diagonal-only',
  'random-sensitivity',
  'movement-momentum',
  'alternating-controls',
  'control-swap',
  'teleport-cursor',
  'moving-obstacles',
  'shifting-boundaries',
  'shrinking-world',
  'fake-countdown',
  'false-victory',
  'rule-debt'
]);

export const CLASSIC_LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: 'THE BEGINNING',
    description: 'Easy warm-up: open center, slow patrol bars and anchored beacons.',
    objective: 'Survive 35 seconds to clear Sector 01.',
    difficulty: 1,
    durationSeconds: 35,
    accent: '#22d3ee',
    unlockLevel: 1,
    mutationPool: CONTROL_FOUNDATIONS,
    mutationIntervalMinMs: 8500,
    mutationIntervalMaxMs: 12000,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 2,
    name: 'MIRROR WORLD',
    description: 'Twin mirrored gates slide past a central divider while directions flip.',
    objective: 'Survive 40 seconds of reflected movement.',
    difficulty: 2,
    durationSeconds: 40,
    accent: '#35f2a6',
    unlockLevel: 2,
    mutationPool: MIRROR_WORLD,
    mutationIntervalMinMs: 7500,
    mutationIntervalMaxMs: 11000,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 3,
    name: 'KEYBOARD CHAOS',
    description: 'Crisscrossing laser lanes sweep the grid as your keys reshuffle.',
    objective: 'Survive 45 seconds through remapped controls.',
    difficulty: 3,
    durationSeconds: 45,
    accent: '#8b5cf6',
    unlockLevel: 3,
    mutationPool: KEYBOARD_CHAOS,
    mutationIntervalMinMs: 7000,
    mutationIntervalMaxMs: 10000,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 4,
    name: 'GRAVITY SHIFT',
    description: 'Orbiting drones circle the core while magnetic and gravity forces stack.',
    objective: 'Survive 50 seconds of shifting physics.',
    difficulty: 4,
    durationSeconds: 50,
    accent: '#6366f1',
    unlockLevel: 4,
    mutationPool: GRAVITY_SHIFT,
    mutationIntervalMinMs: 6500,
    mutationIntervalMaxMs: 9500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 5,
    name: 'SPIN CYCLE',
    description: 'Ricochet strikers and turbine arms spin out of control around you.',
    objective: 'Survive 55 seconds while the arena spins.',
    difficulty: 5,
    durationSeconds: 55,
    accent: '#fbbf24',
    unlockLevel: 5,
    mutationPool: SPIN_CYCLE,
    mutationIntervalMinMs: 6000,
    mutationIntervalMaxMs: 9000,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 6,
    name: 'BLIND SPOT',
    description: 'Stealth sweepers and ambush pillars lurk as the lights fail.',
    objective: 'Survive 55 seconds with failing vision.',
    difficulty: 6,
    durationSeconds: 55,
    accent: '#f97316',
    unlockLevel: 6,
    mutationPool: BLIND_SPOT,
    mutationIntervalMinMs: 5500,
    mutationIntervalMaxMs: 8500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 7,
    name: 'DOUBLE TROUBLE',
    description: 'Counter-rotating twin orbits and echo decoys blur every real threat.',
    objective: 'Survive 60 seconds among illusions.',
    difficulty: 7,
    durationSeconds: 60,
    accent: '#ec4899',
    unlockLevel: 7,
    mutationPool: DOUBLE_TROUBLE,
    mutationIntervalMinMs: 5200,
    mutationIntervalMaxMs: 8000,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 8,
    name: 'TIME WARP',
    description: 'Pendulum clock bars swing on rhythm as time surges and crawls.',
    objective: 'Survive 65 seconds of unstable time.',
    difficulty: 8,
    durationSeconds: 65,
    accent: '#f43f5e',
    unlockLevel: 8,
    mutationPool: TIME_WARP,
    mutationIntervalMinMs: 4800,
    mutationIntervalMaxMs: 7500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 9,
    name: 'CONTROL ROULETTE',
    description: 'Fortress pillars, strikers and orbiters collide under triple mutations.',
    objective: 'Survive 70 seconds of triple-stacked chaos.',
    difficulty: 9,
    durationSeconds: 70,
    accent: '#ff416c',
    unlockLevel: 9,
    mutationPool: CONTROL_ROULETTE,
    mutationIntervalMinMs: 4400,
    mutationIntervalMaxMs: 7000,
    maxActiveMutations: 3
  }),

  Object.freeze({
    id: 10,
    name: 'TOTAL CHAOS',
    description: 'All 50 mutations unlocked against the full orbital & striker gauntlet.',
    objective: 'Survive 80 seconds to conquer CHAOS PROTOCOL.',
    difficulty: 10,
    durationSeconds: 80,
    accent: '#ff1f5a',
    unlockLevel: 10,
    mutationPool: null,
    mutationIntervalMinMs: 3800,
    mutationIntervalMaxMs: 6400,
    maxActiveMutations: 3
  })
]);

export function getClassicLevel(levelId) {
  const numericId = Number(levelId) || 1;

  return (
    CLASSIC_LEVELS.find((level) => level.id === numericId) ??
    CLASSIC_LEVELS[0]
  );
}

export function getNextClassicLevel(levelId) {
  const numericId = Number(levelId) || 1;

  if (numericId >= MAX_CLASSIC_LEVEL) {
    return null;
  }

  return (
    CLASSIC_LEVELS.find((level) => level.id === numericId + 1) ??
    null
  );
}

export function isClassicLevelConfigured(level) {
  if (!level || typeof level !== 'object') {
    return false;
  }

  return (
    Number.isInteger(level.id) &&
    level.id >= 1 &&
    level.id <= MAX_CLASSIC_LEVEL &&
    typeof level.name === 'string' &&
    typeof level.objective === 'string' &&
    Number.isFinite(level.durationSeconds) &&
    Number.isFinite(level.difficulty) &&
    Number.isFinite(level.mutationIntervalMinMs) &&
    Number.isFinite(level.mutationIntervalMaxMs) &&
    Number.isInteger(level.maxActiveMutations) &&
    (
      level.mutationPool === null ||
      (
        Array.isArray(level.mutationPool) &&
        level.mutationPool.length > 0
      )
    )
  );
}
