export const dejaVu = {
  id: 'deja-vu',
  name: 'DEJA VU',
  description: 'The arena flickers back to its starting layout for two seconds.',
  category: 'deception',
  difficulty: 3,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.ghosts = [];

    const triggerFlicker = () => {
      const overlay = scene.add
        .rectangle(480, 360, 960, 720, 0x8b5cf6, 0)
        .setDepth(50);

      state.ghosts.push(overlay);

      scene.tweens.add({
        targets: overlay,
        alpha: 0.14,
        duration: 120,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          overlay.destroy();
          const index = state.ghosts.indexOf(overlay);

          if (index !== -1) {
            state.ghosts.splice(index, 1);
          }
        }
      });

      const stamp = scene.add
        .text(480, 360, 'DEJA VU', {
          fontFamily: 'monospace',
          fontSize: '52px',
          fontStyle: 'bold',
          color: '#8b5cf6'
        })
        .setOrigin(0.5)
        .setAlpha(0)
        .setDepth(51);

      state.ghosts.push(stamp);

      scene.tweens.add({
        targets: stamp,
        alpha: 0.28,
        duration: 200,
        yoyo: true,
        ease: 'Sine.easeOut',
        onComplete: () => {
          stamp.destroy();
          const index = state.ghosts.indexOf(stamp);

          if (index !== -1) {
            state.ghosts.splice(index, 1);
          }
        }
      });
    };

    triggerFlicker();

    state.flickerEvent = scene.time.addEvent({
      delay: random.between(2200, 3400),
      repeat: -1,
      callback: triggerFlicker
    });

    context.chaosEngine?.trackEvent?.(state.flickerEvent, state);
  },

  deactivate(context, state) {
    state.flickerEvent?.remove(false);
    state.flickerEvent = null;

    for (const ghost of state.ghosts ?? []) {
      context.scene?.tweens?.killTweensOf?.(ghost);
      ghost.destroy();
    }

    state.ghosts = [];
  }
};
