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
    const body = context.player.body;
    state.previousMaxVelocity = { x: body.maxVelocity.x, y: body.maxVelocity.y };
    state.previousDrag = body.drag.x;
    body.setMaxVelocity(390);
    body.setDrag(90);
  },

  deactivate(context, state) {
    const body = context.player.body;
    body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    body.setDrag(state.previousDrag ?? 820);
  }
};
