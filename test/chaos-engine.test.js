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
    setDrag(v) {
      this.drag.x = v;
      this.drag.y = v;
    },
    setMaxVelocity(v) {
      this.maxVelocity.x = v;
      this.maxVelocity.y = v;
    },
    setBounce(x, y = x) {
      this.bounce.x = x;
      this.bounce.y = y;
    }
  };
}

function createMockDisplayObject() {
  return {
    active: true,
    setStrokeStyle() { return this; },
    setDepth() { return this; },
    setOrigin() { return this; },
    setPosition() { return this; },
    setScale() { return this; },
    setAlpha() { return this; },
    setText() { return this; },
    setColor() { return this; },
    destroy() { this.active = false; }
  };
}

function createMockScene() {
  const events = [];

  return {
    events,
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
      add() {
        return { stop() {} };
      }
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
        existing() {},
        overlap() { return { destroy() {} }; }
      }
    }
  };
}

function createMockContext(seed = 123) {
  return load('src/chaos/SeededRandom.js').then(({ SeededRandom }) => {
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
        container: { active: true }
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
  });
}

test('SeededRandom produces deterministic sequences', async () => {
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');
  const a = new SeededRandom(42);
  const b = new SeededRandom(42);

  for (let i = 0; i < 20; i += 1) {
    assert.equal(a.next(), b.next());
  }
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

  const stub = {
    id: 'test-mutation',
    name: 'Test',
    category: 'control',
    difficulty: 1,
    weight: 1,
    durationMs: 5000,
    activate() {},
    deactivate() {}
  };

  reg.register(stub);

  assert.equal(reg.size, 1);
  assert.equal(reg.get('test-mutation').name, 'Test');
  assert.equal(reg.has('test-mutation'), true);
  assert.equal(reg.has('missing'), false);
});

test('MutationRegistry throws on duplicate registration', async () => {
  const { MutationRegistry } = await load('src/chaos/MutationRegistry.js');
  const reg = new MutationRegistry();
  const stub = {
    id: 'dup',
    name: 'D',
    category: 'control',
    difficulty: 1,
    weight: 1,
    durationMs: 5000,
    activate() {},
    deactivate() {}
  };

  reg.register(stub);

  assert.throws(() => reg.register(stub), /already registered/);
});

test('MutationCompatibility blocks incompatible pairs', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();

  assert.equal(compat.areCompatible('inverted-universe', 'mirror-mode'), false);
  assert.equal(compat.areCompatible('moon-gravity', 'zero-gravity'), false);
  assert.equal(compat.areCompatible('delayed-input', 'echo-input'), false);
  assert.equal(compat.areCompatible('control-swap', 'diagonal-only'), false);
  assert.equal(compat.areCompatible('black-hole', 'magnetic-attraction'), false);
  assert.equal(compat.areCompatible('magnetic-attraction', 'magnetic-repulsion'), false);
  assert.equal(compat.areCompatible('pinball-physics', 'ice-age'), false);
  assert.equal(compat.areCompatible('variable-speed', 'random-sensitivity'), false);
  assert.equal(compat.areCompatible('inverted-universe', 'ice-age'), true);
  assert.equal(compat.areCompatible('black-hole', 'mirror-mode'), true);
});

test('MutationCompatibility filterCompatible rejects when any active conflict', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();

  assert.equal(compat.filterCompatible('mirror-mode', ['ice-age', 'inverted-universe']), false);
  assert.equal(compat.filterCompatible('ice-age', ['mirror-mode']), true);
  assert.equal(compat.filterCompatible('super-bounce', ['pinball-physics']), false);
});

test('ALL_MUTATIONS exports 24 mutations after Milestone 5B', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  assert.equal(ALL_MUTATIONS.length, 24);

  const ids = new Set();

  for (const mutation of ALL_MUTATIONS) {
    assert.ok(mutation.id, `${mutation.id} missing id`);
    assert.ok(mutation.name, `${mutation.id} missing name`);
    assert.ok(mutation.description, `${mutation.id} missing description`);
    assert.ok(mutation.category, `${mutation.id} missing category`);
    assert.equal(typeof mutation.difficulty, 'number', `${mutation.id} missing difficulty`);
    assert.equal(typeof mutation.durationMs, 'number', `${mutation.id} missing durationMs`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} missing activate`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} missing deactivate`);
    assert.equal(ids.has(mutation.id), false, `Duplicate mutation id: ${mutation.id}`);
    ids.add(mutation.id);
  }

  for (const id of [
    'black-hole',
    'pinball-physics',
    'super-bounce',
    'magnetic-attraction',
    'magnetic-repulsion',
    'variable-speed'
  ]) {
    assert.equal(ids.has(id), true, `Missing ${id}`);
  }

  const physics = ALL_MUTATIONS.filter((mutation) => mutation.category === 'physics');
  assert.equal(physics.length, 10, 'Expected 10 physics mutations');
});

test('control mutations activate and deactivate safely', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const context = await createMockContext();

  const controlMutations = ALL_MUTATIONS.filter((mutation) => mutation.category === 'control');

  for (const mutation of controlMutations) {
    const state = {};
    assert.doesNotThrow(() => mutation.activate(context, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(context, state), `${mutation.id} deactivate threw`);
  }
});

test('physics mutations restore the player body exactly after deactivation', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const context = await createMockContext(77);

  const physicsMutations = ALL_MUTATIONS.filter((mutation) => mutation.category === 'physics');

  for (const mutation of physicsMutations) {
    const before = {
      drag: context.player.body.drag.x,
      maxVelocity: context.player.body.maxVelocity.x,
      bounce: context.player.body.bounce.x,
      acceleration: context.inputManager.accelerationOverride,
      mirrorY: context.inputManager.mirrorY
    };

    const state = {};
    assert.doesNotThrow(() => mutation.activate(context, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(context, state), `${mutation.id} deactivate threw`);

    assert.equal(context.player.body.drag.x, before.drag, `${mutation.id} left drag modified`);
    assert.equal(context.player.body.maxVelocity.x, before.maxVelocity, `${mutation.id} left maxVelocity modified`);
    assert.equal(context.player.body.bounce.x, before.bounce, `${mutation.id} left bounce modified`);
    assert.equal(context.inputManager.accelerationOverride, before.acceleration, `${mutation.id} left acceleration modified`);
    assert.equal(context.inputManager.mirrorY, before.mirrorY, `${mutation.id} left mirrorY modified`);
  }
});

test('physics tick callbacks run without throwing and black hole pulls the player', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const context = await createMockContext(5);

  const tickMutations = ALL_MUTATIONS.filter((mutation) =>
    ['black-hole', 'pinball-physics', 'super-bounce', 'magnetic-attraction', 'magnetic-repulsion', 'variable-speed'].includes(mutation.id)
  );

  for (const mutation of tickMutations) {
    context.scene.events.length = 0;
    context.player.body.velocity.x = 0;
    context.player.body.velocity.y = 0;

    const state = {};
    mutation.activate(context, state);

    for (const event of context.scene.events) {
      assert.doesNotThrow(() => event.config.callback(), `${mutation.id} tick threw`);
    }

    if (mutation.id === 'black-hole') {
      const speed = Math.hypot(context.player.body.velocity.x, context.player.body.velocity.y);
      assert.ok(speed > 0, 'black hole should change player velocity');
    }

    mutation.deactivate(context, state);
  }
});

test('mutations with the same seed pick identical black hole positions', async () => {
  const { blackHole } = await load('src/chaos/mutations/black-hole.js');

  const contextA = await createMockContext(2024);
  const contextB = await createMockContext(2024);

  const stateA = {};
  const stateB = {};

  blackHole.activate(contextA, stateA);
  blackHole.activate(contextB, stateB);

  assert.deepEqual(stateA.centre, stateB.centre);

  blackHole.deactivate(contextA, stateA);
  blackHole.deactivate(contextB, stateB);
});
