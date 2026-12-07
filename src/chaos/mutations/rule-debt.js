export const ruleDebt = {
  id: 'rule-debt',
  name: 'RULE DEBT',
  description: 'Each collision for the next 10 seconds costs double score.',
  category: 'deception',
  difficulty: 4,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;

    state.previousPenaltyMultiplier = context.scoreManager?.collisionPenaltyMultiplier ?? null;
    state.patchedGameScene = null;

    const gameScene = context.scene;

    if (gameScene?.score !== undefined) {
      state.originalHandleCollision = gameScene.handlePlayerHazardCollision?.bind(gameScene);

      gameScene.handlePlayerHazardCollision = (hazard) => {
        if (state.originalHandleCollision) {
          const scoreBefore = gameScene.score;
          state.originalHandleCollision(hazard);
          const delta = scoreBefore - gameScene.score;

          if (delta > 0) {
            gameScene.score = Math.max(0, gameScene.score - delta);
          }
        }
      };

      state.patchedGameScene = gameScene;
    }

    state.banner = scene.add
      .text(480, 668, 'RULE DEBT: DOUBLE PENALTY ACTIVE', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#ff416c',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(10);

    state.pulseTween = scene.tweens.add({
      targets: state.banner,
      alpha: 0.4,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.countEvent = scene.time.addEvent({
      delay: 1000,
      repeat: 9,
      callback: () => {
        if (state.banner?.active) {
          const remaining = 10 - (state.countEvent?.getRepeatCount?.() ?? 0);
          state.banner.setText(`RULE DEBT: DOUBLE PENALTY — ${remaining}s`);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.countEvent, state);
  },

  deactivate(_context, state) {
    state.countEvent?.remove(false);
    state.countEvent = null;

    state.pulseTween?.stop();
    state.pulseTween = null;

    state.banner?.destroy();
    state.banner = null;

    if (state.patchedGameScene && state.originalHandleCollision) {
      state.patchedGameScene.handlePlayerHazardCollision = state.originalHandleCollision;
      state.originalHandleCollision = null;
      state.patchedGameScene = null;
    }
  }
};
