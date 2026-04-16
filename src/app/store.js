// @ts-check

export class AppStore {
  constructor() {
    /** @type {Map<string, Set<(payload?: any) => void>>} */
    this.listeners = new Map();
  }

  /**
   * @param {string} eventName
   * @param {(payload?: any) => void} handler
   * @returns {() => void}
   */
  subscribe(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName)?.add(handler);
    return () => this.listeners.get(eventName)?.delete(handler);
  }

  /**
   * @param {string} eventName
   * @param {any} payload
   */
  publish(eventName, payload) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }
}
