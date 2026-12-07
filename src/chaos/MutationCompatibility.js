const INCOMPATIBLE_PAIRS = [
  ['inverted-universe', 'mirror-mode'],
  ['inverted-universe', 'reverse-gravity'],
  ['inverted-universe', 'control-swap'],
  ['mirror-mode', 'control-swap'],
  ['keyboard-roulette', 'control-swap'],
  ['keyboard-roulette', 'inverted-universe'],
  ['keyboard-roulette', 'mirror-mode'],
  ['diagonal-only', 'control-swap'],
  ['diagonal-only', 'sticky-controls'],
  ['diagonal-only', 'keyboard-roulette'],
  ['delayed-input', 'echo-input'],
  ['sticky-controls', 'echo-input'],
  ['moon-gravity', 'reverse-gravity'],
  ['moon-gravity', 'zero-gravity'],
  ['reverse-gravity', 'zero-gravity'],
  ['ice-age', 'random-sensitivity'],
  ['movement-momentum', 'ice-age'],
  ['movement-momentum', 'zero-gravity'],
  ['spotlight', 'glitch-vision'],
  ['spotlight', 'temporary-blackout'],
  ['spotlight', 'pixelation'],
  ['black-hole', 'magnetic-attraction'],
  ['black-hole', 'magnetic-repulsion'],
  ['black-hole', 'pinball-physics'],
  ['magnetic-attraction', 'magnetic-repulsion'],
  ['magnetic-attraction', 'magnetic-walls'],
  ['magnetic-repulsion', 'magnetic-walls'],
  ['pinball-physics', 'ice-age'],
  ['pinball-physics', 'zero-gravity'],
  ['pinball-physics', 'super-bounce'],
  ['pinball-physics', 'moon-gravity'],
  ['super-bounce', 'moon-gravity'],
  ['variable-speed', 'random-sensitivity'],
  ['variable-speed', 'moon-gravity'],
  ['variable-speed', 'movement-momentum'],
  ['variable-speed', 'time-warp'],
  ['shrinking-world', 'shifting-boundaries'],
  ['shrinking-world', 'moving-walls'],
  ['rotating-arena', 'camera-zoom'],
  ['screen-inversion', 'dimension-shift'],
  ['crumbling-floor', 'shrinking-world'],
  ['safe-zone', 'portal-storm'],
  ['obstacle-rain', 'crumbling-floor'],
  ['moving-obstacles', 'moving-walls'],
  ['time-warp', 'variable-speed'],
  ['time-warp', 'sudden-speed-burst'],
  ['fake-countdown', 'false-victory'],
  ['fake-countdown', 'deja-vu'],
  ['false-victory', 'fake-countdown'],
  ['delayed-obstacles', 'moving-obstacles'],
  ['double-vision', 'dimension-shift'],
  ['double-vision', 'screen-inversion'],
  ['rule-debt', 'false-victory']
];

export class MutationCompatibility {
  constructor(pairs = INCOMPATIBLE_PAIRS) {
    this.pairs = pairs.map((pair) => new Set(pair));
  }

  areCompatible(idA, idB) {
    for (const pair of this.pairs) {
      if (pair.has(idA) && pair.has(idB)) {
        return false;
      }
    }

    return true;
  }

  filterCompatible(candidateId, activeIds) {
    for (const activeId of activeIds) {
      if (!this.areCompatible(candidateId, activeId)) {
        return false;
      }
    }

    return true;
  }
}
