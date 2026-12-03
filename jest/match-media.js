// jsdom has no matchMedia; Reanimated asks it whether to reduce motion.
const noop = () => {};
window.matchMedia ??= () => ({
  matches: false,
  addListener: noop,
  removeListener: noop,
  addEventListener: noop,
  removeEventListener: noop,
});
