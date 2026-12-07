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

    const blockSize = random.intBetween(10, 22);
    state.blocks = [];

    for (let bx = x; bx < x + width; bx += blockSize) {
      for (let by = y; by < y + height; by += blockSize) {
        const block = scene.add
          .rectangle(bx + blockSize / 2, by + blockSize / 2, blockSize - 1, blockSize - 1, 0x1b1d2a, 0.38)
          .setDepth(46);

        state.blocks.push(block);
      }
    }

    state.flashEvent = scene.time.addEvent({
      delay: 220,
      repeat: -1,
      callback: () => {
        const alpha = random.between(0.22, 0.46);

        for (const block of state.blocks) {
          block.setAlpha(alpha);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.flashEvent, state);
  },

  deactivate(_context, state) {
    state.flashEvent?.remove(false);
    state.flashEvent = null;

    for (const block of state.blocks ?? []) {
      block.destroy();
    }

    state.blocks = [];
  }
};
