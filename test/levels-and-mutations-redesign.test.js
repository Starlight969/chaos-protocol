import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const load = (rel) => import(path.join(root, rel));
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('classic levels strictly progress from easy (1) to difficult (10)', async () => {
  const { CLASSIC_LEVELS } = await load('src/levels/levelDefinitions.js');
  assert.equal(CLASSIC_LEVELS.length, 10);

  for (let i = 1; i < CLASSIC_LEVELS.length; i += 1) {
    const prev = CLASSIC_LEVELS[i - 1];
    const curr = CLASSIC_LEVELS[i];
    assert.ok(curr.difficulty > prev.difficulty, `Level ${curr.id} difficulty must increase`);
    assert.ok(curr.durationSeconds >= prev.durationSeconds, `Level ${curr.id} duration must not decrease`);
    assert.ok(curr.maxActiveMutations >= prev.maxActiveMutations, `Level ${curr.id} maxActiveMutations must not decrease`);
    assert.ok(curr.mutationIntervalMinMs < prev.mutationIntervalMinMs, `Level ${curr.id} min interval must tighten`);
    assert.ok(curr.mutationIntervalMaxMs < prev.mutationIntervalMaxMs, `Level ${curr.id} max interval must tighten`);
  }
});

test('every classic level has a distinct hazard pattern with a safe center spawn zone', async () => {
  const source = read('src/gameplay/ObstacleManager.js');
  assert.ok(source.includes('export const LEVEL_HAZARD_PATTERNS'));
  assert.ok(source.includes("motion: 'static'"));
  assert.ok(source.includes("motion: 'orbit'"));
  assert.ok(source.includes("motion: 'pendulum'"));
  assert.ok(source.indexOf('this.group.add(hazard);') < source.indexOf('hazard.body.setVelocity('));
  for (let id = 1; id <= 10; id += 1) {
    assert.ok(source.includes(`${id}: Object.freeze([`), `Missing hazard pattern for level ${id}`);
  }
});

test('moving-obstacles launches static hazards, boosts linear and orbital speeds, and restores cleanly', async () => {
  const { movingObstacles } = await load('src/chaos/mutations/moving-obstacles.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const makeHazard = (vx, vy, motion) => ({
    active: true,
    alpha: 0.88,
    chaosMotion: motion,
    chaosSpeedMultiplier: 1,
    setAlpha(a) { this.alpha = a; return this; },
    setStrokeStyle() { return this; },
    body: {
      enable: true,
      moves: motion === 'linear',
      velocity: { x: vx, y: vy },
      setMoves(v) { this.moves = v; },
      setVelocity(x, y) { this.velocity.x = x; this.velocity.y = y; }
    }
  });

  const staticHazard = makeHazard(0, 0, 'static');
  const linearHazard = makeHazard(90, 0, 'linear');
  const orbitHazard = makeHazard(0, 0, 'orbit');

  const context = {
    scene: {
      time: { addEvent: () => ({ remove() {} }) },
      add: { text: () => ({ setOrigin() { return this; }, setDepth() { return this; }, setAlpha() { return this; }, destroy() {}, active: true }) }
    },
    chaosRandom: new SeededRandom(42),
    obstacleManager: { group: { getChildren: () => [staticHazard, linearHazard, orbitHazard] } },
    chaosEngine: { trackEvent() {} }
  };

  const state = {};
  movingObstacles.activate(context, state);

  assert.ok(Math.hypot(staticHazard.body.velocity.x, staticHazard.body.velocity.y) > 100, 'static hazard must start moving');
  assert.equal(staticHazard.body.moves, true, 'static hazard body must be movable');
  assert.equal(linearHazard.body.velocity.x, 180, 'linear hazard must double speed');
  assert.equal(orbitHazard.chaosSpeedMultiplier, 2, 'orbit hazard must double multiplier');

  linearHazard.body.velocity.x = -180;
  movingObstacles.deactivate(context, state);

  assert.equal(staticHazard.body.velocity.x, 0, 'static hazard must stop on deactivate');
  assert.equal(staticHazard.body.velocity.y, 0, 'static hazard must stop on deactivate');
  assert.equal(linearHazard.body.velocity.x, -90, 'linear hazard must preserve bounced sign');
  assert.equal(orbitHazard.chaosSpeedMultiplier, 1, 'orbit hazard must restore multiplier');
});

test('safe-zone enforces spawn grace period before dealing outside damage', async () => {
  const { safeZone } = await load('src/chaos/mutations/safe-zone.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  let hits = 0;
  let tick = null;
  let now = 5000;
  const scene = {
    time: {
      get now() { return now; },
      addEvent: (cfg) => { tick = cfg.callback; return { remove() {} }; }
    },
    add: {
      circle: () => ({
        setStrokeStyle() { return this; },
        setFillStyle() { return this; },
        setDepth() { return this; },
        destroy() {}
      })
    },
    tweens: { add: () => ({ stop() {} }) }
  };

  const context = {
    scene,
    chaosRandom: new SeededRandom(7),
    arenaManager: { bounds: { x: 58, y: 96, width: 844, height: 558 } },
    player: { x: -500, y: -500, container: { active: true } },
    onMutationCollision: () => { hits += 1; },
    chaosEngine: { trackEvent() {} }
  };

  const state = {};
  safeZone.activate(context, state);
  tick();
  assert.equal(hits, 0, 'no instant damage during grace period');

  now += 2000;
  tick();
  assert.equal(hits, 1, 'damage triggers after grace period expires');
  safeZone.deactivate(context, state);
});

test('crumbling-floor keeps holes visible and warns before collapsing', () => {
  const source = read('src/chaos/mutations/crumbling-floor.js');
  assert.equal(source.includes('setVisible(false)'), false, 'crumbled holes must stay visible');
  assert.ok(source.includes('target.warning = true'), 'tile must show warning before collapse');
  assert.ok(source.includes('0x040508'), 'collapsed tile must render dark void chasm');
});

test('teleport-cursor destroys tracked flash circles on deactivate', async () => {
  const { teleportCursor } = await load('src/chaos/mutations/teleport-cursor.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  let tick = null;
  let destroyed = 0;
  const scene = {
    time: { addEvent: (cfg) => { tick = cfg.callback; return { remove() {} }; } },
    add: {
      circle: () => ({
        setStrokeStyle() { return this; },
        setDepth() { return this; },
        destroy() { destroyed += 1; }
      })
    },
    tweens: {
      add: () => ({ stop() {} }),
      killTweensOf() {}
    }
  };
  const context = {
    scene,
    chaosRandom: new SeededRandom(11),
    arenaManager: { bounds: { x: 58, y: 96, width: 844, height: 558 } },
    inputManager: { teleportPointerTarget() {} },
    chaosEngine: { trackEvent() {} }
  };

  const state = {};
  teleportCursor.activate(context, state);
  tick();
  tick();
  assert.equal(state.flashes.length, 2);
  teleportCursor.deactivate(context, state);
  assert.equal(destroyed, 2);
  assert.equal(state.flashes.length, 0);
});

test('rule-debt banner sits clear of bottom statusText', () => {
  const source = read('src/chaos/mutations/rule-debt.js');
  assert.equal(source.includes('(480, 668,'), false);
  assert.ok(source.includes('(480, 114,'));
});
