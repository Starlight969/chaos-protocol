export const movementMomentum = {
  id: 'movement-momentum',
  name: 'MOVEMENT MOMENTUM',
  description: 'Acceleration increases but stopping becomes harder.',
  category: 'control',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const body = context.player.body;

    state.previousDrag = body.drag.x;
    state.previousAcceleration = context.inputManager.accelerationOverride;

    body.setDrag(180);
    context.inputManager.accelerationOverride = 1320;
  },

  deactivate(context, state) {
    context.player.body.setDrag(state.previousDrag ?? 820);
    context.inputManager.accelerationOverride = state.previousAcceleration ?? null;
  }
};