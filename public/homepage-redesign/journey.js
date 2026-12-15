/* Reversible motion, anchored to untransformed layout boxes. Nothing
   here captures input or adjusts the page height while scrolling. */
(() => {
  const all = (selector, node = document) => Array.from(node.querySelectorAll(selector));
  const one = selector => document.querySelector(selector);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1,n));
  const pairs = all('[data-float]');
  const steps = all('.j-road li');
  const guide = one('.j-guide');
  const markers = all('.j-waypoints a');
  const counter = one('.j-waypoints b');
  const line = one('.j-road ol');
  const fixed = one('.front .contact');
  const tail = all('.j-social li, .front .footer-top>div');
  let pending = 0, current = -1, questions = [];

  // A relative base tag serves both local index.html and directory URLs.
  for (const link of all('.j-waypoints a,.front footer a[href^="index.html#"]'))
    link.href = location.href.split('#')[0] + link.hash;

  for (const button of all('[data-example]')) {
    button.addEventListener('click', () => {
      const template = button.parentElement.querySelector('template');
      showDialog('example',template.innerHTML);
      for (const node of all('.modal.example [data-icon]')) node.innerHTML = icon(node.dataset.icon);
    });
  }
  const roles = all('.j-switch button');
  for (const role of roles) {
    role.addEventListener('click', () => {
      for (const item of roles) {
        item.setAttribute('aria-pressed',String(item === role));
        document.getElementById(item.getAttribute('aria-controls')).hidden = item !== role;
      }
    });
  }

  // Measure the natural positions only when layout changes. Reading a tilted
  // element's bounding box on every frame would feed its own motion back in.
  let positions = new Map(), dirty = true;
  function invalidate(){
    dirty = true;
    schedule();
  }
  function measure() {
    positions.clear();
    for (const el of [...pairs,...steps,...questions,...tail,fixed]) {
      if (!el) continue;
      let top = 0;
      for (let parent=el; parent; parent=parent.offsetParent) {
        top += parent.offsetTop;
        if (parent !== el) top += parent.clientTop;
      }
      positions.set(el,{top,height:el.offsetHeight});
    }
    if (line) {
      const range = positions.get(steps.at(-1)).top - positions.get(steps[0]).top;
      line.style.setProperty('--length',range+'px');
    }
    dirty = false;
  }
  function set(el,name,value) {
    const v = value.toFixed(3);
    if (el.style.getPropertyValue(name) !== v) el.style.setProperty(name,v);
  }
  function draw() {
    pending = 0;
    const h = window.innerHeight;
    if (dirty) measure();
    const scroll = scrollY;
    const rect = el => {
      const r = positions.get(el);
      return {top:r.top - scroll, height:r.height};
    };
    const rows = steps.map(rect);
    const portraits = pairs.map(rect);
    const details = questions.map(rect);
    const banner = fixed && rect(fixed);
    const blocks = tail.map(rect);
    // Move the progress line in document coordinates, including when a
    // font swap or resized browser changes an individual step's height.
    if (line) {
      const range = Math.max(1,rows.at(-1).top - rows[0].top);
      const cursor = h * .43;
      const index = Math.max(0,rows.findLastIndex(r => r.top <= cursor));
      if (current !== index) {
        current = index;
        counter.textContent = String(index + 1).padStart(2,'0');
        steps.forEach((step,i) => {
          step.classList.toggle('passed',i<=index);
          step.classList.toggle('current',i===index);
          markers[i].classList.toggle('current',i===index);
          if (i===index) markers[i].setAttribute('aria-current','step');
          else markers[i].removeAttribute('aria-current');
        });
      }
      const frac = clamp((cursor - rows[0].top) / range);
      set(line,'--line',frac);
      set(guide,'--drift',1 - 2*frac);
    }
    if (still.matches) return;
    function reveal(el,r,stagger=0) {
      const entry = clamp((r.top / h - .64 + stagger) / .38);
      set(el,'--arrive',entry * entry);
    }
    portraits.forEach((r,i) => {
      const mid = (r.top + r.height / 2 - h / 2);
      set(pairs[i],'--drift',clamp(.5 + mid/(h + r.height))*2 - 1);
      reveal(pairs[i],r);
    });
    rows.forEach((r,i) => reveal(steps[i],r));
    details.forEach((r,i) => reveal(questions[i],r));
    if (fixed) reveal(fixed,banner);
    blocks.forEach((r,i) => reveal(tail[i],r,(i%4)*.023));
  }
  function schedule() {
    if (!pending) pending = requestAnimationFrame(draw);
  }
  const faqBox = one('#faq-list');
  if (faqBox) {
    function updateQuestions() {
      questions = all('details',faqBox);
      invalidate();
    }
    faqBox.addEventListener("toggle",invalidate,true);
    new MutationObserver(updateQuestions).observe(faqBox,{childList:true});
    updateQuestions();
  }
  addEventListener('scroll',schedule,{passive:true});
  for (const event of ['resize','pageshow','load']) addEventListener(event,invalidate);
  const resize = new ResizeObserver(invalidate);
  for (const box of [document.body,...pairs,line,faqBox]) if (box) resize.observe(box);
  still.addEventListener('change',schedule);
  schedule();
})();
