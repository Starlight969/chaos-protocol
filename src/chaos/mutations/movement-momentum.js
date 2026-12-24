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
    const player = context.player;
    const body = player.body;

    state.previousDrag = body.drag.x;
    state.previousAcceleration = context.inputManager.accelerationOverride;

    if (typeof player.setDragModifier === 'function') {
      player.setDragModifier('movement-momentum', 180);
    } else {
      body.setDrag(180);
    }

    if (typeof context.inputManager.setAccelerationModifier === 'function') {
      context.inputManager.setAccelerationModifier('movement-momentum', 1320);
    } else {
      context.inputManager.accelerationOverride = 1320;
    }
  },

  deactivate(context, state) {
    const player = context.player;

    if (typeof player.clearDragModifier === 'function') {
      player.clearDragModifier('movement-momentum');
    } else {
      player.body.setDrag(state.previousDrag ?? 820);
    }

    if (typeof context.inputManager.clearAccelerationModifier === 'function') {
      context.inputManager.clearAccelerationModifier('movement-momentum');
    } else {
      context.inputManager.accelerationOverride = state.previousAcceleration ?? null;
    }
  }
};