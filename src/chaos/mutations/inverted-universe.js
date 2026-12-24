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
    if (typeof context.inputManager.setInvertedModifier === 'function') {
      context.inputManager.setInvertedModifier('inverted-universe', true);
    } else {
      context.inputManager.inverted = true;
    }
  },

  deactivate(context, state) {
    if (typeof context.inputManager.clearInvertedModifier === 'function') {
      context.inputManager.clearInvertedModifier('inverted-universe');
    } else {
      context.inputManager.inverted = state.previousInverted ?? false;
    }
  }
};
