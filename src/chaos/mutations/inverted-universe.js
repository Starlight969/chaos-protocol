export const invertedUniverse = {
  id: 'inverted-universe',
  name: 'INVERTED UNIVERSE',
  description: 'All movement directions are reversed.',
  category: 'control',
  difficulty: 2,
  weight: 1.2,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousInverted = context.inputManager.inverted ?? false;
    context.inputManager.inverted = true;
  },

  deactivate(context, state) {
    context.inputManager.inverted = state.previousInverted ?? false;
  }
};
