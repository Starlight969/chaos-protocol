export const magneticWalls = {
  id: 'magnetic-walls',
  name: 'MAGNETIC WALLS',
  description: 'The arena walls pull you toward them.',
  category: 'environmental',
  difficulty: 3,
  weight: 1,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const bounds = context.arenaManager.bounds;
    state.strength = 260;
    state.range = 180;

    state.glow = scene.add
      .rectangle(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2,
        bounds.width,
        bounds.height
      )
      .setStrokeStyle(3, 0x8b5cf6, 0.6)
      .setDepth(5);

    state.glowTween = scene.tweens.add({
      targets: state.glow,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.pullEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        const player = context.player;

        if (!player?.body || !player.container?.active) {
          return;
        }

        const { x, y, width, height } = bounds;
        const px = player.x;
        const py = player.y;

        const distLeft = px - x;
        const distRight = (x + width) - px;
        const distTop = py - y;
        const distBottom = (y + height) - py;

        let fx = 0;
        let fy = 0;

        if (distLeft < state.range) {
          fx -= state.strength * (1 - distLeft / state.range) * (16 / 1000);
        }

        if (distRight < state.range) {
          fx += state.strength * (1 - distRight / state.range) * (16 / 1000);
        }

        if (distTop < state.range) {
          fy -= state.strength * (1 - distTop / state.range) * (16 / 1000);
        }

        if (distBottom < state.range) {
          fy += state.strength * (1 - distBottom / state.range) * (16 / 1000);
        }

        player.body.velocity.x += fx;
        player.body.velocity.y += fy;
      }
    });

    context.chaosEngine?.trackEvent?.(state.pullEvent, state);
  },

  deactivate(_context, state) {
    state.pullEvent?.remove(false);
    state.pullEvent = null;

    state.glowTween?.stop();
    state.glowTween = null;

    state.glow?.destroy();
    state.glow = null;
  }
};
