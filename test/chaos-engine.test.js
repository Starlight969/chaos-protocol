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
    cameras: {
      main: {
        zoom: 1,
        rotation: 0,
        setRotation(r) { this.rotation = r; }
      }
    },
    time: {
      now: 1000,
      addEvent(config) {
        const event = { paused: false, config, remove() {} };
        events.push(event);
        return event;
      },
      delayedCall() {
        return { paused: false, remove() {} };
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
    },
    physics: {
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
      container: { active: true, setPosition(x, y) { this.x = x; this.y = y; } }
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
      teleportPointerTarget() {}
    },
    arenaManager: {
      bounds: { x: 58, y: 96, width: 844, height: 558 }
    },
    obstacleManager: {
      group: {
        getChildren() {
          return [{ active: true, x: 560, y: 375 }];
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
  assert.equal(compat.areCompatible('inverted-universe', 'ice-age'), true);
  assert.equal(compat.areCompatible('black-hole', 'mirror-mode'), true);
  assert.equal(compat.areCompatible('visual-afterimage', 'crumbling-floor'), true);
});

test('ALL_MUTATIONS exports 40 mutations after Milestone 5C', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  assert.equal(ALL_MUTATIONS.length, 40);

  const ids = new Set();
  for (const mutation of ALL_MUTATIONS) {
    assert.ok(mutation.id, `missing id`);
    assert.ok(mutation.name, `${mutation.id} missing name`);
    assert.ok(mutation.description, `${mutation.id} missing description`);
    assert.ok(mutation.category, `${mutation.id} missing category`);
    assert.equal(typeof mutation.difficulty, 'number', `${mutation.id} missing difficulty`);
    assert.equal(typeof mutation.durationMs, 'number', `${mutation.id} missing durationMs`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} missing activate`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} missing deactivate`);
    assert.equal(ids.has(mutation.id), false, `Duplicate: ${mutation.id}`);
    ids.add(mutation.id);
  }

  const newIds = ['dimension-shift', 'phantom-players', 'screen-inversion', 'pixelation', 'camera-zoom', 'rgb-distortion', 'visual-afterimage', 'temporary-blackout', 'shrinking-world', 'rotating-arena', 'portal-storm', 'safe-zone', 'crumbling-floor', 'magnetic-walls', 'obstacle-rain', 'shifting-boundaries'];
  for (const id of newIds) {
    assert.equal(ids.has(id), true, `Missing ${id}`);
  }

  const visual = ALL_MUTATIONS.filter((m) => m.category === 'visual');
  assert.equal(visual.length, 10, 'Expected 10 visual mutations');

  const environmental = ALL_MUTATIONS.filter((m) => m.category === 'environmental');
  assert.equal(environmental.length, 9, 'Expected 9 environmental mutations');
});

test('all mutations activate and deactivate without throwing', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const context = await createMockContext(42);

  for (const mutation of ALL_MUTATIONS) {
    const freshContext = await createMockContext(42);
    const state = {};
    assert.doesNotThrow(() => mutation.activate(freshContext, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(freshContext, state), `${mutation.id} deactivate threw`);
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
      acceleration: context.inputManager.accelerationOverride,
      mirrorY: context.inputManager.mirrorY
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
