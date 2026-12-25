export const movingObstacles = {
  id: 'moving-obstacles',
  name: 'MOVING OBSTACLES',
  description: 'Static beacons launch and all hazards surge to twice their normal speed.',
  category: 'environmental',
  difficulty: 3,
  weight: 1,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const group = context.obstacleManager?.group;
    const random = context.chaosRandom;
    state.originalVelocities = [];
    state.badge = null;

    if (!group) {
      return;
    }

    const children = group.getChildren();
    children.forEach((hazard, index) => {
      if (!hazard?.body) {
        return;
      }

      const vx = hazard.body.velocity?.x ?? 0;
      const vy = hazard.body.velocity?.y ?? 0;
      const wasStatic = vx === 0 && vy === 0 && hazard.chaosMotion !== 'orbit' && hazard.chaosMotion !== 'pendulum';
      const prevSpeedMult = hazard.chaosSpeedMultiplier ?? 1;
      const prevMoves = 'moves' in hazard.body ? hazard.body.moves : undefined;
      const prevStroke = hazard.chaosMotion === 'static' ? 0x22d3ee : 0xf5f5f7;

      state.originalVelocities.push({
        hazard,
        vx,
        vy,
        wasStatic,
        prevSpeedMult,
        prevMoves,
        prevStroke
      });

      if (hazard.chaosMotion === 'orbit' || hazard.chaosMotion === 'pendulum') {
        hazard.chaosSpeedMultiplier = prevSpeedMult * 2;
      } else if (wasStatic) {
        if ('enable' in hazard.body) hazard.body.enable = true;
        if (typeof hazard.body.setMoves === 'function') {
          hazard.body.setMoves(true);
        } else if ('moves' in hazard.body) {
          hazard.body.moves = true;
        }
        const angle = random ? random.between(0, Math.PI * 2) : (index * 1.15 + 0.6);
        const speed = 158;
        hazard.chaosSpeedMultiplier = 2;
        hazard.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      } else {
        if ('enable' in hazard.body) hazard.body.enable = true;
        if (typeof hazard.body.setMoves === 'function') {
          hazard.body.setMoves(true);
        } else if ('moves' in hazard.body) {
          hazard.body.moves = true;
        }
        hazard.chaosSpeedMultiplier = prevSpeedMult * 2;
        hazard.body.setVelocity(vx * 2, vy * 2);
      }

      hazard.setStrokeStyle?.(2, 0xfbbf24, 0.95);
    });

    if (context.scene?.add?.text) {
      state.badge = context.scene.add
        .text(480, 114, 'OBSTACLE SURGE x2', {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fbbf24',
          letterSpacing: 2
        })
        .setOrigin(0.5)
        .setDepth(10);
    }

    state.flashEvent = context.scene.time.addEvent({
      delay: 180,
      repeat: -1,
      callback: () => {
        for (const { hazard } of state.originalVelocities) {
          if (hazard?.active) {
            hazard.setAlpha(hazard.alpha > 0.7 ? 0.58 : 0.94);
          }
        }
        if (state.badge?.active) {
          state.badge.setAlpha(state.badge.alpha > 0.7 ? 0.45 : 1);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.flashEvent, state);
  },

  deactivate(_context, state) {
    state.flashEvent?.remove(false);
    state.flashEvent = null;

    state.badge?.destroy?.();
    state.badge = null;

    for (const entry of state.originalVelocities ?? []) {
      const { hazard, vx, vy, wasStatic, prevSpeedMult, prevMoves, prevStroke } = entry;
      if (!hazard?.body || !hazard.active) continue;

      hazard.chaosSpeedMultiplier = prevSpeedMult ?? 1;

      if (hazard.chaosMotion === 'orbit' || hazard.chaosMotion === 'pendulum') {
        // Parametric hazard speed automatically returns via chaosSpeedMultiplier.
      } else if (wasStatic) {
        hazard.body.setVelocity(0, 0);
      } else {
        const signX = hazard.body.velocity.x === 0 ? 1 : Math.sign(hazard.body.velocity.x);
        const signY = hazard.body.velocity.y === 0 ? 1 : Math.sign(hazard.body.velocity.y);
        hazard.body.setVelocity(Math.abs(vx) * signX, Math.abs(vy) * signY);
      }

      if (prevMoves !== undefined) {
        if (typeof hazard.body.setMoves === 'function') {
          hazard.body.setMoves(prevMoves);
        } else {
          hazard.body.moves = prevMoves;
        }
      }

      hazard.setStrokeStyle?.(hazard.chaosMotion === 'static' ? 2 : 1, prevStroke, hazard.chaosMotion === 'static' ? 0.72 : 0.32);
      hazard.setAlpha(0.88);
    }

    state.originalVelocities = [];
  }
};
