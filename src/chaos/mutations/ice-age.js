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
    const body = context.player.body;
    state.previousDrag = body.drag.x;
    body.setDrag(18);
  },

  deactivate(context, state) {
    context.player.body.setDrag(state.previousDrag ?? 820);
  }
};
