export const shiftingBoundaries = {
  id: 'shifting-boundaries',
  name: 'SHIFTING BOUNDARIES',
  description: 'The arena walls drift unpredictably.',
  category: 'environmental',
  difficulty: 4,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const original = { ...context.arenaManager.bounds };
    const bounds = context.arenaManager.bounds;

    state.originalBounds = original;
    state.maxShift = 60;

    state.indicator = scene.add
      .rectangle(
        original.x + original.width / 2,
        original.y + original.height / 2,
        original.width,
        original.height
      )
      .setStrokeStyle(2, 0xfbbf24, 0.65)
      .setDepth(5);

    const shift = () => {
      const dx = random.between(-state.maxShift, state.maxShift);
      const dy = random.between(-state.maxShift * 0.6, state.maxShift * 0.6);
      const dw = random.between(-state.maxShift * 0.5, state.maxShift * 0.5);
      const dh = random.between(-state.maxShift * 0.5, state.maxShift * 0.5);

      bounds.x = Math.max(20, original.x + dx);
      bounds.y = Math.max(20, original.y + dy);
      bounds.width = Math.max(400, original.width + dw);
      bounds.height = Math.max(300, original.height + dh);

      state.indicator.setPosition(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2
      );

      state.indicator.setSize(bounds.width, bounds.height);
    };

    shift();

    state.shiftEvent = scene.time.addEvent({
      delay: 1400,
      repeat: -1,
      callback: shift
    });

    context.chaosEngine?.trackEvent?.(state.shiftEvent, state);
  },

  deactivate(context, state) {
    state.shiftEvent?.remove(false);
    state.shiftEvent = null;

    state.indicator?.destroy();
    state.indicator = null;

    if (state.originalBounds) {
      Object.assign(context.arenaManager.bounds, state.originalBounds);
    }
  }
};
