import {
  ALL_MUTATIONS
} from '../chaos/mutations/index.js';
import {
  CHAOS_CONFIG,
  PLAYER_CONFIG
} from '../config/constants.js';
import {
  SCORE_WEIGHTS
} from '../systems/ScoreManager.js';

export const MUTATION_CATEGORY_GUIDE =
  Object.freeze([
    Object.freeze({
      id: 'control',
      name: 'CONTROL',
      colour: '#22d3ee',
      summary:
        'Rewires how your input reaches the player. Inversion, mirroring, delays and key swaps.'
    }),

    Object.freeze({
      id: 'physics',
      name: 'PHYSICS',
      colour: '#8b5cf6',
      summary:
        'Changes how the player moves once input lands. Gravity, friction, bounce and magnetism.'
    }),

    Object.freeze({
      id: 'visual',
      name: 'VISUAL',
      colour: '#35f2a6',
      summary:
        'Alters what you can see without touching the simulation. Spotlights, glitches, zoom and blackouts.'
    }),

    Object.freeze({
      id: 'environmental',
      name: 'ENVIRONMENTAL',
      colour: '#fbbf24',
      summary:
        'Reshapes the arena itself. Moving walls, rotation, shrinking space and portals.'
    }),

    Object.freeze({
      id: 'deception',
      name: 'DECEPTION',
      colour: '#ff416c',
      summary:
        'Lies to you. Fake countdowns, false victories, replayed moments and timing tricks.'
    })
  ]);

export function getMutationCountByCategory() {
  const counts = {};

  for (
    const category of
    MUTATION_CATEGORY_GUIDE
  ) {
    counts[category.id] = 0;
  }

  for (const mutation of ALL_MUTATIONS) {
    if (
      counts[mutation.category] !==
      undefined
    ) {
      counts[mutation.category] += 1;
    }
  }

  return counts;
}

export const CONTROL_GUIDE =
  Object.freeze([
    Object.freeze({
      input: 'W A S D',
      action: 'Move'
    }),

    Object.freeze({
      input: 'ARROW KEYS',
      action: 'Move'
    }),

    Object.freeze({
      input: 'CLICK / HOLD',
      action: 'Steer toward the pointer'
    }),

    Object.freeze({
      input: 'P / ESC',
      action: 'Pause'
    })
  ]);

export const GAME_LOOP_STEPS =
  Object.freeze([
    'A three second countdown starts the round.',
    'Hazards patrol the arena. Touching one costs integrity.',
    `A yellow warning shows ${(
      CHAOS_CONFIG.warningDurationMs / 1000
    ).toFixed(1)} seconds before a mutation activates.`,
    `Up to ${CHAOS_CONFIG.maxActiveMutations} mutations can stack at once. Adapt or lose integrity.`,
    'Survive the timer to complete the level, or run out of integrity to fail it.'
  ]);

export function getScoringGuide() {
  return [
    {
      id: 'survival',
      name: 'SURVIVAL',
      weight: SCORE_WEIGHTS.survival,
      colour: '#22d3ee',
      summary:
        'Time alive against the target duration.'
    },
    {
      id: 'accuracy',
      name: 'ACCURACY',
      weight: SCORE_WEIGHTS.accuracy,
      colour: '#35f2a6',
      summary:
        'How closely your velocity follows your input.'
    },
    {
      id: 'obstacles',
      name: 'OBSTACLES',
      weight: SCORE_WEIGHTS.obstacles,
      colour: '#8b5cf6',
      summary:
        'Near misses: pass within 34px of a hazard and escape untouched.'
    },
    {
      id: 'adaptation',
      name: 'ADAPTATION',
      weight: SCORE_WEIGHTS.adaptation,
      colour: '#fbbf24',
      summary:
        'Mutations outlasted before they expired.'
    }
  ];
}

export function getPlayerGuide() {
  return {
    integrity: PLAYER_CONFIG.maxIntegrity,
    invulnerabilitySeconds:
      PLAYER_CONFIG.invulnerabilityMs /
      1000,
    maxSpeed: PLAYER_CONFIG.maxSpeed
  };
}
