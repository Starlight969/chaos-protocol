export class MutationRegistry {
  constructor() {
    this.mutations = new Map();
  }

  register(definition) {
    if (!definition.id || typeof definition.id !== 'string') {
      throw new Error('Mutation definition must have a string id.');
    }

    if (this.mutations.has(definition.id)) {
      throw new Error(`Mutation "${definition.id}" is already registered.`);
    }

    this.mutations.set(definition.id, definition);
    return this;
  }

  registerAll(definitions) {
    for (const definition of definitions) {
      this.register(definition);
    }

    return this;
  }

  get(id) {
    return this.mutations.get(id) ?? null;
  }

  getAll() {
    return [...this.mutations.values()];
  }

  getByCategory(category) {
    return this.getAll().filter((m) => m.category === category);
  }

  has(id) {
    return this.mutations.has(id);
  }

  get size() {
    return this.mutations.size;
  }
}
