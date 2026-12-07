import Phaser from 'phaser';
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
    state.overlays = [];

    state.timerEvent = scene.time.addEvent({
      delay: 180,
      repeat: -1,
      callback: () => {
        const overlay = scene.add
          .rectangle(
            Phaser.Math.Between(58, 902),
            Phaser.Math.Between(96, 654),
            Phaser.Math.Between(30, 180),
            Phaser.Math.Between(4, 18),
            [0x8b5cf6, 0x22d3ee, 0xff416c][Math.floor(Math.random() * 3)],
            0.18 + Math.random() * 0.22
          )
          .setDepth(50);

        state.overlays.push(overlay);

        scene.time.delayedCall(140, () => {
          overlay.destroy();
          const idx = state.overlays.indexOf(overlay);
          if (idx !== -1) state.overlays.splice(idx, 1);
        });
      }
    });
  },

  deactivate(context, state) {
    state.timerEvent?.remove(false);
    state.timerEvent = null;
    for (const overlay of state.overlays ?? []) overlay.destroy();
    state.overlays = [];
  }
};
