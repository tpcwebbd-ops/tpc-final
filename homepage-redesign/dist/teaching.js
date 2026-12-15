/* Both stories use native scroll. The selected panel settles even when the
   wheel or a touch gesture stops halfway through a scroll interval. */
(() => {
  const tracks = document.querySelectorAll('.workshop .flow-track');
  if (!tracks.length || !CSS.supports('position', 'sticky')) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function setup(track) {
    const pin = track.querySelector('.flow-pin');
    const rail = pin.querySelector('[data-select]');
    const buttons = Array.from(rail.querySelectorAll('button'));
    const panels = Array.from(pin.querySelectorAll('[data-panel]'));
    const layout = pin.querySelector('.class-layout');
    const last = buttons.length - 1;
    const lead = .18;
    const intervals = last + 2 * lead;
    let current = -1, top = 0, pace = 0;
    rail.hidden = false;
    track.classList.add('pinned-flow');
    track.style.setProperty('--steps', intervals);

    function display(index) {
      if (index === current) return;
      const reverse = current === index + 1;
      const focused = document.activeElement;
      const hadFocus = panels.some(panel => panel.contains(focused));
      track.classList.toggle('jump', Math.abs(index - current) > 1);
      current = index;
      panels.forEach(panel => {
        const depth = index - Number(panel.dataset.panel);
        // Limit the stack to one complete page and three rear edges.
        panel.dataset.depth = depth < 0 ? 'next' : depth > 3 ? 'gone' : String(depth);
        panel.classList.toggle('departing', reverse && depth === -1);
        panel.classList.toggle('restoring', reverse && depth === 3);
        panel.inert = depth !== 0;
        panel.setAttribute('aria-hidden', String(depth !== 0));
      });
      buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(index === i));
        button.tabIndex = index === i ? 0 : -1;
      });
      rail.style.setProperty('--fraction', index / last);
      if (hadFocus || (rail.contains(focused) && focused.matches(':focus-visible'))) {
        buttons[index].focus({preventScroll:true});
      }
    }
    function draw() {
      if (!pace) return;
      const position = (top - track.getBoundingClientRect().top) / pace - lead;
      const index = Math.max(0, Math.min(last, Math.round(position)));
      display(index);
      if (!still.matches && position > -.6 && position < last + .6) {
        // Small perspective shift between transitions, tied to scroll distance.
        const drift = (Math.max(-.5,Math.min(.5,position-index)) * 2).toFixed(3);
        pin.style.setProperty('--lean', drift + 'deg');
      }
    }
    function measure() {
      const bar = 0;
      const room = document.documentElement.clientHeight - bar;
      const free = room - pin.offsetHeight;
      const heading = layout ? pin.offsetHeight - layout.offsetHeight : 0;
      // Let the class heading pass the menu if the picture and copy need the space.
      const offset = free < 16 && heading ? -heading + Math.min(22, (free + heading) / 2)
        : Math.min(layout ? 100 : 48, Math.max(8, free * (layout ? .46 : .28)));
      top = bar + Math.round(offset);
      pin.style.setProperty('--inset', top + 'px');
      const excess = Math.max(0, top + pin.offsetHeight - document.documentElement.clientHeight);
      // At large font sizes let the page scroll freely; direct selectors stay usable.
      const manual = excess > 30;
      if (track.classList.toggle('manual', manual)) {
        pace = 0;
        if (current < 0) display(0);
      } else {
        pace = Math.max(1, (track.offsetHeight - pin.offsetHeight) / intervals);
        draw();
      }
    }
    function choose(i) {
      if (pace) {
        const start = scrollY + track.getBoundingClientRect().top - top;
        scrollTo({top:start + pace * (i + lead), behavior:'instant'});
      }
      display(i);
    }
    buttons.forEach((button,i) => {
      button.addEventListener('click', () => choose(i));
      button.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const dest = {ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:last}[event.key];
        if (dest === undefined) return;
        event.preventDefault();
        const next = Math.max(0, Math.min(last,dest));
        buttons[next].focus({preventScroll:true});
        choose(next);
      });
    });
    const observer = new ResizeObserver(measure);
    [pin, track, document.body].forEach(el => observer.observe(el));
    measure();
    requestAnimationFrame(() => requestAnimationFrame(() => track.classList.add('live')));
    return {measure,draw};
  }
  const stories = Array.from(tracks,setup);
  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      stories.forEach(story => story.draw());
    });
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  addEventListener('resize', () => stories.forEach(story => story.measure()));
})();
