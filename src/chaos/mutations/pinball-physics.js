export const pinballPhysics = {
  id: 'pinball-physics',
  name: 'PINBALL PHYSICS',
  description: 'Walls launch you back hard. Drag is nearly gone.',
  category: 'physics',
  difficulty: 4,
  weight: 0.9,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const body = context.player.body;
    const scene = context.scene;
    const bounds = context.arenaManager.bounds;
    const inset = 30;

    state.previousDrag = body.drag.x;
    state.previousMaxVelocity = { x: body.maxVelocity.x, y: body.maxVelocity.y };
    state.previousBounce = { x: body.bounce.x, y: body.bounce.y };

    if (typeof context.player.setDragModifier === 'function') {
      context.player.setDragModifier('pinball-physics', 40);
    } else {
      body.setDrag(40);
    }

    if (typeof context.player.setMaxSpeedModifier === 'function') {
      context.player.setMaxSpeedModifier('pinball-physics', 560);
    } else {
      body.setMaxVelocity(560);
    }

    if (typeof context.player.setBounceModifier === 'function') {
      context.player.setBounceModifier('pinball-physics', 1);
    } else {
      body.setBounce(1, 1);
    }

    state.frame = scene.add
      .rectangle(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2,
        bounds.width,
        bounds.height
      )
      .setStrokeStyle(4, 0xff416c, 0.7)
      .setDepth(5);

    state.frameTween = scene.tweens.add({
      targets: state.frame,
      alpha: 0.35,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.kickEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        const player = context.player;

        if (!player?.body || !player.container?.active) {
          return;
        }

        const kick = 1.45;
        const minSpeed = 140;
        let hit = false;

        if (player.x <= bounds.x + inset && player.body.velocity.x < 0) {
          player.body.velocity.x = Math.max(minSpeed, Math.abs(player.body.velocity.x) * kick);
          hit = true;
        } else if (player.x >= bounds.x + bounds.width - inset && player.body.velocity.x > 0) {
          player.body.velocity.x = -Math.max(minSpeed, Math.abs(player.body.velocity.x) * kick);
          hit = true;
        }

        if (player.y <= bounds.y + inset && player.body.velocity.y < 0) {
          player.body.velocity.y = Math.max(minSpeed, Math.abs(player.body.velocity.y) * kick);
          hit = true;
        } else if (player.y >= bounds.y + bounds.height - inset && player.body.velocity.y > 0) {
          player.body.velocity.y = -Math.max(minSpeed, Math.abs(player.body.velocity.y) * kick);
          hit = true;
        }

        if (hit) {
          const spark = scene.add
            .circle(player.x, player.y, 14, 0xff416c, 0.5)
            .setDepth(30);

          scene.tweens.add({
            targets: spark,
            scale: 2.2,
            alpha: 0,
            duration: 240,
            ease: 'Sine.easeOut',
            onComplete: () => spark.destroy()
          });
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.kickEvent, state);
  },

  deactivate(context, state) {
    const body = context.player.body;

    state.kickEvent?.remove(false);
    state.kickEvent = null;

    state.frameTween?.stop();
    state.frameTween = null;

    state.frame?.destroy();
    state.frame = null;

    if (typeof context.player.clearDragModifier === 'function') {
      context.player.clearDragModifier('pinball-physics');
    } else {
      body.setDrag(state.previousDrag ?? 820);
    }

    if (typeof context.player.clearMaxSpeedModifier === 'function') {
      context.player.clearMaxSpeedModifier('pinball-physics');
    } else {
      body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    }

    if (typeof context.player.clearBounceModifier === 'function') {
      context.player.clearBounceModifier('pinball-physics');
    } else {
      body.setBounce(state.previousBounce?.x ?? 0, state.previousBounce?.y ?? 0);
    }
  }
};
