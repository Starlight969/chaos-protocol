import { AMBIENCE_TRACKS, SOUND_IDS } from './AudioManager.js';

export { AMBIENCE_TRACKS, SOUND_IDS };

export function getAudio() {
  return globalThis.CHAOS_PROTOCOL?.audio ?? null;
}

export function playCue(soundId) {
  const audio = getAudio();
  if (!audio || typeof audio.playSound !== 'function') return false;
  return audio.playSound(soundId);
}

export function playAmbience(trackId) {
  const audio = getAudio();
  if (!audio || typeof audio.startAmbience !== 'function') return false;
  return audio.startAmbience(trackId);
}

export function stopAmbience() {
  const audio = getAudio();
  if (!audio || typeof audio.stopAmbience !== 'function') return false;
  return audio.stopAmbience();
}

export function unlockAudio() {
  const audio = getAudio();
  if (!audio || typeof audio.unlock !== 'function') return false;
  return audio.unlock();
}

export function attachAudioUnlock(scene) {
  const audio = getAudio();
  if (!scene?.input || !audio) return false;
  if (audio.unlocked === true) return true;
  scene.input.once('pointerdown', unlockAudio);
  scene.input.keyboard?.once('keydown', unlockAudio);
  return true;
}

export function setAmbienceTension(ratio) {
  const audio = getAudio();
  if (!audio || typeof audio.setAmbienceTension !== 'function') return false;
  return audio.setAmbienceTension(ratio);
}
