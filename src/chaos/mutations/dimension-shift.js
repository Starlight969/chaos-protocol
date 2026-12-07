export const dimensionShift = {
  id: 'dimension-shift',
  name: 'DIMENSION SHIFT',
  description: 'The arena flickers between two colour palettes.',
  category: 'visual',
  difficulty: 2,
  weight: 1.1,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    const palettes = [
      { tint: 0xff416c, alpha: 0.18 },
      { tint: 0x22d3ee, alpha: 0.16 },
      { tint: 0x8b5cf6, alpha: 0.20 },
      { tint: 0x35f2a6, alpha: 0.14 }
    ];

    state.overlay = scene.add
      .rectangle(480, 375, 960, 720, 0x000000, 0)
      .setDepth(45);

    const shift = () => {
      const palette = palettes[random.intBetween(0, palettes.length - 1)];
      state.overlay.setFillStyle(palette.tint, palette.alpha);
    };

    shift();

    state.shiftEvent = scene.time.addEvent({
      delay: 480,
      repeat: -1,
      callback: shift
    });

    context.chaosEngine?.trackEvent?.(state.shiftEvent, state);
  },

  deactivate(_context, state) {
    state.shiftEvent?.remove(false);
    state.shiftEvent = null;
    state.overlay?.destroy();
    state.overlay = null;
  }
};
