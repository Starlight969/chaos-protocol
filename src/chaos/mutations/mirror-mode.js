export const mirrorMode = {
  id: 'mirror-mode',
  name: 'MIRROR MODE',
  description: 'Horizontal movement is flipped.',
  category: 'control',
  difficulty: 1,
  weight: 1.3,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousMirrorX = context.inputManager.mirrorX ?? false;
    context.inputManager.mirrorX = true;
  },

  deactivate(context, state) {
    context.inputManager.mirrorX = state.previousMirrorX ?? false;
  }
};
