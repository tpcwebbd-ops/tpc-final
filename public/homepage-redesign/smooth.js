/* Keep the document as the only page scroller. Wheel deltas accumulate in
   CSS pixels. The camera eases to the exact destination without overshoot. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, target = 0, y = 0, written = 0, time = 0, decay = 100;

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function interrupted() {
    return reduce.matches || root.classList.contains('locked') ||
      document.hidden || Math.abs(scrollY - written) > 1;
  }
  function advance(now) {
    frame = 0;
    if (interrupted()) return;
    const dt = Math.min(64, Math.max(1, now - time));
    time = now;
    const max = Math.max(0, root.scrollHeight - root.clientHeight);
    target = Math.min(target, max);
    y += (target - y) * -Math.expm1(-dt / decay);
    if (Math.abs(target - y) < .55) y = target;
    // Bypass CSS smooth anchor navigation for individual animation frames.
    window.scrollTo({top:y, behavior:'instant'});
    written = scrollY;
    if (y !== target) frame = requestAnimationFrame(advance);
  }
  function localScroll(e) {
    for (const node of e.composedPath()) {
      if (node === document.body || node === root) break;
      if (!(node instanceof HTMLElement)) continue;
      if (node.matches('dialog,textarea,select,input,[contenteditable="true"]')) return true;
      if (node.scrollHeight > node.clientHeight + 1 &&
          /auto|scroll|overlay/.test(getComputedStyle(node).overflowY)) return true;
    }
    return false;
  }
  function wheel(e) {
    // Leave pinch zoom, horizontal gestures, dialogs and inner scrollbars native.
    const mode = e.deltaMode;
    if (!e.cancelable || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
        e.shiftKey || !e.deltaY || Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
        reduce.matches || root.classList.contains('locked') || localScroll(e)) return stop();
    const d = e.deltaY * (mode === 1 ? 36 : mode === 2 ? root.clientHeight : 1);
    const max = Math.max(0, root.scrollHeight - root.clientHeight);
    if (!max) return stop();
    if (frame && (interrupted() || (target - y) * d < 0)) stop();
    if (!frame) {
      written = y = target = scrollY;
      time = performance.now() - 8;
    }
    target = Math.max(0, Math.min(max, target + d));
    // Smaller high-frequency touchpad deltas already include platform inertia.
    decay = Math.min(110, 44 + Math.abs(d) * .66);
    e.preventDefault();
    if (!frame && target !== y) frame = requestAnimationFrame(advance);
  }
  function configure() {
    stop();
    window.removeEventListener('wheel', wheel);
    if (!reduce.matches) window.addEventListener('wheel', wheel, {passive:false});
  }
  for (const event of ['keydown','pointerdown','touchstart','blur','pagehide','hashchange','popstate'])
    window.addEventListener(event, stop, {passive:true});
  document.addEventListener('visibilitychange', stop);
  reduce.addEventListener('change', configure);
  configure();
})();
