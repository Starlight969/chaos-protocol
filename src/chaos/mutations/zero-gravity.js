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
    const body = context.player.body;
    state.previousDrag = body.drag.x;
    body.setDrag(0);
  },

  deactivate(context, state) {
    context.player.body.setDrag(state.previousDrag ?? 820);
  }
};
