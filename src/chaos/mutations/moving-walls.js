export const movingWalls = {
  id: 'moving-walls',
  name: 'MOVING WALLS',
  description: 'The arena boundaries press inward.',
  category: 'environmental',
  difficulty: 5,
  weight: 0.9,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const { x, y, width, height } = context.arenaManager.bounds;
    const inset = 60;

    state.walls = [];

    const configs = [
      { rx: x + inset / 2, ry: y + height / 2, rw: inset, rh: height, vx: 28, vy: 0 },
      { rx: x + width - inset / 2, ry: y + height / 2, rw: inset, rh: height, vx: -28, vy: 0 },
      { rx: x + width / 2, ry: y + inset / 2, rw: width, rh: inset, vx: 0, vy: 28 },
      { rx: x + width / 2, ry: y + height - inset / 2, rw: width, rh: inset, vx: 0, vy: -28 }
    ];

    for (const cfg of configs) {
      const wall = scene.add
        .rectangle(cfg.rx, cfg.ry, cfg.rw, cfg.rh, 0xff416c, 0.55)
        .setStrokeStyle(2, 0xfbbf24, 0.85);
      wall.setDepth(6);
      scene.physics.add.existing(wall);
      wall.body.setImmovable(true);
      wall.body.setAllowGravity(false);
      if (typeof wall.body.setMoves === 'function') {
        wall.body.setMoves(true);
      } else {
        wall.body.moves = true;
      }
      wall.body.setVelocity(cfg.vx, cfg.vy);
      state.walls.push({ wall, cfg });
    }

    state.collider = scene.physics.add.overlap(
      context.player.container,
      state.walls.map((w) => w.wall),
      () => {
        context.onMutationCollision?.();
      }
    );

    state.bounceEvent = scene.time.addEvent({
      delay: 2200,
      repeat: -1,
      callback: () => {
        for (const { wall, cfg } of state.walls) {
          if (!wall.active) continue;
          wall.body.setVelocity(-wall.body.velocity.x || -cfg.vx, -wall.body.velocity.y || -cfg.vy);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.bounceEvent, state);
  },

  deactivate(context, state) {
    state.bounceEvent?.remove(false);
    state.bounceEvent = null;
    state.collider?.destroy?.();
    state.collider = null;
    for (const { wall } of state.walls ?? []) wall.destroy();
    state.walls = [];
  }
};
