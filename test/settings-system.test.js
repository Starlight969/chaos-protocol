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

function createFakeStorage() {
  const map = new Map();

  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

test('settings use a dedicated versioned storage key', async () => {
  const { SETTINGS_STORAGE_KEY, SETTINGS_VERSION } = await load('src/systems/SettingsManager.js');

  assert.equal(SETTINGS_STORAGE_KEY, 'chaos-protocol-settings-v1');
  assert.equal(SETTINGS_VERSION, 1);
});

test('defaults favour motion and particles on, reduced motion off', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const manager = new SettingsManager(createFakeStorage());

  assert.deepEqual(manager.get(), {
    screenShake: true,
    reducedMotion: false,
    particles: true,
    graphicsQuality: 'high'
  });
});

test('normalisation coerces every field and rejects bad quality', async () => {
  const { normaliseSettings } = await load('src/systems/SettingsManager.js');

  const settings = normaliseSettings({
    screenShake: false,
    reducedMotion: 'yes',
    particles: undefined,
    graphicsQuality: 'ultra'
  });

  assert.equal(settings.screenShake, false);
  assert.equal(settings.reducedMotion, false);
  assert.equal(settings.particles, true);
  assert.equal(settings.graphicsQuality, 'high');
});

test('toggling a boolean flips and persists it', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const storage = createFakeStorage();

  const first = new SettingsManager(storage);

  assert.equal(first.toggle('reducedMotion'), true);
  assert.equal(first.toggle('particles'), false);

  const second = new SettingsManager(storage);

  assert.equal(second.get().reducedMotion, true);
  assert.equal(second.get().particles, false);
});

test('graphics quality only accepts known values', async () => {
  const { SettingsManager, GRAPHICS_QUALITY } = await load('src/systems/SettingsManager.js');
  const manager = new SettingsManager(createFakeStorage());

  assert.deepEqual([...GRAPHICS_QUALITY], ['low', 'medium', 'high']);
  assert.equal(manager.setGraphicsQuality('low'), 'low');
  assert.equal(manager.setGraphicsQuality('nonsense'), 'low');
});

test('the values object keeps the same reference after a change', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const manager = new SettingsManager(createFakeStorage());

  const reference = manager.values;

  manager.set('screenShake', false);
  manager.toggle('reducedMotion');

  assert.equal(manager.values, reference);
  assert.equal(reference.screenShake, false);
  assert.equal(reference.reducedMotion, true);
});

test('setting an unknown key does nothing', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const manager = new SettingsManager(createFakeStorage());

  assert.equal(manager.set('nope', true), undefined);
  assert.equal('nope' in manager.values, false);
});

test('reset restores defaults in place', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const manager = new SettingsManager(createFakeStorage());

  const reference = manager.values;

  manager.set('screenShake', false);
  manager.set('reducedMotion', true);
  manager.setGraphicsQuality('low');

  const result = manager.reset();

  assert.equal(manager.values, reference);
  assert.deepEqual(result, {
    screenShake: true,
    reducedMotion: false,
    particles: true,
    graphicsQuality: 'high'
  });
});

test('corrupted stored settings fall back to defaults', async () => {
  const { SETTINGS_STORAGE_KEY, SettingsManager } = await load('src/systems/SettingsManager.js');
  const storage = createFakeStorage();

  storage.setItem(SETTINGS_STORAGE_KEY, '{broken');

  const manager = new SettingsManager(storage);

  assert.equal(manager.get().graphicsQuality, 'high');
});

test('a wrong version is ignored', async () => {
  const { SETTINGS_STORAGE_KEY, SettingsManager } = await load('src/systems/SettingsManager.js');
  const storage = createFakeStorage();

  storage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({ version: 99, settings: { reducedMotion: true } })
  );

  const manager = new SettingsManager(storage);

  assert.equal(manager.get().reducedMotion, false);
});

test('effects expose a graphics quality reader with a safe default', async () => {
  const { graphicsQualityLevel } = await load('src/ui/effects.js');

  assert.equal(graphicsQualityLevel({}), 'high');
  assert.equal(
    graphicsQualityLevel({ CHAOS_PROTOCOL: { settings: { graphicsQuality: 'low' } } }),
    'low'
  );
  assert.equal(
    graphicsQualityLevel({ CHAOS_PROTOCOL: { settings: { graphicsQuality: 'bogus' } } }),
    'high'
  );
});

test('live settings drive the effect helpers through the shared object', async () => {
  const { SettingsManager } = await load('src/systems/SettingsManager.js');
  const effects = await load('src/ui/effects.js');

  const manager = new SettingsManager(createFakeStorage());
  const scope = { CHAOS_PROTOCOL: { settings: manager.values } };

  assert.equal(effects.screenShakeAllowed(scope), true);

  manager.toggle('reducedMotion');

  assert.equal(effects.screenShakeAllowed(scope), false);
  assert.equal(effects.prefersReducedMotion(scope), true);
});

test('the settings scene wires every advertised control', () => {
  const source = read('src/scenes/SettingsScene.js');

  for (const marker of [
    'SCENE_KEYS.settings',
    'MUSIC VOLUME',
    'SOUND EFFECTS',
    'MUTE ALL AUDIO',
    'SCREEN SHAKE',
    'REDUCED MOTION',
    'PARTICLE EFFECTS',
    'GRAPHICS QUALITY',
    'TOGGLE FULLSCREEN',
    'RESET ALL PROGRESS',
    'this.settingsManager',
    'toggleFullscreen',
    'resetProgress',
    'clearAll',
    'KeyCodes.ESC'
  ]) {
    assert.ok(source.includes(marker), `Missing ${marker}`);
  }
});

test('the settings scene is registered and reachable', () => {
  const constants = read('src/config/constants.js');
  const config = read('src/gameConfig.js');
  const menu = read('src/scenes/MenuScene.js');

  assert.ok(constants.includes("settings: 'SettingsScene'"));
  assert.ok(config.includes('SettingsScene'));
  assert.ok(menu.includes('SCENE_KEYS.settings'));
  assert.ok(menu.includes("label: 'SETTINGS'"));
});

test('main registers the settings manager and shares its values object', () => {
  const source = read('src/main.js');

  assert.ok(source.includes('SettingsManager'));
  assert.ok(source.includes('settingsManager'));
  assert.ok(source.includes('settings: settingsManager.values'));
  assert.ok(source.includes("version: '0.8.2'"));
});

test('the settings manager uses no forbidden browser timers', () => {
  const source = read('src/systems/SettingsManager.js');

  assert.equal(source.includes('setTimeout('), false);
  assert.equal(source.includes('setInterval('), false);
});

test('graphics quality controls the number of atmosphere overlays', async () => {
  const effects = await load('src/ui/effects.js');
  const original = globalThis.CHAOS_PROTOCOL;
  const created = [];
  const graphics = {
    fillStyle() { return this; }, fillRect() { return this; },
    lineStyle() { return this; }, strokeRect() { return this; },
    setDepth() { return this; }, setScrollFactor() { return this; }
  };
  const scene = {
    scale: { width: 960, height: 720 },
    add: { graphics() { created.push(graphics); return graphics; } },
    tweens: { add() {} }
  };
  try {
    globalThis.CHAOS_PROTOCOL = { settings: { graphicsQuality: 'low' } };
    const low = effects.applySceneAtmosphere(scene);
    assert.equal(low.vignette, null);
    assert.equal(low.scanlines, null);
    assert.equal(created.length, 0);
    globalThis.CHAOS_PROTOCOL.settings.graphicsQuality = 'medium';
    const medium = effects.applySceneAtmosphere(scene);
    assert.ok(medium.vignette);
    assert.equal(medium.scanlines, null);
    assert.equal(created.length, 1);
    globalThis.CHAOS_PROTOCOL.settings.graphicsQuality = 'high';
    const high = effects.applySceneAtmosphere(scene);
    assert.ok(high.vignette);
    assert.ok(high.scanlines);
    assert.equal(created.length, 3);
  } finally {
    if (original === undefined) delete globalThis.CHAOS_PROTOCOL;
    else globalThis.CHAOS_PROTOCOL = original;
  }
});
