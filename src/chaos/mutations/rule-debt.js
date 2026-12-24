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
    const scoreManager = context.scoreManager ?? scene?.scoreManager ?? null;

    state.scoreManager = scoreManager;
    state.previousPenaltyMultiplier =
      scoreManager && 'collisionPenaltyMultiplier' in scoreManager
        ? scoreManager.collisionPenaltyMultiplier
        : null;
    state.patchedGameScene = null;

    if (scoreManager && 'collisionPenaltyMultiplier' in scoreManager) {
      scoreManager.collisionPenaltyMultiplier = 2;
    }

    if (scene?.score !== undefined && typeof scene.handlePlayerHazardCollision === 'function') {
      state.originalHandleCollision = scene.handlePlayerHazardCollision;

      scene.handlePlayerHazardCollision = (hazard) => {
        if (state.originalHandleCollision) {
          const scoreBefore = scene.score;
          state.originalHandleCollision.call(scene, hazard);
          const delta = scoreBefore - scene.score;

          if (delta > 0) {
            scene.score = Math.max(0, scene.score - delta);
          }
        }
      };

      state.patchedGameScene = scene;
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
          const remaining = state.countEvent?.getRepeatCount?.() ?? 0;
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

    if (state.scoreManager && state.previousPenaltyMultiplier !== null) {
      state.scoreManager.collisionPenaltyMultiplier = state.previousPenaltyMultiplier;
    }
    state.scoreManager = null;
    state.previousPenaltyMultiplier = null;

    if (state.patchedGameScene && state.originalHandleCollision) {
      state.patchedGameScene.handlePlayerHazardCollision = state.originalHandleCollision;
      state.originalHandleCollision = null;
      state.patchedGameScene = null;
    }
  }
};
