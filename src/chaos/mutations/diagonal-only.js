export const diagonalOnly = {
  id: 'diagonal-only',
  name: 'DIAGONAL ONLY',
  description: 'Movement snaps onto diagonal lanes only.',
  category: 'control',
  difficulty: 4,
  weight: 0.85,
  durationMs: 8500,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousDiagonalOnly = context.inputManager.diagonalOnly;
    context.inputManager.diagonalOnly = true;
  },

  deactivate(context, state) {
    context.inputManager.diagonalOnly = state.previousDiagonalOnly ?? false;
  }
};