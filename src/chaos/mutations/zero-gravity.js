export const zeroGravity = {
  id: 'zero-gravity',
  name: 'ZERO GRAVITY',
  description: 'Drag is removed entirely. You drift forever.',
  category: 'physics',
  difficulty: 4,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const player = context.player;
    const body = player.body;
    state.previousDrag = body.drag.x;
    if (typeof player.setDragModifier === 'function') {
      player.setDragModifier('zero-gravity', 0);
    } else {
      body.setDrag(0);
    }
  },

  deactivate(context, state) {
    const player = context.player;
    if (typeof player.clearDragModifier === 'function') {
      player.clearDragModifier('zero-gravity');
    } else {
      player.body.setDrag(state.previousDrag ?? 820);
    }
  }
};
