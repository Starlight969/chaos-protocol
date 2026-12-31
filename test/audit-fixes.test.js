import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
}

function createFakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

test('ChaosEngine reserves warning slots and never exceeds maxActive or activates incompatible pairs', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const events = [];
  const scene = {
    time: {
      delayedCall(delay, cb) {
        const ev = { delay, cb, paused: false, removed: false, remove() { this.removed = true; } };
        events.push(ev);
        return ev;
      },
      addEvent() {
        return { paused: false, removed: false, remove() { this.removed = true; } };
      }
    },
    add: {
      rectangle: () => ({ setStrokeStyle() { return this; }, setDepth() { return this; }, destroy() {} }),
      circle: () => ({ setStrokeStyle() { return this; }, setDepth() { return this; }, destroy() {} }),
      text: () => ({ setOrigin() { return this; }, setDepth() { return this; }, setText() { return this; }, destroy() {} })
    },
    tweens: { add: () => ({ stop() {} }), killTweensOf() {} },
    cameras: { main: { zoom: 1, rotation: 0 } }
  };

  const engine = new ChaosEngine(scene, {
    seed: 42,
    maxActive: 1,
    allowedMutationIds: ['moon-gravity', 'zero-gravity'],
    mutationIntervalMinMs: 1000,
    mutationIntervalMaxMs: 1000,
    warningDurationMs: 2200,
    context: {
      scene,
      player: {
        body: { maxVelocity: { x: 310, y: 310 }, drag: { x: 820 }, setMaxVelocity() {}, setDrag() {} }
      },
      inputManager: {},
      arenaManager: { bounds: { x: 58, y: 96, width: 844, height: 558 } },
      obstacleManager: {}
    }
  });

  engine.enabled = true;
  engine.triggerMutation();
  engine.triggerMutation();

  for (const ev of [...events]) {
    if (ev.delay === 2200 && !ev.removed) ev.cb();
  }

  assert.equal(engine.activeCount, 1);

  // Even if activateMutation is invoked directly with an incompatible mutation, guard blocks it.
  const other = engine.registry.get(engine.getActiveIds()[0] === 'moon-gravity' ? 'zero-gravity' : 'moon-gravity');
  engine.activateMutation(other);
  assert.equal(engine.activeCount, 1);
  engine.destroy();
});

test('ChaosEngine scopes addChaosEvent calls to mutation state and removes them on deactivation', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  let removed = false;
  const fakeEvent = { paused: false, remove() { removed = true; } };
  const scene = {
    time: {
      delayedCall() { return { paused: false, remove() {} }; }
    }
  };

  const engine = new ChaosEngine(scene, { seed: 7 });
  engine.enabled = true;
  engine.activateMutation({
    id: 'scoped-event-test',
    durationMs: 0,
    activate(context) {
      context.addChaosEvent(fakeEvent);
    },
    deactivate() {}
  });

  assert.equal(engine.pendingEvents.has(fakeEvent), false);
  engine.deactivateMutation('scoped-event-test');
  assert.equal(removed, true);
  engine.destroy();
});

test('spotlight attaches an inverted geometry mask and cleans it up on deactivate', async () => {
  const { spotlight } = await load('src/chaos/mutations/spotlight.js');
  let appliedMask = null;
  let clearedMask = false;
  let maskDestroyed = false;

  const maskObj = { invertAlpha: false, destroy() { maskDestroyed = true; } };
  const scene = {
    make: {
      graphics: () => ({
        fillStyle() {},
        fillCircle() {},
        clear() {},
        createGeometryMask: () => maskObj,
        destroy() {}
      })
    },
    add: {
      rectangle: () => ({
        setDepth() { return this; },
        setMask(m) { appliedMask = m; return this; },
        clearMask() { clearedMask = true; return this; },
        destroy() {}
      })
    },
    time: { addEvent: () => ({ remove() {} }) }
  };

  const state = {};
  spotlight.activate({ scene, player: { x: 200, y: 300, container: { active: true } }, chaosEngine: { trackEvent() {} } }, state);

  assert.equal(appliedMask, maskObj);
  assert.equal(maskObj.invertAlpha, true);

  spotlight.deactivate({ scene }, state);
  assert.equal(clearedMask, true);
  assert.equal(maskDestroyed, true);
});

test('screen-inversion uses WebGL ColorMatrix postFX instead of Canvas-only blend mode when available', async () => {
  const { screenInversion } = await load('src/chaos/mutations/screen-inversion.js');
  let negativeCalls = 0;
  let resetCalls = 0;
  let removedFx = null;
  let tickCallback = null;

  const fx = {
    negative() { negativeCalls += 1; },
    reset() { resetCalls += 1; }
  };
  const scene = {
    renderer: { type: 2 },
    cameras: {
      main: {
        postFX: {
          addColorMatrix: () => fx,
          remove(target) { removedFx = target; }
        }
      }
    },
    time: {
      addEvent(cfg) {
        tickCallback = cfg.callback;
        return { remove() {} };
      }
    }
  };

  const state = {};
  screenInversion.activate({ scene, chaosEngine: { trackEvent() {} } }, state);
  assert.equal(state.overlay, null);
  assert.equal(state.fx, fx);

  tickCallback();
  assert.equal(negativeCalls, 1);
  tickCallback();
  assert.equal(resetCalls, 2);

  screenInversion.deactivate({ scene }, state);
  assert.equal(removedFx, fx);
});

test('pixelation uses a single Graphics object instead of creating thousands of rectangles', async () => {
  const { pixelation } = await load('src/chaos/mutations/pixelation.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  let graphicsCreated = 0;
  let rectsCreated = 0;
  let alphaUpdates = [];

  const scene = {
    add: {
      graphics: () => {
        graphicsCreated += 1;
        return {
          setDepth() { return this; },
          fillStyle() { return this; },
          fillRect() { return this; },
          setAlpha(a) { alphaUpdates.push(a); return this; },
          destroy() {}
        };
      },
      rectangle: () => { rectsCreated += 1; return {}; }
    },
    time: { addEvent: () => ({ remove() {} }) }
  };

  const state = {};
  pixelation.activate({
    scene,
    chaosRandom: new SeededRandom(1),
    arenaManager: { bounds: { x: 58, y: 96, width: 844, height: 558 } },
    chaosEngine: { trackEvent() {} }
  }, state);

  assert.equal(graphicsCreated, 1);
  assert.equal(rectsCreated, 0);
  pixelation.deactivate({ scene }, state);
});

test('rule-debt doubles ScoreManager collision penalties and restores multiplier', async () => {
  const { ruleDebt } = await load('src/chaos/mutations/rule-debt.js');
  const { ScoreManager } = await load('src/systems/ScoreManager.js');

  const scoreManager = new ScoreManager({ difficulty: 1, targetDurationSeconds: 60 });
  const scene = {
    add: { text: () => ({ setOrigin() { return this; }, setDepth() { return this; }, setText() { return this; }, destroy() {} }) },
    tweens: { add: () => ({ stop() {} }) },
    time: { addEvent: () => ({ remove() {}, getRepeatCount: () => 5 }) }
  };

  const state = {};
  ruleDebt.activate({ scene, scoreManager, chaosEngine: { trackEvent() {} } }, state);
  assert.equal(scoreManager.collisionPenaltyMultiplier, 2);

  scoreManager.recordCollision(1);
  assert.equal(scoreManager.collisions, 1);
  assert.equal(scoreManager.effectiveCollisionPenalties, 2);
  assert.equal(Number(scoreManager.getCollisionFactor().toFixed(2)), 0.64);

  ruleDebt.deactivate({ scene, scoreManager }, state);
  assert.equal(scoreManager.collisionPenaltyMultiplier, 1);
});

test('moon-gravity reduces top speed instead of increasing it', async () => {
  const { moonGravity } = await load('src/chaos/mutations/moon-gravity.js');
  let maxSpeed = 310;
  let drag = 820;
  const player = {
    body: {
      maxVelocity: { x: 310, y: 310 },
      drag: { x: 820, y: 820 },
      setMaxVelocity(v) { maxSpeed = v; this.maxVelocity.x = v; this.maxVelocity.y = v; },
      setDrag(v) { drag = v; this.drag.x = v; this.drag.y = v; }
    }
  };
  const state = {};
  moonGravity.activate({ player }, state);
  assert.ok(maxSpeed < 310, `expected reduced max speed, got ${maxSpeed}`);
  assert.ok(drag < 820);
  moonGravity.deactivate({ player }, state);
  assert.equal(maxSpeed, 310);
  assert.equal(drag, 820);
});

test('prefersReducedMotion honors OS setting until user saves an explicit override', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const { prefersReducedMotion } = await load('src/ui/effects.js');

  const manager = new SettingsManager(createFakeStorage());
  const scope = {
    CHAOS_PROTOCOL: { settingsManager: manager, settings: manager.values },
    matchMedia: (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' })
  };

  assert.equal(manager.hasExplicitReducedMotion, false);
  assert.equal(prefersReducedMotion(scope), true);

  manager.set('reducedMotion', false);
  assert.equal(manager.hasExplicitReducedMotion, true);
  assert.equal(prefersReducedMotion(scope), false);

  manager.reset();
  assert.equal(manager.hasExplicitReducedMotion, false);
  assert.equal(prefersReducedMotion(scope), true);
});

test('ChallengeHistory tie comparator is antisymmetric and latestIsBest ignores equal timestamps', async () => {
  const { ChallengeHistory } = await load('src/systems/ChallengeHistory.js');
  const history = new ChallengeHistory(createFakeStorage());
  const ts = '2026-12-24T00:00:00.000Z';

  history.recordAttempt('CP1-00000001', { score: 5000, survivalMs: 30000, collisions: 1, recordedAt: ts });
  history.recordAttempt('CP1-00000001', { score: 3000, survivalMs: 20000, collisions: 2, recordedAt: ts });

  const comparison = history.getComparison('CP1-00000001');
  assert.equal(comparison.latestIsBest, false);
  assert.equal(comparison.best.score, 5000);

  const tiedHistory = new ChallengeHistory(createFakeStorage());
  tiedHistory.recordAttempt('CP1-00000002', { score: 4000, survivalMs: 20000, collisions: 1, recordedAt: ts });
  tiedHistory.recordAttempt('CP1-00000002', { score: 4000, survivalMs: 20000, collisions: 1, recordedAt: ts });
  assert.equal(tiedHistory.getRankedAttempts('CP1-00000002').length, 2);
});

test('ChallengeManager rejects pools that cannot form a compatible stack', async () => {
  const { createChallenge } = await load('src/systems/ChallengeManager.js');
  assert.throws(
    () =>
      createChallenge({
        selectedMutationIds: ['moon-gravity', 'reverse-gravity', 'zero-gravity'],
        maxActiveMutations: 3
      }),
    /compatible stack/i
  );
});

test('RuntimeState sanitizes corrupted modeBests entries', async () => {
  const { RuntimeState } = await load('src/systems/RuntimeState.js');
  const storage = createFakeStorage({
    'chaos-protocol-mode-bests-v1': JSON.stringify({
      classic: { score: 'corrupt', survivalMs: -500, completed: 'yes' },
      broken: 'not-an-object'
    })
  });

  const runtime = new RuntimeState(storage);
  assert.deepEqual(runtime.getModeBest('classic'), {
    score: 0,
    survivalMs: 0,
    completed: false
  });
});

test('moving-obstacles preserves bounced velocity sign on deactivate', async () => {
  const { movingObstacles } = await load('src/chaos/mutations/moving-obstacles.js');
  const hazard = {
    active: true,
    alpha: 0.86,
    setAlpha(a) { this.alpha = a; return this; },
    body: {
      velocity: { x: 90, y: 0 },
      setVelocity(vx, vy) { this.velocity.x = vx; this.velocity.y = vy; }
    }
  };
  const scene = { time: { addEvent: () => ({ remove() {} }) } };
  const context = {
    scene,
    obstacleManager: { group: { getChildren: () => [hazard] } },
    chaosEngine: { trackEvent() {} }
  };

  const state = {};
  movingObstacles.activate(context, state);
  assert.equal(hazard.body.velocity.x, 180);

  // Simulate wall bounce reversing direction while mutation is active.
  hazard.body.velocity.x = -180;
  movingObstacles.deactivate(context, state);
  assert.equal(hazard.body.velocity.x, -90);
});

test('shifting-boundaries stays inside playable canvas bounds', async () => {
  const { shiftingBoundaries } = await load('src/chaos/mutations/shifting-boundaries.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  const bounds = { x: 58, y: 96, width: 844, height: 558 };
  let shiftFn = null;

  const scene = {
    add: {
      rectangle: () => ({
        setStrokeStyle() { return this; },
        setDepth() { return this; },
        setPosition() { return this; },
        setSize() { return this; },
        destroy() {}
      })
    },
    time: {
      addEvent(cfg) {
        shiftFn = cfg.callback;
        return { remove() {} };
      }
    }
  };

  const state = {};
  shiftingBoundaries.activate({
    scene,
    chaosRandom: new SeededRandom(12345),
    arenaManager: { bounds },
    chaosEngine: { trackEvent() {} }
  }, state);

  for (let i = 0; i < 50; i += 1) {
    shiftFn();
    assert.ok(bounds.x >= 24, `x too small: ${bounds.x}`);
    assert.ok(bounds.y >= 92, `y too small: ${bounds.y}`);
    assert.ok(bounds.x + bounds.width <= 936, `right out of bounds: ${bounds.x + bounds.width}`);
    assert.ok(bounds.y + bounds.height <= 660, `bottom out of bounds: ${bounds.y + bounds.height}`);
  }

  shiftingBoundaries.deactivate({ scene, arenaManager: { bounds } }, state);
  assert.deepEqual(bounds, { x: 58, y: 96, width: 844, height: 558 });
});

test('GameScene guards mutation HUD updates and marks shutdown before destroying chaosEngine', () => {
  const source = fs.readFileSync(path.join(root, 'src/scenes/GameScene.js'), 'utf8');

  assert.ok(source.includes("if (this.roundState === 'shutdown')"));
  assert.ok(source.includes('if (!this.mutationHud?.active)'));

  const shutdownStart = source.indexOf('shutdownScene() {');
  assert.ok(shutdownStart !== -1);
  const shutdownBody = source.slice(shutdownStart);
  const markShutdown = shutdownBody.indexOf("this.roundState = 'shutdown'");
  const clearHud = shutdownBody.indexOf('this.mutationHud = null');
  const destroyEngine = shutdownBody.indexOf('this.chaosEngine?.destroy()');

  assert.ok(markShutdown !== -1 && markShutdown < destroyEngine);
  assert.ok(clearHud !== -1 && clearHud < destroyEngine);
});
