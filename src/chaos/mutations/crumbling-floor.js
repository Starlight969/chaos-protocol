export const crumblingFloor = {
  id: 'crumbling-floor',
  name: 'CRUMBLING FLOOR',
  description: 'Tiles beneath you disappear. Touch a hole and take damage.',
  category: 'environmental',
  difficulty: 4,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const { x, y, width, height } = context.arenaManager.bounds;
    const tileSize = 72;

    state.tiles = [];
    state.holes = new Set();
    state.lastDamageAt = 0;

    for (let tx = x + 10; tx < x + width - 10; tx += tileSize) {
      for (let ty = y + 10; ty < y + height - 10; ty += tileSize) {
        const tile = scene.add
          .rectangle(tx + tileSize / 2, ty + tileSize / 2, tileSize - 4, tileSize - 4, 0x1b1d2a, 0.38)
          .setStrokeStyle(1, 0x2a2d3e, 0.5)
          .setDepth(4);

        state.tiles.push({ tile, x: tx + tileSize / 2, y: ty + tileSize / 2, crumbled: false });
      }
    }

    state.crumbleEvent = scene.time.addEvent({
      delay: 480,
      repeat: -1,
      callback: () => {
        const intact = state.tiles.filter((t) => !t.crumbled);

        if (!intact.length) {
          return;
        }

        const index = Math.floor(context.chaosRandom.between(0, intact.length - 0.01));
        const target = intact[index];
        target.crumbled = true;
        state.holes.add(target);

        scene.tweens.add({
          targets: target.tile,
          alpha: 0,
          scale: 0.7,
          duration: 340,
          ease: 'Sine.easeIn',
          onComplete: () => target.tile.setVisible(false)
        });
      }
    });

    state.damageEvent = scene.time.addEvent({
      delay: 80,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) {
          return;
        }

        const now = scene.time.now;

        if (now - state.lastDamageAt < 1000) {
          return;
        }

        for (const hole of state.holes) {
          const dx = context.player.x - hole.x;
          const dy = context.player.y - hole.y;

          if (Math.hypot(dx, dy) < tileSize * 0.42) {
            state.lastDamageAt = now;
            context.onMutationCollision?.();
            break;
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.crumbleEvent, state);
    context.chaosEngine?.trackEvent?.(state.damageEvent, state);
  },

  deactivate(context, state) {
    state.crumbleEvent?.remove(false);
    state.crumbleEvent = null;

    state.damageEvent?.remove(false);
    state.damageEvent = null;

    for (const { tile } of state.tiles ?? []) {
      context.scene?.tweens?.killTweensOf?.(tile);
      tile.destroy();
    }

    state.tiles = [];
    state.holes = new Set();
  }
};
