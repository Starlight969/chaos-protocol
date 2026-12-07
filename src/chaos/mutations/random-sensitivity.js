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
    const body = context.player.body;
    const random = context.chaosRandom;

    state.previousMaxVelocity = {
      x: body.maxVelocity.x,
      y: body.maxVelocity.y
    };
    state.previousAcceleration = context.inputManager.accelerationOverride ?? null;

    const factor = random.between(0.45, 1.65);

    context.inputManager.accelerationOverride = Math.round(1050 * factor);
    body.setMaxVelocity(Math.round(310 * factor));
  },

  deactivate(context, state) {
    const body = context.player.body;

    body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    context.inputManager.accelerationOverride = state.previousAcceleration ?? null;
  }
};