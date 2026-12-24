export const alternatingControls = {
  id: 'alternating-controls',
  name: 'ALTERNATING CONTROLS',
  description: 'Controls alternate between normal and inverted.',
  category: 'control',
  difficulty: 5,
  weight: 0.8,
  durationMs: 11000,
  maxDifficulty: 10,

  activate(context, state) {
    state.previousInverted = context.inputManager.inverted;
    state.flip = false;

    state.event = context.scene.time.addEvent({
      delay: 950,
      repeat: -1,
      callback: () => {
        state.flip = !state.flip;
        if (typeof context.inputManager.setInvertedModifier === 'function') {
          context.inputManager.setInvertedModifier('alternating-controls', state.flip);
        } else {
          context.inputManager.inverted = state.flip;
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.event, state);
  },

  deactivate(context, state) {
    state.event?.remove(false);
    state.event = null;
    if (typeof context.inputManager.clearInvertedModifier === 'function') {
      context.inputManager.clearInvertedModifier('alternating-controls');
    } else {
      context.inputManager.inverted = state.previousInverted ?? false;
    }
  }
};