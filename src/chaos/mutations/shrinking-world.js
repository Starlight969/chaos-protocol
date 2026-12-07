export const shrinkingWorld = {
  id: 'shrinking-world',
  name: 'SHRINKING WORLD',
  description: 'The safe play area narrows inward from all sides.',
  category: 'environmental',
  difficulty: 5,
  weight: 0.8,
  durationMs: 11000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const bounds = context.arenaManager.bounds;

    state.originalBounds = { ...bounds };
    state.maxInset = 110;
    state.inset = 0;

    state.overlays = {
      left: scene.add.rectangle(0, 0, 0, 0, 0xff416c, 0.5).setDepth(7),
      right: scene.add.rectangle(0, 0, 0, 0, 0xff416c, 0.5).setDepth(7),
      top: scene.add.rectangle(0, 0, 0, 0, 0xff416c, 0.5).setDepth(7),
      bottom: scene.add.rectangle(0, 0, 0, 0, 0xff416c, 0.5).setDepth(7)
    };

    state.shrinkEvent = scene.time.addEvent({
      delay: 80,
      repeat: -1,
      callback: () => {
        state.inset = Math.min(state.maxInset, state.inset + 0.55);

        const { x, y, width, height } = state.originalBounds;
        const inset = state.inset;

        bounds.x = x + inset;
        bounds.y = y + inset;
        bounds.width = width - inset * 2;
        bounds.height = height - inset * 2;

        state.overlays.left.setPosition(x + inset / 2, y + height / 2);
        state.overlays.left.setSize(inset, height);

        state.overlays.right.setPosition(x + width - inset / 2, y + height / 2);
        state.overlays.right.setSize(inset, height);

        state.overlays.top.setPosition(x + width / 2, y + inset / 2);
        state.overlays.top.setSize(width, inset);

        state.overlays.bottom.setPosition(x + width / 2, y + height - inset / 2);
        state.overlays.bottom.setSize(width, inset);
      }
    });

    context.chaosEngine?.trackEvent?.(state.shrinkEvent, state);
  },

  deactivate(context, state) {
    state.shrinkEvent?.remove(false);
    state.shrinkEvent = null;

    if (state.originalBounds) {
      Object.assign(context.arenaManager.bounds, state.originalBounds);
    }

    for (const overlay of Object.values(state.overlays ?? {})) {
      overlay?.destroy();
    }

    state.overlays = {};
  }
};
