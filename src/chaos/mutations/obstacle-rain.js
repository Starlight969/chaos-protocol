export const obstacleRain = {
  id: 'obstacle-rain',
  name: 'OBSTACLE RAIN',
  description: 'Hazards drop from above. Dodge or take damage.',
  category: 'environmental',
  difficulty: 4,
  weight: 0.9,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const bounds = context.arenaManager.bounds;

    state.drops = [];
    state.colliders = [];

    const spawnDrop = () => {
      const dropX = random.between(bounds.x + 30, bounds.x + bounds.width - 30);
      const size = random.between(14, 32);

      const drop = scene.add
        .rectangle(dropX, bounds.y - 20, size, size, 0xff416c, 0.82)
        .setStrokeStyle(1, 0xf5f5f7, 0.2)
        .setDepth(8);

      scene.physics.add.existing(drop);
      drop.body.setAllowGravity(false);
      drop.body.setImmovable(true);
      drop.body.setVelocity(0, random.between(160, 310));

      let collider = null;
      const disposeDrop = () => {
        collider?.destroy?.();
        if (drop.active) {
          drop.destroy();
        }
      };

      collider = scene.physics.add.overlap(
        context.player.container,
        drop,
        () => {
          if (drop.active) {
            context.onMutationCollision?.();
            disposeDrop();
          }
        }
      );

      state.drops.push(drop);
      state.colliders.push(collider);

      const cleanupEvent = scene.time.delayedCall(3200, disposeDrop);

      context.chaosEngine?.trackEvent?.(cleanupEvent, state);
    };

    spawnDrop();

    state.spawnEvent = scene.time.addEvent({
      delay: random.between(680, 1100),
      repeat: -1,
      callback: spawnDrop
    });

    context.chaosEngine?.trackEvent?.(state.spawnEvent, state);
  },

  deactivate(_context, state) {
    state.spawnEvent?.remove(false);
    state.spawnEvent = null;

    for (const drop of state.drops ?? []) {
      if (drop.active) {
        drop.destroy();
      }
    }

    state.drops = [];

    for (const collider of state.colliders ?? []) {
      collider?.destroy?.();
    }

    state.colliders = [];
  }
};
