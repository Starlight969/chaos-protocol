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
    state.lastDamageAt = scene.time.now;

    for (let tx = x + 10; tx < x + width - 10; tx += tileSize) {
      for (let ty = y + 10; ty < y + height - 10; ty += tileSize) {
        const tile = scene.add
          .rectangle(tx + tileSize / 2, ty + tileSize / 2, tileSize - 4, tileSize - 4, 0x1b1d2a, 0.34)
          .setStrokeStyle(1, 0x2a2d3e, 0.48)
          .setDepth(4);

        state.tiles.push({ tile, x: tx + tileSize / 2, y: ty + tileSize / 2, crumbled: false, warning: false });
      }
    }

    state.crumbleEvent = scene.time.addEvent({
      delay: 640,
      repeat: -1,
      callback: () => {
        const intact = state.tiles.filter((t) => !t.crumbled && !t.warning);

        if (!intact.length) {
          return;
        }

        const index = Math.floor(context.chaosRandom.between(0, intact.length - 0.01));
        const target = intact[index];
        target.warning = true;
        target.tile.setFillStyle?.(0xfbbf24, 0.32);
        target.tile.setStrokeStyle?.(2, 0xfbbf24, 0.9);

        const collapseEvent = scene.time.delayedCall(620, () => {
          if (!target.tile?.active) return;
          target.warning = false;
          target.crumbled = true;
          state.holes.add(target);

          // Leave a clearly visible dark pit with a crimson rim so players can dodge it.
          target.tile.setFillStyle?.(0x040508, 0.92);
          target.tile.setStrokeStyle?.(2, 0xff416c, 0.9);
          scene.tweens?.add?.({
            targets: target.tile,
            scale: 0.92,
            duration: 180,
            ease: 'Back.easeOut'
          });
        });

        context.chaosEngine?.trackEvent?.(collapseEvent, state);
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

          if (Math.hypot(dx, dy) < tileSize * 0.4) {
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
