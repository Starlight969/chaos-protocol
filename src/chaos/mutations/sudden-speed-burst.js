export const suddenSpeedBurst = {
  id: 'sudden-speed-burst',
  name: 'SUDDEN SPEED BURST',
  description: 'Without warning you are launched at full speed in a random direction.',
  category: 'deception',
  difficulty: 4,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.burstCount = 0;

    const triggerBurst = () => {
      const player = context.player;

      if (!player?.body || !player.container?.active) {
        return;
      }

      const angle = random.between(0, Math.PI * 2);
      const force = random.between(480, 620);

      if (typeof player.setMaxSpeedModifier === 'function') {
        player.setMaxSpeedModifier('sudden-speed-burst', force);
        const restoreEvent = scene.time.delayedCall(450, () => {
          player.clearMaxSpeedModifier?.('sudden-speed-burst');
        });
        context.chaosEngine?.trackEvent?.(restoreEvent, state);
      }

      player.body.velocity.x = Math.cos(angle) * force;
      player.body.velocity.y = Math.sin(angle) * force;

      state.burstCount += 1;

      const flash = scene.add
        .circle(player.x, player.y, 28, 0xfbbf24, 0.6)
        .setDepth(50);

      scene.tweens.add({
        targets: flash,
        scale: 3.2,
        alpha: 0,
        duration: 320,
        ease: 'Sine.easeOut',
        onComplete: () => flash.destroy()
      });

      if (state.label?.active) {
        scene.tweens?.killTweensOf?.(state.label);
        state.label.setAlpha?.(1);
        state.label.setText('BURST!');

        scene.tweens.add({
          targets: state.label,
          alpha: 0,
          duration: 600,
          ease: 'Sine.easeOut',
          onComplete: () => {
            if (state.label?.active) {
              state.label.setAlpha(1).setText('');
            }
          }
        });
      }
    };

    state.label = scene.add
      .text(480, 128, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fbbf24',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setDepth(11);

    triggerBurst();

    state.burstEvent = scene.time.addEvent({
      delay: random.between(1800, 3000),
      repeat: -1,
      callback: triggerBurst
    });

    context.chaosEngine?.trackEvent?.(state.burstEvent, state);
  },

  deactivate(context, state) {
    state.burstEvent?.remove(false);
    state.burstEvent = null;

    context.player?.clearMaxSpeedModifier?.('sudden-speed-burst');

    if (state.label) {
      context.scene?.tweens?.killTweensOf?.(state.label);
      state.label.destroy();
      state.label = null;
    }
  }
};
