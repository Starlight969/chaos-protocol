export const doubleVision = {
  id: 'double-vision',
  name: 'DOUBLE VISION',
  description: 'A mirrored ghost of the arena overlaps the real one.',
  category: 'deception',
  difficulty: 3,
  weight: 0.95,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const { x, y, width, height } = context.arenaManager.bounds;

    state.layers = [];

    const offsets = [
      { dx: 18, dy: 14 },
      { dx: -14, dy: -10 }
    ];

    for (const { dx, dy } of offsets) {
      const ghost = scene.add
        .rectangle(x + width / 2 + dx, y + height / 2 + dy, width, height, 0x8b5cf6, 0.07)
        .setStrokeStyle(1, 0x8b5cf6, 0.35)
        .setDepth(3);

      const tween = scene.tweens.add({
        targets: ghost,
        x: ghost.x - dx * 0.5,
        y: ghost.y - dy * 0.5,
        duration: 1200 + Math.abs(dx) * 20,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      state.layers.push({ ghost, tween });
    }

    state.scanline = scene.add
      .rectangle(x + width / 2, y, width, 3, 0x22d3ee, 0.18)
      .setDepth(4);

    state.hazardGhosts = [];
    const hazards = context.obstacleManager?.group?.getChildren?.() ?? [];
    for (const hazard of hazards) {
      if (!hazard?.active) continue;
      const copy = scene.add
        .rectangle(hazard.x + 22, hazard.y + 14, hazard.width ?? 32, hazard.height ?? 32, 0x8b5cf6, 0.28)
        .setStrokeStyle(1, 0x22d3ee, 0.5)
        .setDepth(3);
      state.hazardGhosts.push({ copy, hazard, ox: 22, oy: 14 });
    }

    state.scanEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (state.scanline?.active) {
          state.scanline.y += 1.4;
          if (state.scanline.y > y + height + 10) {
            state.scanline.y = y - 10;
          }
        }
        for (const entry of state.hazardGhosts) {
          if (entry.hazard?.active && entry.copy?.active) {
            entry.copy.setPosition(entry.hazard.x + entry.ox, entry.hazard.y + entry.oy);
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.scanEvent, state);
  },

  deactivate(_context, state) {
    state.scanEvent?.remove(false);
    state.scanEvent = null;

    state.scanline?.destroy();
    state.scanline = null;

    for (const entry of state.hazardGhosts ?? []) {
      entry.copy?.destroy?.();
    }
    state.hazardGhosts = [];

    for (const { ghost, tween } of state.layers ?? []) {
      tween?.stop();
      ghost?.destroy();
    }

    state.layers = [];
  }
};
