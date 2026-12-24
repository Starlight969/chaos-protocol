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
    this.maxActive =
      options.maxActive ??
      CHAOS_CONFIG.maxActiveMutations;

    this.allowedMutationIds = Array.isArray(
      options.allowedMutationIds
    )
      ? [...new Set(options.allowedMutationIds)]
      : null;

    this.mutationIntervalMinMs =
      options.mutationIntervalMinMs ?? null;

    this.mutationIntervalMaxMs =
      options.mutationIntervalMaxMs ?? null;

    this.warningDurationMs =
      options.warningDurationMs ??
      CHAOS_CONFIG.warningDurationMs;

    this.enabled = false;
    this.paused = false;

    this.random = new SeededRandom(this.seed);
    this.registry = new MutationRegistry();
    this.compatibility = new MutationCompatibility();
    this.scheduler = new MutationScheduler(
      this.registry,
      this.compatibility,
      this.random
    );

    this.activeMutations = new Map();
    this.pendingEvents = new Set();
    this.pendingMutationIds = new Set();

    this.onWarning = options.onWarning ?? (() => {});
    this.onActivate = options.onActivate ?? (() => {});
    this.onDeactivate =
      options.onDeactivate ?? (() => {});

    this.context = {
      ...(options.context ?? {}),
      chaosRandom: this.random,
      chaosEngine: this,
      addChaosEvent: (event) => this.trackEvent(event)
    };

    this.registry.registerAll(ALL_MUTATIONS);

    this.validateAllowedMutationIds();
  }

  validateAllowedMutationIds() {
    if (!this.allowedMutationIds) {
      return;
    }

    const unknownIds = this.allowedMutationIds.filter(
      (id) => !this.registry.has(id)
    );

    if (unknownIds.length > 0) {
      throw new Error(
        `Unknown mutation ids: ${unknownIds.join(', ')}`
      );
    }
  }

  start() {
    if (this.enabled) {
      return this;
    }

    this.enabled = true;
    this.paused = false;
    this.scheduleNext();

    return this;
  }

  stop() {
    this.enabled = false;
    this.paused = false;

    this.clearPendingEvents();
    this.pendingMutationIds.clear();
    this.deactivateAll();
    this.scheduler.resetHistory();

    return this;
  }

  pause() {
    this.paused = true;

    for (const event of this.pendingEvents) {
      if (event) {
        event.paused = true;
      }
    }

    for (const entry of this.activeMutations.values()) {
      for (const event of entry.state.__events ?? []) {
        if (event) {
          event.paused = true;
        }
      }
    }

    return this;
  }

  resume() {
    this.paused = false;

    for (const event of this.pendingEvents) {
      if (event) {
        event.paused = false;
      }
    }

    for (const entry of this.activeMutations.values()) {
      for (const event of entry.state.__events ?? []) {
        if (event) {
          event.paused = false;
        }
      }
    }

    return this;
  }

  trackEvent(event, state = null) {
    if (!event) {
      return event;
    }

    event.paused =
      this.paused || event.paused === true;

    if (state) {
      state.__events ??= [];
      state.__events.push(event);
    } else {
      this.pendingEvents.add(event);
    }

    return event;
  }

  untrackEvent(event) {
    if (event) {
      this.pendingEvents.delete(event);
    }
  }

  clearPendingEvents() {
    for (const event of this.pendingEvents) {
      event?.remove?.(false);
    }

    this.pendingEvents.clear();
  }

  scheduleNext() {
    if (!this.enabled) {
      return;
    }

    const intervalMs = this.scheduler.nextIntervalMs(
      this.difficulty,
      this.mutationIntervalMinMs,
      this.mutationIntervalMaxMs
    );

    const event = this.scene.time.delayedCall(
      intervalMs,
      () => {
        this.untrackEvent(event);
        this.triggerMutation();
      }
    );

    this.trackEvent(event);
  }

  triggerMutation() {
    if (!this.enabled) {
      return;
    }

    const activeIds = [
      ...this.activeMutations.keys()
    ];

    const reservedIds = [
      ...new Set([
        ...activeIds,
        ...this.pendingMutationIds
      ])
    ];

    if (reservedIds.length >= this.maxActive) {
      this.scheduleNext();
      return;
    }

    const mutation = this.scheduler.pickNext(
      reservedIds,
      this.difficulty,
      this.allowedMutationIds
    );

    if (!mutation) {
      this.scheduleNext();
      return;
    }

    this.pendingMutationIds.add(mutation.id);
    this.onWarning(mutation);

    const warningEvent = this.scene.time.delayedCall(
      this.warningDurationMs,
      () => {
        this.untrackEvent(warningEvent);
        this.pendingMutationIds.delete(mutation.id);
        this.activateMutation(mutation);
      }
    );

    this.trackEvent(warningEvent);
    this.scheduleNext();
  }

  activateMutation(mutation) {
    if (
      !this.enabled ||
      this.activeMutations.has(mutation.id)
    ) {
      return;
    }

    const activeIds = [
      ...this.activeMutations.keys()
    ];

    if (activeIds.length >= this.maxActive) {
      return;
    }

    if (
      !this.compatibility.filterCompatible(
        mutation.id,
        activeIds
      )
    ) {
      return;
    }

    if (
      this.allowedMutationIds &&
      !this.allowedMutationIds.includes(mutation.id)
    ) {
      return;
    }

    const state = {
      __events: []
    };

    const activationContext = {
      ...this.context,
      addChaosEvent: (event) => this.trackEvent(event, state)
    };

    try {
      mutation.activate(activationContext, state);
    } catch (error) {
      console.error(
        `[ChaosEngine] Failed to activate "${mutation.id}":`,
        error
      );

      this.cleanupStateEvents(state);
      return;
    }

    this.activeMutations.set(mutation.id, {
      mutation,
      state
    });

    this.onActivate(mutation);

    if (mutation.durationMs) {
      const expiryEvent =
        this.scene.time.delayedCall(
          mutation.durationMs,
          () => {
            this.deactivateMutation(mutation.id);
          }
        );

      this.trackEvent(expiryEvent, state);
    }
  }

  deactivateMutation(id) {
    const entry = this.activeMutations.get(id);

    if (!entry) {
      return;
    }

    try {
      entry.mutation.deactivate(
        this.context,
        entry.state
      );
    } catch (error) {
      console.error(
        `[ChaosEngine] Failed to deactivate "${id}":`,
        error
      );
    }

    this.cleanupStateEvents(entry.state);
    this.activeMutations.delete(id);
    this.onDeactivate(entry.mutation);
  }

  cleanupStateEvents(state) {
    for (const event of state.__events ?? []) {
      event?.remove?.(false);
    }

    state.__events = [];
  }

  deactivateAll() {
    for (const id of [
      ...this.activeMutations.keys()
    ]) {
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
