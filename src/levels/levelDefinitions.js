import { MAX_CLASSIC_LEVEL } from '../config/constants.js';

export const CLASSIC_LEVELS = Object.freeze([
  {
    id: 1,
    name: 'THE BEGINNING',
    description: 'Learn the arena. Nothing is lying to you yet.',
    objective: 'Survive 45 seconds.',
    difficulty: 1,
    durationSeconds: 45,
    accent: '#22d3ee'
  },
  {
    id: 2,
    name: 'MIRROR WORLD',
    description: 'Your movement will be turned against you.',
    objective: 'Survive 50 seconds with inverted control.',
    difficulty: 2,
    durationSeconds: 50,
    accent: '#22d3ee'
  },
  {
    id: 3,
    name: 'KEYBOARD CHAOS',
    description: 'The keys stop meaning what they used to mean.',
    objective: 'Survive 55 seconds through remapped controls.',
    difficulty: 3,
    durationSeconds: 55,
    accent: '#8b5cf6'
  },
  {
    id: 4,
    name: 'GRAVITY SHIFT',
    description: 'The arena starts pulling in directions you did not choose.',
    objective: 'Survive 60 seconds of shifting force.',
    difficulty: 4,
    durationSeconds: 60,
    accent: '#8b5cf6'
  },
  {
    id: 5,
    name: 'SPIN CYCLE',
    description: 'The arena itself refuses to stay still.',
    objective: 'Survive 60 seconds while the world rotates.',
    difficulty: 5,
    durationSeconds: 60,
    accent: '#8b5cf6'
  },
  {
    id: 6,
    name: 'BLIND SPOT',
    description: 'You will be asked to survive what you cannot see.',
    objective: 'Survive 60 seconds with restricted vision.',
    difficulty: 6,
    durationSeconds: 60,
    accent: '#ff416c'
  },
  {
    id: 7,
    name: 'DOUBLE TROUBLE',
    description: 'Copies of you appear. Only one of them is real.',
    objective: 'Survive 65 seconds among decoys.',
    difficulty: 7,
    durationSeconds: 65,
    accent: '#ff416c'
  },
  {
    id: 8,
    name: 'TIME WARP',
    description: 'Speed and timing stop behaving consistently.',
    objective: 'Survive 70 seconds of altered time.',
    difficulty: 8,
    durationSeconds: 70,
    accent: '#ff416c'
  },
  {
    id: 9,
    name: 'CONTROL ROULETTE',
    description: 'Everything you have already learned, recombined.',
    objective: 'Survive 75 seconds of mixed mutations.',
    difficulty: 9,
    durationSeconds: 75,
    accent: '#ff416c'
  },
  {
    id: 10,
    name: 'TOTAL CHAOS',
    description: 'Multiple rules break at once. Adapt or end.',
    objective: 'Survive 90 seconds of simultaneous mutation.',
    difficulty: 10,
    durationSeconds: 90,
    accent: '#ff416c'
  }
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
