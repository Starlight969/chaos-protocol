export const delayedInput = {
  id: 'delayed-input',
  name: 'DELAYED INPUT',
  description: 'Your movement arrives half a second late.',
  category: 'control',
  difficulty: 4,
  weight: 0.9,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousDelayedInputMs = context.inputManager.delayedInputMs;
    context.inputManager.delayedInputMs = 520;
  },

  deactivate(context, state) {
    context.inputManager.delayedInputMs = state.previousDelayedInputMs ?? 0;
  }
};