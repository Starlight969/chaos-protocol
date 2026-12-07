import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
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
  assert.equal(compat.areCompatible('inverted-universe', 'ice-age'), true);
});

test('MutationCompatibility filterCompatible rejects when any active conflict', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();

  assert.equal(compat.filterCompatible('mirror-mode', ['ice-age', 'inverted-universe']), false);
  assert.equal(compat.filterCompatible('ice-age', ['mirror-mode']), true);
});

test('ALL_MUTATIONS exports 18 mutations after Milestone 5A', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  assert.equal(ALL_MUTATIONS.length, 18);

  const ids = new Set();

  for (const mutation of ALL_MUTATIONS) {
    assert.ok(mutation.id, `${mutation.id} missing id`);
    assert.ok(mutation.name, `${mutation.id} missing name`);
    assert.ok(mutation.category, `${mutation.id} missing category`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} missing activate`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} missing deactivate`);
    assert.equal(ids.has(mutation.id), false, `Duplicate mutation id: ${mutation.id}`);
    ids.add(mutation.id);
  }

  for (const id of [
    'echo-input',
    'teleport-cursor',
    'delayed-input',
    'sticky-controls',
    'diagonal-only',
    'movement-momentum',
    'alternating-controls',
    'control-swap'
  ]) {
    assert.equal(ids.has(id), true, `Missing ${id}`);
  }
});

test('control mutations activate and deactivate safely', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const mockBody = {
    drag: { x: 820, y: 820 },
    maxVelocity: { x: 310, y: 310 },
    velocity: { x: 0, y: 0 },
    setDrag(v) {
      this.drag.x = v;
      this.drag.y = v;
    },
    setMaxVelocity(v) {
      this.maxVelocity.x = v;
      this.maxVelocity.y = v;
    }
  };

  const eventStub = {
    paused: false,
    remove() {}
  };

  const mockScene = {
    time: {
      now: 1000,
      addEvent() {
        return { ...eventStub };
      },
      delayedCall() {
        return { ...eventStub };
      }
    },
    add: {
      circle() {
        return {
          setStrokeStyle() { return this; },
          setDepth() { return this; },
          destroy() {}
        };
      },
      rectangle() {
        return {
          setDepth() { return this; },
          setStrokeStyle() { return this; },
          destroy() {}
        };
      }
    },
    tweens: {
      add() {
        return {
          stop() {}
        };
      }
    }
  };

  const inputManager = {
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
  };

  const context = {
    scene: mockScene,
    chaosRandom: new SeededRandom(123),
    chaosEngine: {
      trackEvent() {}
    },
    player: {
      body: mockBody,
      x: 480,
      y: 375,
      container: {
        active: true
      }
    },
    inputManager,
    arenaManager: {
      bounds: {
        x: 58,
        y: 96,
        width: 844,
        height: 558
      }
    }
  };

  const controlMutations = ALL_MUTATIONS.filter((mutation) => mutation.category === 'control');

  for (const mutation of controlMutations) {
    const state = {};
    assert.doesNotThrow(() => mutation.activate(context, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(context, state), `${mutation.id} deactivate threw`);
  }
});