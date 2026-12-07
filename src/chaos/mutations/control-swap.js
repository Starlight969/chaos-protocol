export const controlSwap = {
  id: 'control-swap',
  name: 'CONTROL SWAP',
  description: 'Horizontal and vertical control axes are swapped.',
  category: 'control',
  difficulty: 4,
  weight: 0.9,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousControlSwap = context.inputManager.controlSwap;
    context.inputManager.controlSwap = true;
  },

  deactivate(context, state) {
    context.inputManager.controlSwap = state.previousControlSwap ?? false;
  }
};