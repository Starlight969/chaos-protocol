export const teleportCursor = {
  id: 'teleport-cursor',
  name: 'TELEPORT CURSOR',
  description: 'Your pointer target jumps to a random point in the arena.',
  category: 'control',
  difficulty: 4,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const random = context.chaosRandom;
    const bounds = context.arenaManager.bounds;
    const padding = 46;

    state.flashes = [];

    state.event = context.scene.time.addEvent({
      delay: 850,
      repeat: -1,
      callback: () => {
        const x = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
        const y = random.between(bounds.y + padding, bounds.y + bounds.height - padding);

        context.inputManager.teleportPointerTarget(x, y);

        const flash = context.scene.add
          .circle(x, y, 18, 0x8b5cf6, 0.25)
          .setStrokeStyle(1, 0x22d3ee, 0.85)
          .setDepth(30);

        state.flashes.push(flash);

        const tween = context.scene.tweens.add({
          targets: flash,
          scale: 1.8,
          alpha: 0,
          duration: 360,
          ease: 'Sine.easeOut',
          onComplete: () => {
            flash.destroy();
            const idx = state.flashes.indexOf(flash);
            if (idx !== -1) state.flashes.splice(idx, 1);
          }
        });

        state.lastTween = tween;
      }
    });

    context.chaosEngine?.trackEvent?.(state.event, state);
  },

  deactivate(context, state) {
    state.event?.remove(false);
    state.event = null;
    state.lastTween?.stop?.();
    state.lastTween = null;
    for (const flash of state.flashes ?? []) {
      context?.scene?.tweens?.killTweensOf?.(flash);
      flash?.destroy?.();
    }
    state.flashes = [];
  }
};