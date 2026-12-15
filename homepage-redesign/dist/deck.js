// Each course has its own interval on the page. Native scrolling stays available
// in both directions, including momentum, Page Up/Down and scroll restoration.
(() => {
  const track = document.querySelector('#programs .deck-track');
  if (!track || !CSS.supports('position','sticky')) return;
  const pin = track.querySelector('.deck-pin');
  const body = track.querySelector('.deck-body');
  const tools = track.querySelector('.deck-tools');
  const index = tools.querySelector('.deck-index b');
  const cards = Array.from(track.querySelectorAll('.course-sheet'));
  const selectors = Array.from(tools.querySelectorAll('button'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const last = cards.length - 1;
  const margin = .16; // Short first/last intervals since the stack also scrolls into/out of view.
  const steps = last + 2 * margin;
  let active = -1, pinTop = 0, step = 1, frameId = 0;
  track.style.setProperty('--steps', steps);
  track.classList.add('is-stack');
  tools.hidden = false;

  function setCard(current) {
    if (current === active) return;
    const moveFocus = cards[active] === document.activeElement;
    // A direct jump never sweeps the intervening cards through the foreground.
    track.classList.toggle('jumping', Math.abs(active - current) > 1);
    const reverse = active === current + 1;
    active = current;
    cards.forEach((card, i) => {
      const depth = active - i;
      // While reversing, restore the oldest edge only when the departing
      // card clears the stack. A fast swipe can have only one card in flight.
      card.classList.toggle('leaving', reverse && depth === -1);
      card.classList.toggle('restored', reverse && depth === 3);
      card.dataset.level = depth < 0 ? 'next' : depth > 3 ? 'past' : String(depth);
      card.inert = depth !== 0;
      card.setAttribute('aria-hidden', String(depth !== 0));
      selectors[i].setAttribute('aria-pressed', String(i === active));
    });
    index.textContent = String(current + 1).padStart(2, '0');
    if (moveFocus) cards[active].focus({preventScroll:true});
  }

  function draw() {
    frameId = 0;
    const distance = pinTop - track.getBoundingClientRect().top;
    const position = distance / step - margin;
    setCard(Math.max(0, Math.min(last, Math.round(position))));
    if (distance >= -step && distance <= (steps + 1) * step) {
      const offset = Math.max(-.5, Math.min(.5, position - active));
      cards[active].style.setProperty('--drift', reducedMotion.matches ? '0%' : (-14 * offset).toFixed(2) + '%');
    }
  }
  function queueDraw() {
    if (!frameId) frameId = requestAnimationFrame(draw);
  }
  function measure() {
    const available = document.documentElement.clientHeight - 0;
    const spare = available - pin.offsetHeight;
    const lead = pin.offsetHeight - body.offsetHeight;
    // Let the heading scroll away on short screens. Only the cards need to pin.
    const inset = spare >= 18 ? Math.min(82, spare * .47) : Math.min(12, (available - body.offsetHeight) / 2) - lead;
    pinTop = 0 + Math.round(inset);
    step = Math.max(1, (track.offsetHeight - pin.offsetHeight) / steps);
    pin.style.setProperty('--pin', pinTop + 'px');
    queueDraw();
  }
  function select(i) {
    const start = scrollY + track.getBoundingClientRect().top - pinTop;
    window.scrollTo({top:start + step * (i + margin), behavior:'instant'});
    queueDraw();
  }
  selectors.forEach((button, i) => {
    button.addEventListener('click', () => select(i));
    button.addEventListener('keydown', event => {
      const dest = {ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:last}[event.key];
      if (dest === undefined || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      const target = Math.max(0, Math.min(last, dest));
      selectors[target].focus({preventScroll:true});
      select(target);
    });
  });
  measure();
  requestAnimationFrame(() => requestAnimationFrame(() => track.classList.add('ready')));
  addEventListener('scroll', queueDraw, {passive:true});
  addEventListener('pageshow', queueDraw);
  addEventListener('resize', measure);
  reducedMotion.addEventListener('change', queueDraw);
  const observer = new ResizeObserver(measure);
  [pin, body, track, document.body].forEach(el => observer.observe(el));
})();
