(() => {
  const wheelPreference = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  let wheelScroll;

  function updateWheelScroll() {
    if (!wheelPreference.matches || document.hidden) {
      wheelScroll?.destroy();
      wheelScroll = undefined;
      return;
    }

    if (!wheelScroll && window.Lenis) {
      wheelScroll = new window.Lenis({
        autoRaf: true,
        lerp: .085,
        syncTouch: false,
        allowNestedScroll: true,
        prevent: element => element.matches('textarea, select'),
      });
    }
  }

  // Keep the browser in control of anchors, keyboard scrolling and form fields.
  document.addEventListener('click', event => {
    if (event.target.closest?.('a[href^="#"]')) wheelScroll?.reset();
  });
  const scrollKeys = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ']);
  document.addEventListener('keydown', event => {
    if (scrollKeys.has(event.key) && !event.target.closest?.('input, textarea, select, [contenteditable]')) {
      wheelScroll?.reset();
    }
  });
  window.addEventListener('hashchange', () => wheelScroll?.reset());
  wheelPreference.addEventListener('change', updateWheelScroll);
  document.addEventListener('visibilitychange', updateWheelScroll);
  updateWheelScroll();
})();
