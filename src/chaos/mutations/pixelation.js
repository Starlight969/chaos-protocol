export const pixelation = {
  id: 'pixelation',
  name: 'PIXELATION',
  description: 'The arena renders at reduced resolution in blocks.',
  category: 'visual',
  difficulty: 2,
  weight: 1.05,
  durationMs: 8500,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const { x, y, width, height } = context.arenaManager.bounds;

    const blockSize = random.intBetween(14, 24);
    state.blocks = [];
    state.grid = null;

    if (typeof scene.add?.graphics === 'function') {
      const grid = scene.add.graphics().setDepth(46);
      grid.fillStyle(0x1b1d2a, 1);

      for (let bx = x; bx < x + width; bx += blockSize) {
        for (let by = y; by < y + height; by += blockSize) {
          grid.fillRect(bx, by, blockSize - 2, blockSize - 2);
        }
      }

      grid.setAlpha(0.38);
      state.grid = grid;
    } else {
      const coarseSize = Math.max(64, blockSize * 3);
      for (let bx = x; bx < x + width; bx += coarseSize) {
        for (let by = y; by < y + height; by += coarseSize) {
          const block = scene.add
            .rectangle(bx + coarseSize / 2, by + coarseSize / 2, coarseSize - 2, coarseSize - 2, 0x1b1d2a, 0.38)
            .setDepth(46);
          state.blocks.push(block);
        }
      }
    }

    state.flashEvent = scene.time.addEvent({
      delay: 220,
      repeat: -1,
      callback: () => {
        const alpha = random.between(0.22, 0.46);

        if (state.grid) {
          state.grid.setAlpha(alpha);
        } else {
          for (const block of state.blocks) {
            block.setAlpha(alpha);
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.flashEvent, state);
  },

  deactivate(_context, state) {
    state.flashEvent?.remove(false);
    state.flashEvent = null;

    state.grid?.destroy();
    state.grid = null;

    for (const block of state.blocks ?? []) {
      block.destroy();
    }

    state.blocks = [];
  }
};
