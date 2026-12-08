import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createMockBody() {
  return {
    x: 480,
    y: 375,
    allowGravity: false,
    immovable: false,
    drag: { x: 820, y: 820 },
    maxVelocity: { x: 310, y: 310 },
    bounce: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    acceleration: { x: 0, y: 0 },

    setAllowGravity(value) {
      this.allowGravity = value;
      return this;
    },

    setImmovable(value) {
      this.immovable = value;
      return this;
    },

    setDamping() {
      return this;
    },

    setDrag(value) {
      this.drag.x = value;
      this.drag.y = value;
      return this;
    },

    setMaxVelocity(value) {
      this.maxVelocity.x = value;
      this.maxVelocity.y = value;
      return this;
    },

    setBounce(x, y = x) {
      this.bounce.x = x;
      this.bounce.y = y;
      return this;
    },

    setVelocity(x, y = x) {
      this.velocity.x = x;
      this.velocity.y = y;
      return this;
    },

    setVelocityX(value) {
      this.velocity.x = value;
      return this;
    },

    setVelocityY(value) {
      this.velocity.y = value;
      return this;
    },

    setAcceleration(x, y = x) {
      this.acceleration.x = x;
      this.acceleration.y = y;
      return this;
    },

    setCircle() {
      return this;
    },

    setCollideWorldBounds() {
      return this;
    }
  };
}

function createDisplayObject(x = 0, y = 0, width = 24, height = 24) {
  return {
    active: true,
    visible: true,
    x,
    y,
    width,
    height,
    alpha: 1,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    angle: 0,
    rotation: 0,
    text: '',
    body: null,
    children: [],

    setStrokeStyle() {
      return this;
    },

    setDepth() {
      return this;
    },

    setOrigin() {
      return this;
    },

    setPosition(nextX, nextY) {
      this.x = nextX;
      this.y = nextY;
      if (this.body) {
        this.body.x = nextX;
        this.body.y = nextY;
      }
      return this;
    },

    setScale(xScale, yScale = xScale) {
      this.scale = xScale;
      this.scaleX = xScale;
      this.scaleY = yScale;
      return this;
    },

    setAlpha(value) {
      this.alpha = value;
      return this;
    },

    setSize(nextWidth, nextHeight) {
      this.width = nextWidth;
      this.height = nextHeight;
      return this;
    },

    setFillStyle() {
      return this;
    },

    setBlendMode() {
      return this;
    },

    setVisible(value) {
      this.visible = value;
      return this;
    },

    setRotation(value) {
      this.rotation = value;
      return this;
    },

    setAngle(value) {
      this.angle = value;
      return this;
    },

    setText(value) {
      this.text = String(value);
      return this;
    },

    setColor() {
      return this;
    },

    setTint() {
      return this;
    },

    clearTint() {
      return this;
    },

    setInteractive() {
      return this;
    },

    setScrollFactor() {
      return this;
    },

    setMask() {
      return this;
    },

    clearMask() {
      return this;
    },

    createGeometryMask() {
      return { destroy() {} };
    },

    add(children) {
      const list = Array.isArray(children) ? children : [children];
      this.children.push(...list);
      return this;
    },

    destroy() {
      this.active = false;
      this.destroyed = true;
      for (const child of this.children) {
        child?.destroy?.();
      }
      return this;
    }
  };
}

function createGraphicsObject() {
  return {
    ...createDisplayObject(),

    clear() {
      return this;
    },

    fillStyle() {
      return this;
    },

    lineStyle() {
      return this;
    },

    fillRect() {
      return this;
    },

    strokeRect() {
      return this;
    },

    lineBetween() {
      return this;
    },

    fillCircle() {
      return this;
    },

    strokeCircle() {
      return this;
    },

    beginPath() {
      return this;
    },

    closePath() {
      return this;
    },

    moveTo() {
      return this;
    },

    lineTo() {
      return this;
    },

    fillPath() {
      return this;
    },

    strokePath() {
      return this;
    }
  };
}

function createMockEvent(config = {}) {
  return {
    config,
    paused: false,
    removed: false,
    removeCalls: 0,

    remove() {
      this.removed = true;
      this.removeCalls += 1;
      return this;
    },

    getRepeatCount() {
      return Number.isFinite(config.repeat) ? config.repeat : 0;
    }
  };
}

function createMockScene() {
  const createdObjects = [];
  const events = [];
  const tweens = [];

  const createAndTrack = (object) => {
    createdObjects.push(object);
    return object;
  };

  const scene = {
    score: 1000,
    createdObjects,
    lifecycleEvents: events,
    lifecycleTweens: tweens,

    time: {
      now: 0,

      delayedCall(delay, callback) {
        const event = createMockEvent({ delay, callback, delayed: true });
        events.push(event);
        return event;
      },

      addEvent(config) {
        const event = createMockEvent(config);
        events.push(event);
        return event;
      }
    },

    add: {
      rectangle(x = 0, y = 0, width = 24, height = 24) {
        return createAndTrack(createDisplayObject(x, y, width, height));
      },

      circle(x = 0, y = 0, radius = 12) {
        return createAndTrack(createDisplayObject(x, y, radius * 2, radius * 2));
      },

      text(x = 0, y = 0, value = '') {
        const object = createDisplayObject(x, y, 120, 24);
        object.text = String(value);
        return createAndTrack(object);
      },

      graphics() {
        return createAndTrack(createGraphicsObject());
      },

      container(x = 0, y = 0) {
        return createAndTrack(createDisplayObject(x, y, 0, 0));
      }
    },

    tweens: {
      add(config = {}) {
        const tween = {
          config,
          paused: false,
          stopped: false,
          removed: false,

          stop() {
            this.stopped = true;
            return this;
          },

          remove() {
            this.removed = true;
            return this;
          }
        };

        tweens.push(tween);

        return tween;
      }
    },

    physics: {
      world: {
        gravity: { x: 0, y: 0 }
      },

      add: {
        existing(object) {
          object.body = createMockBody();
          object.body.x = object.x;
          object.body.y = object.y;
          return object;
        },

        group() {
          const children = [];

          return {
            children,

            add(child) {
              children.push(child);
              return this;
            },

            clear() {
              children.length = 0;
              return this;
            }
          };
        }
      }
    },

    cameras: {
      main: {
        zoom: 1,
        rotation: 0,
        angle: 0,
        alpha: 1,
        shakeCalls: 0,

        setZoom(value) {
          this.zoom = value;
          return this;
        },

        setRotation(value) {
          this.rotation = value;
          return this;
        },

        setAngle(value) {
          this.angle = value;
          return this;
        },

        setAlpha(value) {
          this.alpha = value;
          return this;
        },

        shake() {
          this.shakeCalls += 1;
          return this;
        },

        flash() {
          return this;
        },

        fadeIn() {
          return this;
        },

        fadeOut() {
          return this;
        }
      }
    },

    handlePlayerHazardCollision() {
      this.score = Math.max(0, this.score - 25);
      return true;
    }
  };

  return scene;
}

function createMockInputManager() {
  const manager = {
    inverted: false,
    mirrorX: false,
    mirrorY: false,
    diagonalOnly: false,
    controlSwap: false,
    stickyControls: false,
    accelerationOverride: null,
    delayedInputMs: 0,
    echoInput: false,
    echoDelayMs: 220,
    inputHistory: [],
    lastRawVector: { x: 0, y: 0 },
    stickyVector: { x: 0, y: 0 },

    getMovementVector() {
      return { x: 1, y: 0 };
    },

    getAcceleration() {
      return this.accelerationOverride ?? 780;
    },

    resetMutationState() {
      this.inverted = false;
      this.mirrorX = false;
      this.mirrorY = false;
      this.diagonalOnly = false;
      this.controlSwap = false;
      this.stickyControls = false;
      this.accelerationOverride = null;
      this.delayedInputMs = 0;
      this.echoInput = false;
      this.echoDelayMs = 220;
      this.inputHistory = [];
      this.lastRawVector = { x: 0, y: 0 };
      this.stickyVector = { x: 0, y: 0 };
    }
  };

  return manager;
}

function createMockContext(scene, chaosRandom) {
  const body = createMockBody();
  const container = createDisplayObject(480, 375, 32, 32);

  container.body = body;

  const player = {
    container,
    body,
    integrity: 3,

    get x() {
      return this.container.x;
    },

    get y() {
      return this.container.y;
    },

    applyDamage() {
      this.integrity = Math.max(0, this.integrity - 1);
      return true;
    },

    getVelocity() {
      return {
        x: this.body.velocity.x,
        y: this.body.velocity.y
      };
    }
  };

  const arenaManager = {
    bounds: { x: 72, y: 112, width: 816, height: 520 },

    clampPoint(x, y, padding = 0) {
      return {
        x: Math.min(
          this.bounds.x + this.bounds.width - padding,
          Math.max(this.bounds.x + padding, x)
        ),
        y: Math.min(
          this.bounds.y + this.bounds.height - padding,
          Math.max(this.bounds.y + padding, y)
        )
      };
    },

    enforceBodyBounds() {}
  };

  const inputManager = createMockInputManager();

  const obstacleManager = {
    hazards: [],

    createHazard(config = {}) {
      const hazard = createDisplayObject(
        config.x ?? 480,
        config.y ?? 375,
        config.width ?? 30,
        config.height ?? 30
      );

      hazard.body = createMockBody();
      hazard.body.setVelocity(config.vx ?? 0, config.vy ?? 0);
      this.hazards.push(hazard);
      scene.createdObjects.push(hazard);

      return hazard;
    }
  };

  const context = {
    scene,
    player,
    inputManager,
    arenaManager,
    obstacleManager,
    scoreManager: {
      collisionPenaltyMultiplier: 1
    },
    chaosRandom,
    onMutationCollision() {
      player.applyDamage();
    }
  };

  scene.player = player;

  return context;
}

function snapshotLifecycleState(context) {
  return {
    input: {
      inverted: context.inputManager.inverted,
      mirrorX: context.inputManager.mirrorX,
      mirrorY: context.inputManager.mirrorY,
      diagonalOnly: context.inputManager.diagonalOnly,
      controlSwap: context.inputManager.controlSwap,
      stickyControls: context.inputManager.stickyControls,
      accelerationOverride: context.inputManager.accelerationOverride,
      delayedInputMs: context.inputManager.delayedInputMs,
      echoInput: context.inputManager.echoInput,
      echoDelayMs: context.inputManager.echoDelayMs,
      getMovementVector: context.inputManager.getMovementVector
    },
    arenaBounds: clone(context.arenaManager.bounds),
    body: {
      drag: clone(context.player.body.drag),
      maxVelocity: clone(context.player.body.maxVelocity),
      bounce: clone(context.player.body.bounce)
    },
    gravity: clone(context.scene.physics.world.gravity),
    camera: {
      zoom: context.scene.cameras.main.zoom,
      rotation: context.scene.cameras.main.rotation,
      angle: context.scene.cameras.main.angle,
      alpha: context.scene.cameras.main.alpha
    },
    collisionHandler: context.scene.handlePlayerHazardCollision
  };
}

test('all 50 mutation definitions expose a real lifecycle contract', async () => {
  const { ALL_MUTATIONS } = await load('src/chaos/mutations/index.js');

  assert.equal(ALL_MUTATIONS.length, 50);

  const ids = new Set();

  for (const mutation of ALL_MUTATIONS) {
    assert.equal(typeof mutation.id, 'string', 'mutation id must be a string');
    assert.equal(ids.has(mutation.id), false, `${mutation.id} is duplicated`);
    assert.equal(typeof mutation.name, 'string', `${mutation.id} is missing a name`);
    assert.equal(typeof mutation.description, 'string', `${mutation.id} is missing a description`);
    assert.equal(typeof mutation.category, 'string', `${mutation.id} is missing a category`);
    assert.equal(typeof mutation.activate, 'function', `${mutation.id} is missing activate()`);
    assert.equal(typeof mutation.deactivate, 'function', `${mutation.id} is missing deactivate()`);
    assert.ok(Number.isFinite(mutation.difficulty), `${mutation.id} has no finite difficulty`);
    assert.ok(Number.isFinite(mutation.durationMs), `${mutation.id} has no finite durationMs`);

    ids.add(mutation.id);
  }
});

test('representative high-risk mutations activate and deactivate without leaking core state', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const mutationIds = [
    'keyboard-roulette',
    'shrinking-world',
    'portal-storm',
    'crumbling-floor',
    'rule-debt'
  ];

  for (const mutationId of mutationIds) {
    const scene = createMockScene();
    const context = createMockContext(scene, new SeededRandom(9090));

    const engine = new ChaosEngine(scene, {
      seed: 9090,
      allowedMutationIds: [mutationId],
      context
    });

    engine.enabled = true;

    const mutation = engine.registry.get(mutationId);
    const before = snapshotLifecycleState(engine.context);

    engine.activateMutation(mutation);

    assert.equal(engine.activeMutations.has(mutationId), true, `${mutationId} did not activate`);

    engine.deactivateMutation(mutationId);

    const after = snapshotLifecycleState(engine.context);

    assert.equal(engine.activeMutations.has(mutationId), false, `${mutationId} did not deactivate`);
    assert.deepEqual(after.arenaBounds, before.arenaBounds, `${mutationId} leaked arena bounds`);
    assert.equal(after.input.getMovementVector, before.input.getMovementVector, `${mutationId} leaked input patch`);
    assert.equal(after.collisionHandler, before.collisionHandler, `${mutationId} leaked collision handler`);
  }
});

test('movement and physics mutation cleanup restores player and input defaults', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const mutationIds = [
    'inverted-universe',
    'mirror-mode',
    'delayed-input',
    'echo-input',
    'sticky-controls',
    'diagonal-only',
    'control-swap',
    'ice-age',
    'moon-gravity',
    'reverse-gravity',
    'zero-gravity',
    'super-bounce'
  ];

  for (const mutationId of mutationIds) {
    const scene = createMockScene();
    const context = createMockContext(scene, new SeededRandom(4040));

    const engine = new ChaosEngine(scene, {
      seed: 4040,
      allowedMutationIds: [mutationId],
      context
    });

    engine.enabled = true;

    const mutation = engine.registry.get(mutationId);
    const before = snapshotLifecycleState(engine.context);

    engine.activateMutation(mutation);
    engine.deactivateMutation(mutationId);

    const after = snapshotLifecycleState(engine.context);

    assert.deepEqual(after.input, before.input, `${mutationId} leaked input state`);
    assert.deepEqual(after.body, before.body, `${mutationId} leaked player body state`);
    assert.deepEqual(after.gravity, before.gravity, `${mutationId} leaked world gravity`);
  }
});

test('ChaosEngine.stop removes pending events, active mutation events and scheduler history', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const scene = createMockScene();
  const context = createMockContext(scene, new SeededRandom(1010));

  const engine = new ChaosEngine(scene, {
    seed: 1010,
    allowedMutationIds: ['shrinking-world', 'keyboard-roulette'],
    context,
    mutationIntervalMinMs: 1000,
    mutationIntervalMaxMs: 1000
  });

  engine.start();
  engine.activateMutation(engine.registry.get('shrinking-world'));
  engine.activateMutation(engine.registry.get('keyboard-roulette'));

  assert.ok(engine.pendingEvents.size > 0);
  assert.ok(engine.activeCount > 0);

  engine.stop();

  assert.equal(engine.enabled, false);
  assert.equal(engine.paused, false);
  assert.equal(engine.pendingEvents.size, 0);
  assert.equal(engine.activeCount, 0);
  assert.equal(engine.scheduler.recentIds.length, 0);
  assert.ok(scene.lifecycleEvents.every((event) => event.removed === true));
});

test('pause and resume propagate to pending and active mutation events', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const scene = createMockScene();
  const context = createMockContext(scene, new SeededRandom(3030));

  const engine = new ChaosEngine(scene, {
    seed: 3030,
    allowedMutationIds: ['shrinking-world'],
    context,
    mutationIntervalMinMs: 1000,
    mutationIntervalMaxMs: 1000
  });

  engine.start();
  engine.activateMutation(engine.registry.get('shrinking-world'));

  engine.pause();

  assert.equal(engine.paused, true);
  assert.ok(scene.lifecycleEvents.length > 0);
  assert.ok(scene.lifecycleEvents.every((event) => event.paused === true));

  engine.resume();

  assert.equal(engine.paused, false);
  assert.ok(scene.lifecycleEvents.every((event) => event.paused === false));
});

test('failed mutation activation cleans events and never enters the active set', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const scene = createMockScene();
  const context = createMockContext(scene, new SeededRandom(5050));

  const engine = new ChaosEngine(scene, {
    seed: 5050,
    context
  });

  engine.enabled = true;

  const errorMessages = [];
  const originalConsoleError = console.error;

  console.error = (...args) => {
    errorMessages.push(args.join(' '));
  };

  try {
    engine.activateMutation({
      id: 'broken-lifecycle-test',
      name: 'BROKEN TEST MUTATION',
      activate(activeContext, state) {
        const event = activeContext.scene.time.addEvent({
          delay: 10,
          repeat: -1,
          callback() {}
        });

        activeContext.chaosEngine.trackEvent(event, state);

        throw new Error('activation failed deliberately');
      },
      deactivate() {
        throw new Error('deactivate should not run');
      }
    });
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(engine.activeMutations.has('broken-lifecycle-test'), false);
  assert.ok(scene.lifecycleEvents.every((event) => event.removed === true));
  assert.ok(errorMessages.some((message) => message.includes('broken-lifecycle-test')));
});

test('allowed mutation id validation catches bad custom pools before gameplay starts', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const scene = createMockScene();
  const context = createMockContext(scene, new SeededRandom(6060));

  assert.throws(
    () =>
      new ChaosEngine(scene, {
        seed: 6060,
        allowedMutationIds: ['mirror-mode', 'not-a-real-mutation'],
        context
      }),
    /Unknown mutation ids: not-a-real-mutation/
  );
});

test('destroy delegates to stop so scene shutdown has one cleanup path', async () => {
  const { ChaosEngine } = await load('src/chaos/ChaosEngine.js');
  const { SeededRandom } = await load('src/chaos/SeededRandom.js');

  const scene = createMockScene();
  const context = createMockContext(scene, new SeededRandom(7070));

  const engine = new ChaosEngine(scene, {
    seed: 7070,
    allowedMutationIds: ['crumbling-floor'],
    context,
    mutationIntervalMinMs: 1000,
    mutationIntervalMaxMs: 1000
  });

  engine.start();
  engine.activateMutation(engine.registry.get('crumbling-floor'));

  engine.destroy();

  assert.equal(engine.enabled, false);
  assert.equal(engine.activeCount, 0);
  assert.equal(engine.pendingEvents.size, 0);
  assert.ok(scene.lifecycleEvents.every((event) => event.removed === true));
});

test('GameScene shutdown keeps explicit cleanup calls for gameplay managers and ambience', () => {
  const source = read('src/scenes/GameScene.js');

  for (const marker of [
    'shutdownScene()',
    'stopAmbience()',
    'this.countdownEvent?.remove',
    'this.warningEvent?.remove',
    'this.chaosEngine?.destroy',
    'this.inputManager?.destroy',
    'this.obstacleManager?.destroy',
    'this.player?.destroy',
    'this.collider?.destroy'  ]) {
    assert.ok(source.includes(marker), `Missing shutdown marker: ${marker}`);
  }
});

test('ChaosEngine exposes the cleanup methods required by release-readiness checks', () => {
  const source = read('src/chaos/ChaosEngine.js');

  for (const marker of [
    'clearPendingEvents()',
    'deactivateAll()',
    'cleanupStateEvents(state)',
    'destroy()',
    'this.stop()'
  ]) {
    assert.ok(source.includes(marker), `Missing engine cleanup marker: ${marker}`);
  }
});

test('mutation source files do not use forbidden browser timers', () => {
  const mutationsDir = path.join(root, 'src/chaos/mutations');
  const files = fs.readdirSync(mutationsDir).filter((file) => file.endsWith('.js'));

  for (const file of files) {
    const source = fs.readFileSync(path.join(mutationsDir, file), 'utf8');

    assert.equal(source.includes('setTimeout('), false, `${file} uses setTimeout`);
    assert.equal(source.includes('setInterval('), false, `${file} uses setInterval`);
  }
});
