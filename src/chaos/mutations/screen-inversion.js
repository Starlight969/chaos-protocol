import Phaser from 'phaser';
export const screenInversion = {
  id: 'screen-inversion',
  name: 'SCREEN INVERSION',
  description: 'The display colours invert periodically.',
  category: 'visual',
  difficulty: 3,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    state.inverted = false;

    state.overlay = scene.add
      .rectangle(480, 375, 960, 720, 0xffffff, 0)
      .setDepth(60)
      .setBlendMode(Phaser.BlendModes.DIFFERENCE);

    state.cycleEvent = scene.time.addEvent({
      delay: 1100,
      repeat: -1,
      callback: () => {
        state.inverted = !state.inverted;
        state.overlay.setAlpha(state.inverted ? 1 : 0);
      }
    });

    context.chaosEngine?.trackEvent?.(state.cycleEvent, state);
  },

  deactivate(_context, state) {
    state.cycleEvent?.remove(false);
    state.cycleEvent = null;
    state.overlay?.destroy();
    state.overlay = null;
  }
};
