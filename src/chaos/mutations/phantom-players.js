export const phantomPlayers = {
  id: 'phantom-players',
  name: 'PHANTOM PLAYERS',
  description: 'Ghost decoys appear and mimic your movement.',
  category: 'visual',
  difficulty: 3,
  weight: 0.95,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const count = random.intBetween(2, 4);

    state.phantoms = [];

    for (let index = 0; index < count; index += 1) {
      const offsetX = random.between(-140, 140);
      const offsetY = random.between(-140, 140);

      const ring = scene.add
        .circle(context.player.x + offsetX, context.player.y + offsetY, 25)
        .setStrokeStyle(2, 0x8b5cf6, 0.55)
        .setDepth(3);

      const core = scene.add
        .circle(context.player.x + offsetX, context.player.y + offsetY, 18, 0x8b5cf6, 0.28)
        .setDepth(3);

      state.phantoms.push({ ring, core, offsetX, offsetY });
    }

    state.followEvent = scene.time.addEvent({
      delay: 48,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) {
          return;
        }

        for (const phantom of state.phantoms) {
          phantom.ring.setPosition(
            context.player.x + phantom.offsetX,
            context.player.y + phantom.offsetY
          );
          phantom.core.setPosition(
            context.player.x + phantom.offsetX,
            context.player.y + phantom.offsetY
          );
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.followEvent, state);
  },

  deactivate(_context, state) {
    state.followEvent?.remove(false);
    state.followEvent = null;

    for (const phantom of state.phantoms ?? []) {
      phantom.ring?.destroy();
      phantom.core?.destroy();
    }

    state.phantoms = [];
  }
};
