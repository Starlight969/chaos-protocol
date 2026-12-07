export const reverseGravity = {
  id: 'reverse-gravity',
  name: 'REVERSE GRAVITY',
  description: 'Vertical movement controls are flipped.',
  category: 'physics',
  difficulty: 3,
  weight: 1.0,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousMirrorY = context.inputManager.mirrorY ?? false;
    context.inputManager.mirrorY = true;
  },

  deactivate(context, state) {
    context.inputManager.mirrorY = state.previousMirrorY ?? false;
  }
};
