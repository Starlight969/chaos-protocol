export const randomSensitivity = {
  id: 'random-sensitivity',
  name: 'RANDOM SENSITIVITY',
  description: 'Your movement speed shifts unpredictably.',
  category: 'control',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const player = context.player;
    const body = player.body;
    const random = context.chaosRandom;

    state.previousMaxVelocity = {
      x: body.maxVelocity.x,
      y: body.maxVelocity.y
    };
    state.previousAcceleration = context.inputManager.accelerationOverride ?? null;

    const factor = random.between(0.45, 1.65);
    const nextAccel = Math.round(1050 * factor);
    const nextMaxSpeed = Math.round(310 * factor);

    if (typeof context.inputManager.setAccelerationModifier === 'function') {
      context.inputManager.setAccelerationModifier('random-sensitivity', nextAccel);
    } else {
      context.inputManager.accelerationOverride = nextAccel;
    }

    if (typeof player.setMaxSpeedModifier === 'function') {
      player.setMaxSpeedModifier('random-sensitivity', nextMaxSpeed);
    } else {
      body.setMaxVelocity(nextMaxSpeed);
    }
  },

  deactivate(context, state) {
    const player = context.player;
    const body = player.body;

    if (typeof player.clearMaxSpeedModifier === 'function') {
      player.clearMaxSpeedModifier('random-sensitivity');
    } else {
      body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    }

    if (typeof context.inputManager.clearAccelerationModifier === 'function') {
      context.inputManager.clearAccelerationModifier('random-sensitivity');
    } else {
      context.inputManager.accelerationOverride = state.previousAcceleration ?? null;
    }
  }
};