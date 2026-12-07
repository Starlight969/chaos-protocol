import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
}

function createMockBody() {
  return {
    drag: { x: 820, y: 820 },
    maxVelocity: { x: 310, y: 310 },
    bounce: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    setDrag(v) { this.drag.x = v; this.drag.y = v; },
    setMaxVelocity(v) { this.maxVelocity.x = v; this.maxVelocity.y = v; },
    setBounce(x, y = x) { this.bounce.x = x; this.bounce.y = y; }
  };
}

function createMockDisplayObject() {
  return {
    active: true,
    x: 480,
    y: 375,
    alpha: 1,
    angle: 0,
    rotation: 0,
    zoom: 1,
    setStrokeStyle() { return this; },
    setDepth() { return this; },
    setOrigin() { return this; },
    setPosition(x, y) { this.x = x; this.y = y; return this; },
    setScale() { return this; },
    setAlpha(a) { this.alpha = a; return this; },
    setSize() { return this; },
    setFillStyle() { return this; },
    setBlendMode() { return this; },
    setVisible() { return this; },
    setRotation(r) { this.rotation = r; return this; },
    setText() { return this; },
    setColor() { return this; },
    destroy() { this.active = false; }
  };
}

function createMockScene() {
  const events = [];

  return {
    events,
    score: 5000,
    cameras: {
      main: {
        zoom: 1,
        rotation: 0,
        setRotation(r) { this.rotation = r; },
        flash() {}
      }
    },
    time: {
      now: 1000,
      timeScale: 1,
      addEvent(config) {
        const event = { paused: false, elapsed: 0, config, getRepeatCount() { return 0; }, remove() {} };
        events.push(event);
        return event;
      },
      delayedCall() {
        return { paused: false, remove() {} };
      }
    },
    physics: {
      world: { timeScale: 1 },
      add: {
        existing(object) {
          object.body = {
            setAllowGravity() {},
            setImmovable() {},
            setVelocity() {}
          };
        },
        overlap() { return { destroy() {} }; }
      }
    },
    add: {
      circle: createMockDisplayObject,
      rectangle: createMockDisplayObject,
      text: createMockDisplayObject
    },
    tweens: {
      add() { return { stop() {} }; }
    },
    make: {
      graphics() {
        return {
          fillStyle() {},
          fillRect() {},
          fillCircle() {},
          clear() {},
          createGeometryMask() { return {}; },
          destroy() {}
        };
      }
    }
  };
}

async function createMockContext(seed = 123) {
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  const body = createMockBody();
  const scene = createMockScene();

  return {
    scene,
    chaosRandom: new SeededRandom(seed),
    chaosEngine: { trackEvent() {} },
    player: {
      body,
      x: 480,
      y: 375,
      integrity: 3,
      container: {
        active: true,
        x: 480,
        y: 375,
        setPosition(x, y) { this.x = x; this.y = y; }
      }
    },
    inputManager: {
      inverted: false,
      mirrorX: false,
      mirrorY: false,
      diagonalOnly: false,
      controlSwap: false,
      stickyControls: false,
      delayedInputMs: 0,
      echoInput: false,
      echoDelayMs: 220,
      accelerationOverride: null,
      getMovementVector() { return { x: 0, y: 0 }; },
      teleportPointerTarget() {}
    },
    arenaManager: {
      bounds: { x: 58, y: 96, width: 844, height: 558 }
    },
    obstacleManager: {
      group: {
        getChildren() {
          return [
            { active: true, x: 560, y: 375, width: 40, height: 20, alpha: 0.86,
              setAlpha(a) { this.alpha = a; return this; },
              body: { velocity: { x: 90, y: 0 }, setVelocity(vx, vy) { this.velocity.x = vx; this.velocity.y = vy; } }
            }
          ];
        }
      }
    },
    onMutationCollision() {}
  };
}

test('SeededRandom produces deterministic sequences', async () => {
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  const a = new SeededRandom(42);
  const b = new SeededRandom(42);
  for (let i = 0; i < 20; i += 1) assert.equal(a.next(), b.next());
});

test('SeededRandom reset restores original sequence', async () => {
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  const rng = new SeededRandom(99);
  const first = [rng.next(), rng.next(), rng.next()];
  rng.reset();
  const second = [rng.next(), rng.next(), rng.next()];
  assert.deepEqual(first, second);
});

test('MutationRegistry registers and retrieves mutations', async () => {
  const { MutationRegistry } = await load('src/chaos/MutationRegistry.js');
  const reg = new MutationRegistry();
  const stub = { id: 'test-mutation', name: 'Test', category: 'control', difficulty: 1, weight: 1, durationMs: 5000, activate() {}, deactivate() {} };
  reg.register(stub);
  assert.equal(reg.size, 1);
  assert.equal(reg.get('test-mutation').name, 'Test');
  assert.equal(reg.has('test-mutation'), true);
  assert.equal(reg.has('missing'), false);
});

test('MutationRegistry throws on duplicate registration', async () => {
  const { MutationRegistry } = await load('src/chaos/MutationRegistry.js');
  const reg = new MutationRegistry();
  const stub = { id: 'dup', name: 'D', category: 'control', difficulty: 1, weight: 1, durationMs: 5000, activate() {}, deactivate() {} };
  reg.register(stub);
  assert.throws(() => reg.register(stub), /already registered/);
});

test('MutationCompatibility blocks incompatible pairs', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();
  assert.equal(compat.areCompatible('inverted-universe', 'mirror-mode'), false);
  assert.equal(compat.areCompatible('black-hole', 'magnetic-attraction'), false);
  assert.equal(compat.areCompatible('shrinking-world', 'shifting-boundaries'), false);
  assert.equal(compat.areCompatible('rotating-arena', 'camera-zoom'), false);
  assert.equal(compat.areCompatible('spotlight', 'temporary-blackout'), false);
  assert.equal(compat.areCompatible('safe-zone', 'portal-storm'), false);
  assert.equal(compat.areCompatible('keyboard-roulette', 'control-swap'), false);
  assert.equal(compat.areCompatible('time-warp', 'sudden-speed-burst'), false);
  assert.equal(compat.areCompatible('fake-countdown', 'false-victory'), false);
  assert.equal(compat.areCompatible('delayed-obstacles', 'moving-obstacles'), false);
  assert.equal(compat.areCompatible('double-vision', 'screen-inversion'), false);
  assert.equal(compat.areCompatible('inverted-universe', 'ice-age'), true);
  assert.equal(compat.areCompatible('keyboard-roulette', 'time-warp'), true);
  assert.equal(compat.areCompatible('deja-vu', 'sudden-speed-burst'), true);
  assert.equal(compat.areCompatible('rule-debt', 'delayed-obstacles'), true);
});

test('ALL_MUTATIONS exports exactly 50 mutations after Milestone 5D', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  assert.equal(ALL_MUTATIONS.length, 50);

  const ids = new Set();
  for (const mutation of ALL_MUTATIONS) {
    assert.ok(mutation.id, 'missing id');
    assert.ok(mutation.name, `${mutation.id} missing name`);
    assert.ok(mutation.description, `${mutation.id} missing description`);
    assert.ok(mutation.category, `${mutation.id} missing category`);
    assert.equal(typeof mutation.difficulty, 'number', `${mutation.id} missing difficulty`);
    assert.equal(typeof mutation.durationMs, 'number', `${mutation.id} missing durationMs`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} missing activate`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} missing deactivate`);
    assert.equal(ids.has(mutation.id), false, `Duplicate id: ${mutation.id}`);
    ids.add(mutation.id);
  }

  const newIds = ['keyboard-roulette', 'moving-obstacles', 'fake-countdown', 'false-victory', 'deja-vu', 'rule-debt', 'time-warp', 'double-vision', 'delayed-obstacles', 'sudden-speed-burst'];
  for (const id of newIds) {
    assert.equal(ids.has(id), true, `Missing 5D mutation: ${id}`);
  }

  const byCategory = {};
  for (const m of ALL_MUTATIONS) {
    byCategory[m.category] = (byCategory[m.category] ?? 0) + 1;
  }

  assert.equal(byCategory.control, 12, 'Expected 12 control mutations');
  assert.equal(byCategory.physics, 10, 'Expected 10 physics mutations');
  assert.equal(byCategory.visual, 10, 'Expected 10 visual mutations');
  assert.equal(byCategory.environmental, 10, 'Expected 10 environmental mutations');
  assert.equal(byCategory.deception, 8, 'Expected 8 deception mutations');
});

test('all 50 mutations activate and deactivate without throwing', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  for (const mutation of ALL_MUTATIONS) {
    const context = await createMockContext(42);
    const state = {};
    assert.doesNotThrow(() => mutation.activate(context, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(context, state), `${mutation.id} deactivate threw`);
  }
});

test('physics mutations restore body state exactly', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const physics = ALL_MUTATIONS.filter((m) => m.category === 'physics');

  for (const mutation of physics) {
    const context = await createMockContext(77);
    const before = {
      drag: context.player.body.drag.x,
      maxVelocity: context.player.body.maxVelocity.x,
      bounce: context.player.body.bounce.x,
      acceleration: context.inputManager.accelerationOverride
    };
    const state = {};
    mutation.activate(context, state);
    mutation.deactivate(context, state);
    assert.equal(context.player.body.drag.x, before.drag, `${mutation.id} left drag modified`);
    assert.equal(context.player.body.maxVelocity.x, before.maxVelocity, `${mutation.id} left maxVelocity modified`);
    assert.equal(context.player.body.bounce.x, before.bounce, `${mutation.id} left bounce modified`);
    assert.equal(context.inputManager.accelerationOverride, before.acceleration, `${mutation.id} left acceleration modified`);
  }
});

test('environmental mutations restore arena bounds on deactivate', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const boundsAltering = ['shrinking-world', 'shifting-boundaries'];

  for (const id of boundsAltering) {
    const mutation = ALL_MUTATIONS.find((m) => m.id === id);
    assert.ok(mutation, `${id} not found`);
    const context = await createMockContext(99);
    const originalBounds = { ...context.arenaManager.bounds };
    const state = {};
    mutation.activate(context, state);
    mutation.deactivate(context, state);
    assert.deepEqual(context.arenaManager.bounds, originalBounds, `${id} did not restore bounds`);
  }
});

test('time-warp restores timeScale on deactivate', async () => {
  const { timeWarp } = await load('src/chaos/mutations/time-warp.js');
  const context = await createMockContext(55);
  context.scene.time.timeScale = 1;
  context.scene.physics.world.timeScale = 1;
  const state = {};
  timeWarp.activate(context, state);
  timeWarp.deactivate(context, state);
  assert.equal(context.scene.time.timeScale, 1, 'time-warp did not restore timeScale');
  assert.equal(context.scene.physics.world.timeScale, 1, 'time-warp did not restore physics timeScale');
});

test('keyboard-roulette restores getMovementVector on deactivate', async () => {
  const { keyboardRoulette } = await load('src/chaos/mutations/keyboard-roulette.js');
  const context = await createMockContext(11);
  const original = context.inputManager.getMovementVector;
  const state = {};
  keyboardRoulette.activate(context, state);
  assert.notEqual(context.inputManager.getMovementVector, original, 'keyboard-roulette did not replace getMovementVector');
  keyboardRoulette.deactivate(context, state);
  assert.equal(context.inputManager.getMovementVector, original, 'keyboard-roulette did not restore getMovementVector');
});

test('moving-obstacles restores hazard velocities on deactivate', async () => {
  const { movingObstacles } = await load('src/chaos/mutations/moving-obstacles.js');
  const context = await createMockContext(33);
  const hazard = context.obstacleManager.group.getChildren()[0];
  const originalVx = hazard.body.velocity.x;
  const state = {};
  movingObstacles.activate(context, state);
  movingObstacles.deactivate(context, state);
  assert.equal(hazard.body.velocity.x, originalVx, 'moving-obstacles did not restore vx');
});

test('black hole determinism by seed', async () => {
  const { blackHole } = await load('src/chaos/mutations/black-hole.js');
  const ctxA = await createMockContext(2024);
  const ctxB = await createMockContext(2024);
  const stA = {}; const stB = {};
  blackHole.activate(ctxA, stA);
  blackHole.activate(ctxB, stB);
  assert.deepEqual(stA.centre, stB.centre);
  blackHole.deactivate(ctxA, stA);
  blackHole.deactivate(ctxB, stB);
});

test('sudden-speed-burst applies non-zero velocity on activate', async () => {
  const { suddenSpeedBurst } = await load('src/chaos/mutations/sudden-speed-burst.js');
  const context = await createMockContext(7);
  context.player.body.velocity.x = 0;
  context.player.body.velocity.y = 0;
  const state = {};
  suddenSpeedBurst.activate(context, state);
  const speed = Math.hypot(context.player.body.velocity.x, context.player.body.velocity.y);
  assert.ok(speed > 0, 'sudden-speed-burst did not apply velocity');
  suddenSpeedBurst.deactivate(context, state);
});
