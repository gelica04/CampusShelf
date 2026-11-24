export class EventBus {
  constructor() { this.listeners = new Map(); }
  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }
  emit(event, payload) {
    for (const fn of this.listeners.get(event) || []) {
      Promise.resolve(fn(payload)).catch(err => console.error(`[event:${event}]`, err));
    }
  }
}
export const eventBus = new EventBus();
