export const moonGravity = {
  id: 'moon-gravity',
  name: 'MOON GRAVITY',
  description: 'Maximum speed reduced. Everything floats.',
  category: 'physics',
  difficulty: 2,
  weight: 1.0,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const player = context.player;
    const body = player.body;
    state.previousMaxVelocity = { x: body.maxVelocity.x, y: body.maxVelocity.y };
    state.previousDrag = body.drag.x;

    if (typeof player.setMaxSpeedModifier === 'function') {
      player.setMaxSpeedModifier('moon-gravity', 260);
    } else {
      body.setMaxVelocity(260);
    }

    if (typeof player.setDragModifier === 'function') {
      player.setDragModifier('moon-gravity', 90);
    } else {
      body.setDrag(90);
    }
  },

  deactivate(context, state) {
    const player = context.player;
    const body = player.body;

    if (typeof player.clearMaxSpeedModifier === 'function') {
      player.clearMaxSpeedModifier('moon-gravity');
    } else {
      body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    }

    if (typeof player.clearDragModifier === 'function') {
      player.clearDragModifier('moon-gravity');
    } else {
      body.setDrag(state.previousDrag ?? 820);
    }
  }
};
