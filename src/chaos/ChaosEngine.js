import { CHAOS_CONFIG } from '../config/constants.js';
import { MutationCompatibility } from './MutationCompatibility.js';
import { MutationRegistry } from './MutationRegistry.js';
import { MutationScheduler } from './MutationScheduler.js';
import { SeededRandom } from './SeededRandom.js';
import { ALL_MUTATIONS } from './mutations/index.js';

export class ChaosEngine {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.seed = options.seed ?? Date.now();
    this.difficulty = options.difficulty ?? 1;
    this.maxActive = options.maxActive ?? CHAOS_CONFIG.maxActiveMutations;
    this.enabled = false;

    this.random = new SeededRandom(this.seed);
    this.registry = new MutationRegistry();
    this.compatibility = new MutationCompatibility();
    this.scheduler = new MutationScheduler(
      this.registry,
      this.compatibility,
      this.random
    );

    this.activeMutations = new Map();
    this.scheduleEvent = null;
    this.warningEvent = null;

    this.onWarning = options.onWarning ?? (() => {});
    this.onActivate = options.onActivate ?? (() => {});
    this.onDeactivate = options.onDeactivate ?? (() => {});

    this.context = options.context ?? {};

    this.registry.registerAll(ALL_MUTATIONS);
  }

  start() {
    this.enabled = true;
    this.scheduleNext();
    return this;
  }

  stop() {
    this.enabled = false;
    this.scheduleEvent?.remove(false);
    this.warningEvent?.remove(false);
    this.scheduleEvent = null;
    this.warningEvent = null;
    this.deactivateAll();
    return this;
  }

  pause() {
    this.scheduleEvent?.paused && (this.scheduleEvent.paused = true);
    return this;
  }

  resume() {
    this.scheduleEvent?.paused && (this.scheduleEvent.paused = false);
    return this;
  }

  scheduleNext() {
    if (!this.enabled) return;

    const intervalMs = this.scheduler.nextIntervalMs(this.difficulty);

    this.scheduleEvent = this.scene.time.delayedCall(
      intervalMs,
      () => this.triggerMutation()
    );
  }

  triggerMutation() {
    if (!this.enabled) return;

    const activeIds = [...this.activeMutations.keys()];

    if (activeIds.length >= this.maxActive) {
      this.scheduleNext();
      return;
    }

    const mutation = this.scheduler.pickNext(activeIds, this.difficulty);

    if (!mutation) {
      this.scheduleNext();
      return;
    }

    this.onWarning(mutation);

    this.warningEvent = this.scene.time.delayedCall(
      CHAOS_CONFIG.warningDurationMs,
      () => this.activateMutation(mutation)
    );

    this.scheduleNext();
  }

  activateMutation(mutation) {
    if (!this.enabled) return;
    if (this.activeMutations.has(mutation.id)) return;

    const state = {};

    try {
      mutation.activate(this.context, state);
    } catch (error) {
      console.error(`[ChaosEngine] Failed to activate "${mutation.id}":`, error);
      return;
    }

    this.activeMutations.set(mutation.id, { mutation, state });
    this.onActivate(mutation);

    if (mutation.durationMs) {
      this.scene.time.delayedCall(mutation.durationMs, () => {
        this.deactivateMutation(mutation.id);
      });
    }
  }

  deactivateMutation(id) {
    const entry = this.activeMutations.get(id);
    if (!entry) return;

    try {
      entry.mutation.deactivate(this.context, entry.state);
    } catch (error) {
      console.error(`[ChaosEngine] Failed to deactivate "${id}":`, error);
    }

    this.activeMutations.delete(id);
    this.onDeactivate(entry.mutation);
  }

  deactivateAll() {
    for (const id of [...this.activeMutations.keys()]) {
      this.deactivateMutation(id);
    }
  }

  getActiveIds() {
    return [...this.activeMutations.keys()];
  }

  get activeCount() {
    return this.activeMutations.size;
  }

  destroy() {
    this.stop();
  }
}
