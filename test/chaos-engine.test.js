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
  const stub = { id: 'dup', name: 'D', category: 'control', difficulty: 1, weight: 1, durationMs: 5000, activate() {}, deactivate() {} };

  reg.register(stub);
  assert.throws(() => reg.register(stub), /already registered/);
});

test('MutationCompatibility blocks incompatible pairs', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();

  assert.equal(compat.areCompatible('inverted-universe', 'mirror-mode'), false);
  assert.equal(compat.areCompatible('moon-gravity', 'zero-gravity'), false);
  assert.equal(compat.areCompatible('inverted-universe', 'ice-age'), true);
});

test('MutationCompatibility filterCompatible rejects when any active conflict', async () => {
  const { MutationCompatibility } = await load('src/chaos/MutationCompatibility.js');
  const compat = new MutationCompatibility();

  assert.equal(compat.filterCompatible('mirror-mode', ['ice-age', 'inverted-universe']), false);
  assert.equal(compat.filterCompatible('ice-age', ['mirror-mode']), true);
});

test('ALL_MUTATIONS exports exactly 10 mutations each with required fields', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  assert.equal(ALL_MUTATIONS.length, 10);

  for (const mutation of ALL_MUTATIONS) {
    assert.ok(mutation.id, `${mutation.id} missing id`);
    assert.ok(mutation.name, `${mutation.id} missing name`);
    assert.ok(mutation.category, `${mutation.id} missing category`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} missing activate`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} missing deactivate`);
  }
});

test('each mutation activate and deactivate runs without throwing given minimal context', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  const mockBody = {
    drag: { x: 820 },
    maxVelocity: { x: 310, y: 310 },
    setDrag(v) { this.drag.x = v; this.drag.y = v; },
    setMaxVelocity(v) { this.maxVelocity.x = v; this.maxVelocity.y = v; },
    velocity: { x: 0, y: 0 }
  };

  const mockPlayer = { body: mockBody, x: 480, y: 375, container: { active: true } };

  const mockScene = {
    time: {
      addEvent() { return { remove() {} }; },
      delayedCall() {}
    },
    add: {
      rectangle() { return { setDepth() { return this; }, setStrokeStyle() { return this; }, destroy() {} }; }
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
    },
    tweens: { add() {} }
  };

  const mockInput = {
    inverted: false,
    mirrorX: false,
    mirrorY: false,
    accelerationOverride: null
  };

  const context = {
    scene: mockScene,
    player: mockPlayer,
    inputManager: mockInput,
    arenaManager: { bounds: { x: 58, y: 96, width: 844, height: 558 } }
  };

  const visualIds = new Set(['glitch-vision', 'spotlight', 'moving-walls']);

  for (const mutation of ALL_MUTATIONS) {
    if (visualIds.has(mutation.id)) continue;

    const state = {};
    assert.doesNotThrow(() => mutation.activate(context, state), `${mutation.id} activate threw`);
    assert.doesNotThrow(() => mutation.deactivate(context, state), `${mutation.id} deactivate threw`);
  }
});
