export const visualAfterimage = {
  id: 'visual-afterimage',
  name: 'VISUAL AFTERIMAGE',
  description: 'Your movement leaves persistent ghost trails across the arena.',
  category: 'visual',
  difficulty: 2,
  weight: 1.1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    state.afterimages = [];

    state.trailEvent = scene.time.addEvent({
      delay: 55,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) {
          return;
        }

        const ghost = scene.add
          .circle(context.player.x, context.player.y, 18, 0x22d3ee, 0.22)
          .setStrokeStyle(1, 0x22d3ee, 0.35)
          .setDepth(2);

        state.afterimages.push(ghost);

        scene.tweens.add({
          targets: ghost,
          alpha: 0,
          scale: 0.5,
          duration: 480,
          ease: 'Sine.easeOut',
          onComplete: () => {
            ghost.destroy();
            const index = state.afterimages.indexOf(ghost);

            if (index !== -1) {
              state.afterimages.splice(index, 1);
            }
          }
        });
      }
    });

    context.chaosEngine?.trackEvent?.(state.trailEvent, state);
  },

  deactivate(context, state) {
    state.trailEvent?.remove(false);
    state.trailEvent = null;

    for (const ghost of state.afterimages ?? []) {
      context.scene?.tweens?.killTweensOf?.(ghost);
      ghost.destroy();
    }

    state.afterimages = [];
  }
};
