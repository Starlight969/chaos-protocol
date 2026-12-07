import { MAX_CLASSIC_LEVEL } from '../config/constants.js';

const CONTROL_FOUNDATIONS = Object.freeze([
  'mirror-mode',
  'random-sensitivity',
  'sticky-controls'
]);

const MIRROR_WORLD = Object.freeze([
  'inverted-universe',
  'mirror-mode',
  'control-swap',
  'alternating-controls'
]);

const KEYBOARD_CHAOS = Object.freeze([
  'keyboard-roulette',
  'control-swap',
  'diagonal-only',
  'delayed-input',
  'echo-input'
]);

const GRAVITY_SHIFT = Object.freeze([
  'moon-gravity',
  'reverse-gravity',
  'zero-gravity',
  'black-hole',
  'magnetic-attraction',
  'magnetic-repulsion'
]);

const SPIN_CYCLE = Object.freeze([
  'rotating-arena',
  'camera-zoom',
  'moving-walls',
  'moving-obstacles',
  'pinball-physics'
]);

const BLIND_SPOT = Object.freeze([
  'spotlight',
  'temporary-blackout',
  'glitch-vision',
  'pixelation',
  'screen-inversion',
  'rgb-distortion'
]);

const DOUBLE_TROUBLE = Object.freeze([
  'phantom-players',
  'double-vision',
  'visual-afterimage',
  'delayed-obstacles',
  'deja-vu'
]);

const TIME_WARP = Object.freeze([
  'time-warp',
  'variable-speed',
  'sudden-speed-burst',
  'delayed-input',
  'moving-obstacles'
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
  'fake-countdown',
  'false-victory'
]);

export const CLASSIC_LEVELS = Object.freeze([
  Object.freeze({
    id: 1,
    name: 'THE BEGINNING',
    description: 'Learn the arena while mild control changes test your reactions.',
    objective: 'Survive 45 seconds.',
    difficulty: 1,
    durationSeconds: 45,
    accent: '#22d3ee',
    unlockLevel: 1,
    mutationPool: CONTROL_FOUNDATIONS,
    mutationIntervalMinMs: 11000,
    mutationIntervalMaxMs: 16000,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 2,
    name: 'MIRROR WORLD',
    description: 'Your movement directions are reflected and reversed.',
    objective: 'Survive 50 seconds of inverted control.',
    difficulty: 2,
    durationSeconds: 50,
    accent: '#22d3ee',
    unlockLevel: 2,
    mutationPool: MIRROR_WORLD,
    mutationIntervalMinMs: 9500,
    mutationIntervalMaxMs: 14500,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 3,
    name: 'KEYBOARD CHAOS',
    description: 'Movement keys stop meaning what they used to mean.',
    objective: 'Survive 55 seconds through remapped controls.',
    difficulty: 3,
    durationSeconds: 55,
    accent: '#8b5cf6',
    unlockLevel: 3,
    mutationPool: KEYBOARD_CHAOS,
    mutationIntervalMinMs: 8500,
    mutationIntervalMaxMs: 13500,
    maxActiveMutations: 1
  }),

  Object.freeze({
    id: 4,
    name: 'GRAVITY SHIFT',
    description: 'Forces pull, repel and redirect your momentum.',
    objective: 'Survive 60 seconds of shifting physics.',
    difficulty: 4,
    durationSeconds: 60,
    accent: '#8b5cf6',
    unlockLevel: 4,
    mutationPool: GRAVITY_SHIFT,
    mutationIntervalMinMs: 8000,
    mutationIntervalMaxMs: 12500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 5,
    name: 'SPIN CYCLE',
    description: 'The arena, camera and hazards refuse to stay still.',
    objective: 'Survive 60 seconds while the world rotates.',
    difficulty: 5,
    durationSeconds: 60,
    accent: '#8b5cf6',
    unlockLevel: 5,
    mutationPool: SPIN_CYCLE,
    mutationIntervalMinMs: 7500,
    mutationIntervalMaxMs: 12000,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 6,
    name: 'BLIND SPOT',
    description: 'Visibility becomes unreliable and darkness closes in.',
    objective: 'Survive 60 seconds with restricted vision.',
    difficulty: 6,
    durationSeconds: 60,
    accent: '#ff416c',
    unlockLevel: 6,
    mutationPool: BLIND_SPOT,
    mutationIntervalMinMs: 7000,
    mutationIntervalMaxMs: 11000,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 7,
    name: 'DOUBLE TROUBLE',
    description: 'Copies, trails and delayed images obscure the real threats.',
    objective: 'Survive 65 seconds among decoys.',
    difficulty: 7,
    durationSeconds: 65,
    accent: '#ff416c',
    unlockLevel: 7,
    mutationPool: DOUBLE_TROUBLE,
    mutationIntervalMinMs: 6500,
    mutationIntervalMaxMs: 10500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 8,
    name: 'TIME WARP',
    description: 'Speed, input and timing stop behaving consistently.',
    objective: 'Survive 70 seconds of altered time.',
    difficulty: 8,
    durationSeconds: 70,
    accent: '#ff416c',
    unlockLevel: 8,
    mutationPool: TIME_WARP,
    mutationIntervalMinMs: 6000,
    mutationIntervalMaxMs: 9500,
    maxActiveMutations: 2
  }),

  Object.freeze({
    id: 9,
    name: 'CONTROL ROULETTE',
    description: 'Every control lesson returns in unpredictable combinations.',
    objective: 'Survive 75 seconds of mixed control mutations.',
    difficulty: 9,
    durationSeconds: 75,
    accent: '#ff416c',
    unlockLevel: 9,
    mutationPool: CONTROL_ROULETTE,
    mutationIntervalMinMs: 5500,
    mutationIntervalMaxMs: 9000,
    maxActiveMutations: 3
  }),

  Object.freeze({
    id: 10,
    name: 'TOTAL CHAOS',
    description: 'The full mutation registry is active. Expect nothing.',
    objective: 'Survive 90 seconds of simultaneous mutation.',
    difficulty: 10,
    durationSeconds: 90,
    accent: '#ff416c',
    unlockLevel: 10,
    mutationPool: null,
    mutationIntervalMinMs: 4500,
    mutationIntervalMaxMs: 8000,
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
