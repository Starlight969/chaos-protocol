import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
async function load(relativePath) { return import(path.join(root, relativePath)); }
function read(relativePath) { return fs.readFileSync(path.join(root, relativePath), 'utf8'); }

function createScope(options = {}) {
  return {
    CHAOS_PROTOCOL: options.settings ? { settings: options.settings } : undefined,
    matchMedia: options.matchMedia === undefined
      ? (query) => ({ matches: options.reduceMotion === true, media: query })
      : options.matchMedia
  };
}

test('reduced motion defaults to false without a media query API', async () => {
  const { prefersReducedMotion } = await load('src/ui/effects.js');
  assert.equal(prefersReducedMotion({}), false);
  assert.equal(prefersReducedMotion(createScope({ matchMedia: null })), false);
});
test('reduced motion follows the operating system preference', async () => {
  const { prefersReducedMotion } = await load('src/ui/effects.js');
  assert.equal(prefersReducedMotion(createScope({ reduceMotion: true })), true);
  assert.equal(prefersReducedMotion(createScope({ reduceMotion: false })), false);
});
test('an explicit settings override beats the media query', async () => {
  const { prefersReducedMotion } = await load('src/ui/effects.js');
  const scope = createScope({ reduceMotion: true, settings: { reducedMotion: false } });
  assert.equal(prefersReducedMotion(scope), false);
});
test('a throwing matchMedia implementation is handled', async () => {
  const { prefersReducedMotion } = await load('src/ui/effects.js');
  const scope = { matchMedia() { throw new Error('not supported'); } };
  assert.equal(prefersReducedMotion(scope), false);
});
test('screen shake is disabled whenever reduced motion is active', async () => {
  const { screenShakeAllowed } = await load('src/ui/effects.js');
  assert.equal(screenShakeAllowed(createScope({ reduceMotion: true })), false);
  assert.equal(screenShakeAllowed(createScope({ reduceMotion: false })), true);
  assert.equal(screenShakeAllowed(createScope({ reduceMotion: true, settings: { screenShake: true } })), false);
});
test('particles respect an explicit toggle', async () => {
  const { particlesAllowed } = await load('src/ui/effects.js');
  assert.equal(particlesAllowed(createScope({ settings: { particles: false } })), false);
  assert.equal(particlesAllowed(createScope({ settings: { particles: true } })), true);
  assert.equal(particlesAllowed(createScope({ reduceMotion: true })), false);
});
test('glitch intensity presets are ordered and complete', async () => {
  const { GLITCH_INTENSITY } = await load('src/ui/effects.js');
  assert.ok(GLITCH_INTENSITY.soft.bars < GLITCH_INTENSITY.normal.bars);
  assert.ok(GLITCH_INTENSITY.normal.bars < GLITCH_INTENSITY.hard.bars);
  for (const preset of Object.values(GLITCH_INTENSITY)) {
    assert.ok(preset.duration > 0);
    assert.ok(preset.alpha > 0 && preset.alpha <= 1);
    assert.ok(preset.shake > 0);
  }
});
test('effect layers sit above gameplay depth', async () => {
  const { GLITCH_DEPTH, SCANLINE_DEPTH, SCANLINE_SPACING } = await load('src/ui/effects.js');
  assert.ok(GLITCH_DEPTH > SCANLINE_DEPTH);
  assert.ok(SCANLINE_DEPTH > 100);
  assert.ok(SCANLINE_SPACING >= 2);
});
test('the audio bridge is null safe with no manager registered', async () => {
  const bridge = await load('src/systems/audioBridge.js');
  const original = globalThis.CHAOS_PROTOCOL;
  delete globalThis.CHAOS_PROTOCOL;
  assert.equal(bridge.getAudio(), null);
  assert.equal(bridge.playCue('collision'), false);
  assert.equal(bridge.playAmbience('menu'), false);
  assert.equal(bridge.stopAmbience(), false);
  assert.equal(bridge.unlockAudio(), false);
  assert.equal(bridge.attachAudioUnlock(null), false);
  if (original) globalThis.CHAOS_PROTOCOL = original;
});
test('the audio bridge forwards calls to a registered manager', async () => {
  const bridge = await load('src/systems/audioBridge.js');
  const calls = [];
  const original = globalThis.CHAOS_PROTOCOL;
  globalThis.CHAOS_PROTOCOL = { audio: {
    unlocked: false,
    playSound: (id) => { calls.push(['sound', id]); return true; },
    startAmbience: (id) => { calls.push(['ambience', id]); return true; },
    stopAmbience: () => { calls.push(['stop']); return true; },
    unlock: () => { calls.push(['unlock']); return true; }
  } };
  assert.equal(bridge.playCue('collision'), true);
  assert.equal(bridge.playAmbience('gameplay'), true);
  assert.equal(bridge.stopAmbience(), true);
  assert.equal(bridge.unlockAudio(), true);
  assert.deepEqual(calls, [['sound', 'collision'], ['ambience', 'gameplay'], ['stop'], ['unlock']]);
  if (original) globalThis.CHAOS_PROTOCOL = original;
  else delete globalThis.CHAOS_PROTOCOL;
});
test('attachAudioUnlock registers one-shot input listeners', async () => {
  const bridge = await load('src/systems/audioBridge.js');
  const original = globalThis.CHAOS_PROTOCOL;
  const registered = [];
  globalThis.CHAOS_PROTOCOL = { audio: { unlocked: false, unlock: () => true } };
  const scene = { input: {
    once: (event) => registered.push(['input', event]),
    keyboard: { once: (event) => registered.push(['keyboard', event]) }
  } };
  assert.equal(bridge.attachAudioUnlock(scene), true);
  assert.deepEqual(registered, [['input', 'pointerdown'], ['keyboard', 'keydown']]);
  if (original) globalThis.CHAOS_PROTOCOL = original;
  else delete globalThis.CHAOS_PROTOCOL;
});
test('attachAudioUnlock skips an already unlocked manager', async () => {
  const bridge = await load('src/systems/audioBridge.js');
  const original = globalThis.CHAOS_PROTOCOL;
  let touched = false;
  globalThis.CHAOS_PROTOCOL = { audio: { unlocked: true, unlock: () => true } };
  const scene = { input: {
    once: () => { touched = true; },
    keyboard: { once: () => { touched = true; } }
  } };
  assert.equal(bridge.attachAudioUnlock(scene), true);
  assert.equal(touched, false);
  if (original) globalThis.CHAOS_PROTOCOL = original;
  else delete globalThis.CHAOS_PROTOCOL;
});
test('the bridge re-exports the manager sound and ambience ids', async () => {
  const bridge = await load('src/systems/audioBridge.js');
  const manager = await load('src/systems/AudioManager.js');
  assert.deepEqual(bridge.SOUND_IDS, manager.SOUND_IDS);
  assert.deepEqual(bridge.AMBIENCE_TRACKS, manager.AMBIENCE_TRACKS);
});
test('buttons play hover and select cues', () => {
  const source = read('src/ui/uiFactory.js');
  assert.ok(source.includes("from '../systems/audioBridge.js'"));
  assert.ok(source.includes('SOUND_IDS.uiMove'));
  assert.ok(source.includes('SOUND_IDS.uiSelect'));
});
test('boot and menu scenes attach the unlock gesture and ambience', () => {
  const boot = read('src/scenes/BootScene.js');
  const menu = read('src/scenes/MenuScene.js');
  assert.ok(boot.includes('attachAudioUnlock(this)'));
  assert.ok(menu.includes('attachAudioUnlock(this)'));
  assert.ok(menu.includes('AMBIENCE_TRACKS.menu'));
  assert.ok(menu.includes('applySceneAtmosphere'));
  assert.ok(menu.includes('particlesAllowed()'));
});
test('the game scene wires gameplay audio and glitch feedback', () => {
  const source = read('src/scenes/GameScene.js');
  for (const marker of [
    'AMBIENCE_TRACKS.gameplay','SOUND_IDS.mutationWarning','SOUND_IDS.mutationActivate',
    'SOUND_IDS.mutationExpire','SOUND_IDS.collision','SOUND_IDS.countdownTick',
    'SOUND_IDS.countdownGo','SOUND_IDS.victory','SOUND_IDS.gameOver',
    'triggerGlitch(this','flashTint(this','stopAmbience()','applySceneAtmosphere(this'
  ]) assert.ok(source.includes(marker), `Missing ${marker}`);
});
test('the results scene plays the achievement cue', () => {
  const source = read('src/scenes/ResultsScene.js');
  assert.ok(source.includes('SOUND_IDS.achievement'));
  assert.ok(source.includes('applySceneAtmosphere(this)'));
});
test('effect and bridge modules use no forbidden browser timers', () => {
  for (const file of ['src/ui/effects.js', 'src/systems/audioBridge.js']) {
    const source = read(file);
    assert.equal(source.includes('setTimeout('), false, `${file} uses setTimeout`);
    assert.equal(source.includes('setInterval('), false, `${file} uses setInterval`);
  }
});
test('effects helpers can be imported in a Node test environment', async () => {
  const effects = await load('src/ui/effects.js');
  assert.equal(typeof effects.prefersReducedMotion, 'function');
  assert.equal(typeof effects.triggerGlitch, 'function');
});
