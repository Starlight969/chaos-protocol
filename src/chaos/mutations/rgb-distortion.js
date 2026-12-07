import Phaser from 'phaser';
export const rgbDistortion = {
  id: 'rgb-distortion',
  name: 'RGB DISTORTION',
  description: 'Colour channels separate and drift across the screen.',
  category: 'visual',
  difficulty: 2,
  weight: 1.05,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    const channels = [
      { colour: 0xff0000, blendMode: Phaser.BlendModes.ADD },
      { colour: 0x0000ff, blendMode: Phaser.BlendModes.ADD }
    ];

    state.layers = channels.map(({ colour, blendMode }) => {
      const layer = scene.add
        .rectangle(480, 375, 960, 720, colour, 0.065)
        .setBlendMode(blendMode)
        .setDepth(55);

      return layer;
    });

    state.driftEvent = scene.time.addEvent({
      delay: 80,
      repeat: -1,
      callback: () => {
        for (const layer of state.layers) {
          layer.setPosition(
            480 + random.between(-8, 8),
            375 + random.between(-6, 6)
          );
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.driftEvent, state);
  },

  deactivate(_context, state) {
    state.driftEvent?.remove(false);
    state.driftEvent = null;

    for (const layer of state.layers ?? []) {
      layer.destroy();
    }

    state.layers = [];
  }
};
