export const glitchVision = {
  id: 'glitch-vision',
  name: 'GLITCH VISION',
  description: 'The display corrupts and flickers.',
  category: 'visual',
  difficulty: 2,
  weight: 1.1,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.overlays = [];

    state.timerEvent = scene.time.addEvent({
      delay: 180,
      repeat: -1,
      callback: () => {
        const colours = [0x8b5cf6, 0x22d3ee, 0xff416c];

        const overlay = scene.add
          .rectangle(
            Math.floor(random.between(58, 903)),
            Math.floor(random.between(96, 655)),
            Math.floor(random.between(30, 181)),
            Math.floor(random.between(4, 19)),
            colours[random.intBetween(0, colours.length - 1)],
            random.between(0.18, 0.4)
          )
          .setDepth(50);

        state.overlays.push(overlay);

        const cleanupEvent = scene.time.delayedCall(140, () => {
          overlay.destroy();
          const index = state.overlays.indexOf(overlay);

          if (index !== -1) {
            state.overlays.splice(index, 1);
          }
        });

        context.chaosEngine?.trackEvent?.(cleanupEvent, state);
      }
    });

    context.chaosEngine?.trackEvent?.(state.timerEvent, state);
  },

  deactivate(_context, state) {
    state.timerEvent?.remove(false);
    state.timerEvent = null;

    for (const overlay of state.overlays ?? []) {
      overlay.destroy();
    }

    state.overlays = [];
  }
};