export const iceAge = {
  id: 'ice-age',
  name: 'ICE AGE',
  description: 'Friction disappears. Momentum carries you.',
  category: 'physics',
  difficulty: 3,
  weight: 1.1,
  durationMs: 11000,
  maxDifficulty: 10,

  activate(context, state) {
    const player = context.player;
    const body = player.body;
    state.previousDrag = body.drag.x;
    if (typeof player.setDragModifier === 'function') {
      player.setDragModifier('ice-age', 18);
    } else {
      body.setDrag(18);
    }
  },

  deactivate(context, state) {
    const player = context.player;
    if (typeof player.clearDragModifier === 'function') {
      player.clearDragModifier('ice-age');
    } else {
      player.body.setDrag(state.previousDrag ?? 820);
    }
  }
};
