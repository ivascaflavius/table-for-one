// motion.js
// Waiting that can be called off, so nothing goes on after a screen is left.

export function createTimers() {
  const running = new Set();
  return {
    after(ms, act) {
      const id = setTimeout(() => { running.delete(id); act(); }, ms);
      running.add(id);
      return id;
    },
    cancel(id) { clearTimeout(id); running.delete(id); },
    clear() { running.forEach((id) => clearTimeout(id)); running.clear(); },
  };
}
