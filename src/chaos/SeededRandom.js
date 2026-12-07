export class SeededRandom {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0;
    this.state = this.seed || 1;
  }

  next() {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0;
    return this.state / 0x100000000;
  }

  between(min, max) {
    return min + this.next() * (max - min);
  }

  intBetween(min, max) {
    return Math.floor(this.between(min, max + 1));
  }

  pick(array) {
    if (!array.length) return undefined;
    return array[this.intBetween(0, array.length - 1)];
  }

  weightedPick(items, weights) {
    const total = weights.reduce((sum, w) => sum + w, 0);
    let cursor = this.next() * total;

    for (let i = 0; i < items.length; i += 1) {
      cursor -= weights[i];
      if (cursor <= 0) return items[i];
    }

    return items[items.length - 1];
  }

  reset() {
    this.state = this.seed || 1;
    return this;
  }
}
