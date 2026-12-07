export const stickyControls = {
  id: 'sticky-controls',
  name: 'STICKY CONTROLS',
  description: 'Movement keeps sliding after you release input.',
  category: 'control',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousStickyControls = context.inputManager.stickyControls;
    context.inputManager.stickyControls = true;
  },

  deactivate(context, state) {
    context.inputManager.stickyControls = state.previousStickyControls ?? false;
  }
};