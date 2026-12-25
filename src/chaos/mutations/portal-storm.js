export const portalStorm = {
  id: 'portal-storm',
  name: 'PORTAL STORM',
  description: 'Touching a portal teleports you to a random arena position.',
  category: 'environmental',
  difficulty: 4,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const bounds = context.arenaManager.bounds;
    const padding = 60;
    const portalCount = random.intBetween(2, 4);

    state.portals = [];
    state.lastTeleportAt = 0;

    for (let index = 0; index < portalCount; index += 1) {
      let px = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
      let py = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
      if (context.player && typeof context.player.x === 'number') {
        for (let attempt = 0; attempt < 8; attempt += 1) {
          const cx = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
          const cy = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
          px = cx;
          py = cy;
          if (Math.hypot(cx - context.player.x, cy - context.player.y) >= 75) break;
        }
      }

      const outer = scene.add
        .circle(px, py, 30, 0x8b5cf6, 0.18)
        .setStrokeStyle(2, 0x8b5cf6, 0.85)
        .setDepth(6);

      const inner = scene.add
        .circle(px, py, 16, 0x22d3ee, 0.55)
        .setDepth(7);

      const outerTween = scene.tweens.add({
        targets: outer,
        scale: 1.18,
        duration: 700 + index * 120,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const innerTween = scene.tweens.add({
        targets: inner,
        alpha: 0.2,
        duration: 500 + index * 90,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      state.portals.push({ outer, inner, outerTween, innerTween, x: px, y: py });
    }

    const pickSafeDestination = () => {
      const hazards = context.obstacleManager?.group?.getChildren?.() ?? [];
      let bestX = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
      let bestY = random.between(bounds.y + padding, bounds.y + bounds.height - padding);

      for (let attempt = 0; attempt < 8; attempt += 1) {
        const cx = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
        const cy = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
        const nearPortal = state.portals.some((p) => Math.hypot(cx - p.x, cy - p.y) < 70);
        const nearHazard = hazards.some((h) => h?.active && Math.hypot(cx - h.x, cy - h.y) < 90);
        bestX = cx;
        bestY = cy;
        if (!nearPortal && !nearHazard) break;
      }

      return { x: bestX, y: bestY };
    };

    state.checkEvent = scene.time.addEvent({
      delay: 48,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) {
          return;
        }

        const now = scene.time.now;

        if (now - state.lastTeleportAt < 1200) {
          return;
        }

        for (const portal of state.portals) {
          const dx = context.player.x - portal.x;
          const dy = context.player.y - portal.y;

          if (Math.hypot(dx, dy) <= 32) {
            state.lastTeleportAt = now;

            const dest = pickSafeDestination();
            const destX = dest.x;
            const destY = dest.y;

            context.player.container.setPosition(destX, destY);
            context.player.body.velocity.x = 0;
            context.player.body.velocity.y = 0;

            const flash = scene.add
              .circle(destX, destY, 36, 0x8b5cf6, 0.5)
              .setDepth(50);

            scene.tweens.add({
              targets: flash,
              scale: 2.4,
              alpha: 0,
              duration: 340,
              ease: 'Sine.easeOut',
              onComplete: () => flash.destroy()
            });

            break;
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.checkEvent, state);
  },

  deactivate(context, state) {
    state.checkEvent?.remove(false);
    state.checkEvent = null;

    for (const portal of state.portals ?? []) {
      portal.outerTween?.stop?.();
      portal.innerTween?.stop?.();
      if (portal.outer) context.scene?.tweens?.killTweensOf?.(portal.outer);
      if (portal.inner) context.scene?.tweens?.killTweensOf?.(portal.inner);
      portal.outer?.destroy();
      portal.inner?.destroy();
    }

    state.portals = [];
  }
};
