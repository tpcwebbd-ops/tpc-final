/*
|-----------------------------------------
| setting up motion.js for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

import { courses } from "./courses";
export function setupMotion(home) {
  const controller = new AbortController();
  const { signal } = controller;
  const frames = new Set();
  function listen(target, event, callback, options) {
    target.addEventListener(event, callback, { ...(options === true ? { capture: true } : options), signal });
  }
  function watch(observer) {
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
    return observer;
  }
  function queue(callback) {
    if (signal.aborted) return;
    const frame = window.requestAnimationFrame((time) => {
      frames.delete(frame);
      callback(time);
    });
    frames.add(frame);
    return frame;
  }
  const $ = (selector, parent = home) => parent.querySelector(selector);
  const $$ = (selector, parent = home) => Array.from(parent.querySelectorAll(selector));
  const dialog = $("#detail");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const menu = document.querySelector("[data-site-menu]");
  const banner = document.querySelector("[data-site-banner]");
  const measureChrome = () => {
    if (!home) return;
    const menuHeight = menu?.getBoundingClientRect().height ?? 0;
    const bannerContent = banner?.firstElementChild;
    const bannerHeight = bannerContent?.getBoundingClientRect().height ?? 0;
    const bars = `${menuHeight + bannerHeight}px`;
    const menuSize = `${menuHeight}px`;
    if (
      home.style.getPropertyValue("--bars") === bars &&
      home.style.getPropertyValue("--site-menu-height") === menuSize
    )
      return;
    home.style.setProperty("--bars", bars);
    home.style.setProperty("--site-menu-height", menuSize);
    window.dispatchEvent(new Event("resize"));
  };
  const chromeObserver = watch(new ResizeObserver(measureChrome));
  if (menu) chromeObserver.observe(menu);
  if (banner?.firstElementChild) chromeObserver.observe(banner.firstElementChild);
  measureChrome();
  // The sketch follows document scroll. No scroll locking or synthetic wheel events.
  const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(h, v));
  const hero = $("#hero-scene"),
    stage = $("#model-stage"),
    chapters = $$(".chapter"),
    chapterNav = $$("[data-scene]");
  const fixedArt = $(".banner-picture");
  let movFrame = 0,
    activeChapter = -1;
  const stackedBook = matchMedia("(max-width:760px) and (min-height:510px),(max-width:549px)");
  function chapterFocus() {
    return stackedBook.matches ? 0.7 : 0.55;
  }
  if (stage) {
    const lazy = watch(
      new IntersectionObserver(
        (entries) => {
          if (!entries.some((x) => x.isIntersecting)) return;
          import("./book")
            .then(({ renderBook }) => {
              if (!signal.aborted) renderBook(stage, signal);
            })
            .catch(() => stage.classList.remove("loaded"));
          lazy.disconnect();
        },
        { rootMargin: "450px 0px" },
      ),
    );
    lazy.observe(stage);
    chapterNav.forEach((b, i) =>
      listen(b, "click", () => {
        const r = chapters[i].getBoundingClientRect();
        const focus = chapterFocus();
        let target = scrollY + r.top + r.height / 2 - innerHeight * focus;
        // Keep the entire heading below the sticky art, even if the chapter
        // is taller than the free space on this phone.
        if (stackedBook.matches) {
          const pinned = $(".pinned");
          const occupied = parseFloat(getComputedStyle(pinned).top) + pinned.offsetHeight;
          target = Math.min(target, scrollY + r.top - occupied);
        }
        scrollTo({ top: target, behavior: reduced.matches ? "instant" : "smooth" });
      }),
    );
  }
  function frame() {
    movFrame = 0;
    const vh = innerHeight;
    const hr = hero?.getBoundingClientRect(),
      cr = fixedArt?.getBoundingClientRect();
    const metrics = chapters.map((c) => c.getBoundingClientRect());
    if (hero && hr.bottom > -vh * 0.3) {
      const s = reduced.matches ? 0 : clamp(scrollY / (hr.height + hr.top + scrollY));
      hero.style.setProperty("--travel", s.toFixed(4));
    }
    if (stage) {
      const focus = vh * chapterFocus();
      const mids = metrics.map((r) => r.top + r.height / 2);
      const idx = clamp(mids.findIndex((y) => y > focus) - 1, 0, mids.length - 2);
      const prev = mids.at(-1) <= focus ? mids.length - 2 : idx;
      const t = clamp(prev + (focus - mids[prev]) / (mids[prev + 1] - mids[prev]), -0.23, 3.25);
      const active = clamp(Math.round(t), 0, mids.length - 1);
      if (activeChapter !== active) {
        activeChapter = active;
        chapters.forEach((c, i) => {
          c.classList.toggle("active", active === i);
          chapterNav[i].setAttribute("aria-pressed", active === i);
        });
        $(".plain-book img", stage).src = "/home/assets/" + chapters[active].dataset.key + "-icon.webp";
      }
      const time = reduced.matches ? active : t,
        frac = Math.abs(time - active);
      if (stage.bookTime !== time) {
        stage.bookTime = time;
        stage.style.setProperty("--angle", time * 0.65 - 0.5 + "rad");
        stage.style.setProperty("--flip", clamp((time - Math.floor(time) - 0.24) / 0.52) * -180 + "deg");
        stage.style.setProperty("--shrink", clamp((0.5 - frac) * 4, 0.01, 1));
        stage.dispatchEvent(new Event("drawpage"));
      }
    }
    if (cr && cr.top < vh && cr.bottom > 0 && !reduced.matches)
      fixedArt.style.setProperty("--pan", ((cr.top + cr.height * 0.5) / vh - 0.5) * -12 + "%");
  }
  function schedule() {
    if (!movFrame) movFrame = queue(frame);
  }
  listen(window, "scroll", schedule, { passive: true });
  listen(window, "resize", schedule);
  listen(window, "load", schedule);
  listen(reduced, "change", schedule);
  watch(new ResizeObserver(schedule)).observe(document.body);
  schedule();

  // One course controls the scene, information, applications and orbit.
  if (hero) {
    hero.style.setProperty("--bars", "0px");
    const period = 5000;
    const orbit = $(".spot-orbit", hero),
      buttons = $$(".spot-orbit button", hero);
    const names = $("#headline", hero),
      layers = $$("[data-feature]", hero);
    const art = $$("[data-slide]", hero),
      actions = $$(".spot-actions>*", hero);
    const demo = $('[data-hero-action="demo"]', hero);
    const enrol = $('[data-hero-action="enroll"]', hero);
    const details = $('[data-hero-action="details"]', hero);
    const total = courses.length;
    let index = 0,
      timeout,
      paused = reduced.matches,
      visible = false;
    let progressAnimation;
    listen(
      signal,
      "abort",
      () => {
        clearTimeout(timeout);
        progressAnimation?.cancel();
        progress.remove();
      },
      { once: true },
    );
    const progress = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    progress.setAttribute("viewBox", "0 0 100 100");
    progress.setAttribute("aria-hidden", "true");
    progress.classList.add("spot-progress");
    const progressCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    progressCircle.setAttribute("cx", "50");
    progressCircle.setAttribute("cy", "50");
    progressCircle.setAttribute("r", "47");
    progressCircle.setAttribute("pathLength", "100");
    progress.appendChild(progressCircle);
    let held = false,
      overAction = false,
      onAction = false,
      keyboardInOrbit = false;
    const wrap = (n) => (n + total) % total;
    function scheduleSlides() {
      clearTimeout(timeout);
      progressAnimation?.cancel();
      buttons[index].appendChild(progress);
      if (!visible || paused || document.hidden || held || overAction || onAction || keyboardInOrbit || dialog.open)
        return;
      progressAnimation = progressCircle.animate([{ strokeDashoffset: "100" }, { strokeDashoffset: "0" }], {
        duration: period,
        fill: "forwards",
      });
      timeout = setTimeout(() => step(1), period);
    }
    function syncOrbit() {
      orbit.classList.toggle("stopped", paused);
      for (const [i, button] of buttons.entries()) {
        const delta = wrap(i - index);
        const place = delta === 0 ? "current" : delta === 1 ? "next" : delta === total - 1 ? "previous" : "out";
        const label =
          place === "current"
            ? paused
              ? "স্লাইডশো চালু করুন"
              : "স্লাইডশো থামান"
            : place === "next"
              ? "পরের কোর্স"
              : "আগের কোর্স";
        button.dataset.place = place;
        button.dataset.side = delta <= total / 2 ? "high" : "low";
        button.setAttribute("aria-label", label + " · " + courses[i].title);
        button.title = label + " · " + courses[i].title;
        button.tabIndex = place === "out" ? -1 : 0;
        button.inert = place === "out";
        button.setAttribute("aria-hidden", String(button.inert));
        if (place === "current") button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      }
    }
    function setPause(state) {
      paused = state;
      syncOrbit();
      scheduleSlides();
    }
    function displayCourse(animate) {
      const course = courses[index];
      hero.dataset.courseId = course.id;
      names.setAttribute("aria-label", course.title);
      for (const item of layers) {
        const hidden = item.dataset.feature !== course.id;
        item.setAttribute("aria-hidden", String(hidden));
        item.inert = hidden;
      }
      for (const item of art) {
        const current = item.dataset.slide === course.id;
        item.classList.toggle("on", current);
        item.setAttribute("aria-hidden", String(!current));
      }
      enrol.dataset.id = demo.dataset.id = course.id;
      demo.dataset.admission = course.demo ? "demo" : "ask";
      $("span", demo).textContent = course.demo ? "ফ্রি ডেমো ক্লাসে অংশ নিন" : "ফ্রি ক্লাসের খোঁজ নিন";
      $(".spot-short", demo).textContent = course.demo ? "ফ্রি ডেমো ক্লাস" : "ফ্রি ক্লাসের খোঁজ";
      details.dataset.course = course.id;
      actions.forEach((action, i) => {
        action.setAttribute(
          "aria-label",
          (action === demo ? $("span", demo) : action).textContent.trim() + " · " + course.title,
        );
        if (animate && !reduced.matches && action.animate) {
          action
            .getAnimations()
            .filter((a) => a.id === "course-action")
            .forEach((a) => a.cancel());
          action.animate(
            [
              { opacity: 0, transform: "translateY(12px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              id: "course-action",
              duration: 340,
              delay: 1370 + i * 100,
              easing: "cubic-bezier(.17,.75,.26,1)",
              fill: "backwards",
            },
          );
        }
      });
      syncOrbit();
      scheduleSlides();
    }
    function step(direction, focusPlace) {
      hero.dataset.turn = direction > 0 ? "forward" : "back";
      index = wrap(index + direction);
      displayCourse(true);
      if (focusPlace) $('[data-place="' + focusPlace + '"]', orbit).focus({ preventScroll: true });
    }
    orbit.hidden = false;
    displayCourse(true);
    // Do not animate the orbit from its initial, unpositioned state.
    queue(() => queue(() => orbit.classList.add("ready")));
    listen(orbit, "click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      const place = button.dataset.place;
      if (place === "current") setPause(!paused);
      if (place === "next" || place === "previous") step(place === "next" ? 1 : -1, event.detail === 0 ? place : null);
    });
    listen(orbit, "keydown", (event) => {
      const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      step(direction, "current");
    });
    listen(orbit, "focusin", (event) => {
      keyboardInOrbit = event.target.matches(":focus-visible") && event.target.dataset.place !== "current";
      scheduleSlides();
    });
    listen(orbit, "focusout", () => {
      keyboardInOrbit = false;
      scheduleSlides();
    });
    // A gesture changes the course only after horizontal movement dominates.
    let touch;
    listen(
      hero,
      "touchstart",
      (e) => {
        touch = e.touches.length === 1 && !e.target.closest("a,button") ? e.touches[0] : null;
      },
      { passive: true },
    );
    listen(
      hero,
      "touchend",
      (e) => {
        if (!touch) return;
        const dx = touch.clientX - e.changedTouches[0].clientX,
          dy = touch.clientY - e.changedTouches[0].clientY;
        touch = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(Math.sign(dx));
      },
      { passive: true },
    );
    listen(
      hero,
      "touchcancel",
      () => {
        touch = null;
      },
      { passive: true },
    );
    // Keep the current course stable while choosing an action or using a form.
    for (const node of [...actions, ...$$(".spot-enquiry button", hero)]) {
      listen(node, "pointerenter", (e) => {
        if (e.pointerType === "mouse") {
          overAction = true;
          scheduleSlides();
        }
      });
      listen(node, "pointerleave", () => {
        overAction = false;
        scheduleSlides();
      });
      listen(node, "focus", () => {
        onAction = node.matches(":focus-visible");
        scheduleSlides();
      });
      listen(node, "blur", () => {
        onAction = false;
        scheduleSlides();
      });
    }
    listen(hero, "pointerdown", () => {
      held = true;
      scheduleSlides();
    });
    for (const event of ["pointerup", "pointercancel"])
      listen(window, event, () => {
        if (held) {
          held = false;
          scheduleSlides();
        }
      });
    watch(new MutationObserver(scheduleSlides)).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    watch(
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        scheduleSlides();
      }),
    ).observe(hero);
    listen(document, "visibilitychange", scheduleSlides);
    listen(reduced, "change", (e) => setPause(e.matches));
  }

  // Each course has its own interval on the page. Native scrolling stays available
  // in both directions, including momentum, Page Up/Down and scroll restoration.
  function deck() {
    const track = home.querySelector("#programs .deck-track");
    if (!track || !CSS.supports("position", "sticky")) return;
    const pin = track.querySelector(".deck-pin");
    const body = track.querySelector(".deck-body");
    const tools = track.querySelector(".deck-tools");
    const index = tools.querySelector(".deck-index b");
    const cards = Array.from(track.querySelectorAll(".course-sheet"));
    const selectors = Array.from(tools.querySelectorAll("button"));
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const last = cards.length - 1;
    const margin = 0.16; // Short first/last intervals since the stack also scrolls into/out of view.
    const steps = last + 2 * margin;
    let active = -1,
      pinTop = 0,
      step = 1,
      frameId = 0;
    track.style.setProperty("--steps", steps);
    track.classList.add("is-stack");
    tools.hidden = false;

    function setCard(current) {
      if (current === active) return;
      const moveFocus = cards[active] === document.activeElement;
      // A direct jump never sweeps the intervening cards through the foreground.
      track.classList.toggle("jumping", Math.abs(active - current) > 1);
      const reverse = active === current + 1;
      active = current;
      cards.forEach((card, i) => {
        const depth = active - i;
        // While reversing, restore the oldest edge only when the departing
        // card clears the stack. A fast swipe can have only one card in flight.
        card.classList.toggle("leaving", reverse && depth === -1);
        card.classList.toggle("restored", reverse && depth === 3);
        card.dataset.level = depth < 0 ? "next" : depth > 3 ? "past" : String(depth);
        card.inert = depth !== 0;
        card.setAttribute("aria-hidden", String(depth !== 0));
        selectors[i].setAttribute("aria-pressed", String(i === active));
      });
      index.textContent = String(current + 1).padStart(2, "0");
      if (moveFocus) cards[active].focus({ preventScroll: true });
    }

    function draw() {
      frameId = 0;
      const distance = pinTop - track.getBoundingClientRect().top;
      const position = distance / step - margin;
      setCard(Math.max(0, Math.min(last, Math.round(position))));
      if (distance >= -step && distance <= (steps + 1) * step) {
        const offset = Math.max(-0.5, Math.min(0.5, position - active));
        cards[active].style.setProperty("--drift", reducedMotion.matches ? "0%" : (-14 * offset).toFixed(2) + "%");
      }
    }
    function queueDraw() {
      if (!frameId) frameId = queue(draw);
    }
    function measure() {
      pinTop = parseFloat(home.style.getPropertyValue("--bars")) || 110;
      step = Math.max(1, (track.offsetHeight - pin.offsetHeight) / steps);
      pin.style.setProperty("--pin", pinTop + "px");
      queueDraw();
    }
    function select(i) {
      const start = scrollY + track.getBoundingClientRect().top - pinTop;
      window.scrollTo({ top: start + step * (i + margin), behavior: "instant" });
      queueDraw();
    }
    selectors.forEach((button, i) => {
      listen(button, "click", () => select(i));
      listen(button, "keydown", (event) => {
        const dest = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: last }[
          event.key
        ];
        if (dest === undefined || event.altKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        const target = Math.max(0, Math.min(last, dest));
        selectors[target].focus({ preventScroll: true });
        select(target);
      });
    });
    measure();
    queue(() => queue(() => track.classList.add("ready")));
    listen(window, "scroll", queueDraw, { passive: true });
    listen(window, "pageshow", queueDraw);
    listen(window, "resize", measure);
    listen(reducedMotion, "change", queueDraw);
    const observer = watch(new ResizeObserver(measure));
    [pin, body, track, document.body].forEach((el) => observer.observe(el));
  }
  deck();

  /* Both stories use native scroll. The selected panel settles even when the
   wheel or a touch gesture stops halfway through a scroll interval. */
  function teaching() {
    const tracks = home.querySelectorAll(".workshop .flow-track");
    if (!tracks.length || !CSS.supports("position", "sticky")) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");

    function setup(track) {
      const pin = track.querySelector(".flow-pin");
      const rail = pin.querySelector("[data-select]");
      const buttons = Array.from(rail.querySelectorAll("button"));
      const panels = Array.from(pin.querySelectorAll("[data-panel]"));
      const last = buttons.length - 1;
      const lead = 0.18;
      const intervals = last + 2 * lead;
      let current = -1,
        top = 0,
        pace = 0;
      rail.hidden = false;
      track.classList.add("pinned-flow");
      track.style.setProperty("--steps", intervals);

      function display(index) {
        if (index === current) return;
        const reverse = current === index + 1;
        const focused = document.activeElement;
        const hadFocus = panels.some((panel) => panel.contains(focused));
        track.classList.toggle("jump", Math.abs(index - current) > 1);
        current = index;
        panels.forEach((panel) => {
          const depth = index - Number(panel.dataset.panel);
          // Limit the stack to one complete page and three rear edges.
          panel.dataset.depth = depth < 0 ? "next" : depth > 3 ? "gone" : String(depth);
          panel.classList.toggle("departing", reverse && depth === -1);
          panel.classList.toggle("restoring", reverse && depth === 3);
          panel.inert = depth !== 0;
          panel.setAttribute("aria-hidden", String(depth !== 0));
        });
        buttons.forEach((button, i) => {
          button.setAttribute("aria-pressed", String(index === i));
          button.tabIndex = index === i ? 0 : -1;
        });
        rail.style.setProperty("--fraction", index / last);
        if (hadFocus || (rail.contains(focused) && focused.matches(":focus-visible"))) {
          buttons[index].focus({ preventScroll: true });
        }
      }
      function draw() {
        if (!pace) return;
        const position = (top - track.getBoundingClientRect().top) / pace - lead;
        const index = Math.max(0, Math.min(last, Math.round(position)));
        display(index);
        if (!still.matches && position > -0.6 && position < last + 0.6) {
          // Small perspective shift between transitions, tied to scroll distance.
          const drift = (Math.max(-0.5, Math.min(0.5, position - index)) * 2).toFixed(3);
          pin.style.setProperty("--lean", drift + "deg");
        }
      }
      function measure() {
        top = parseFloat(home.style.getPropertyValue("--bars")) || 110;
        pin.style.setProperty("--inset", top + "px");
        const excess = Math.max(0, top + pin.offsetHeight - document.documentElement.clientHeight);
        // At large font sizes let the page scroll freely; direct selectors stay usable.
        const manual = excess > 30;
        if (track.classList.toggle("manual", manual)) {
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
          scrollTo({ top: start + pace * (i + lead), behavior: "instant" });
        }
        display(i);
      }
      buttons.forEach((button, i) => {
        listen(button, "click", () => choose(i));
        listen(button, "keydown", (event) => {
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          const dest = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: last }[
            event.key
          ];
          if (dest === undefined) return;
          event.preventDefault();
          const next = Math.max(0, Math.min(last, dest));
          buttons[next].focus({ preventScroll: true });
          choose(next);
        });
      });
      const observer = watch(new ResizeObserver(measure));
      [pin, track, document.body].forEach((el) => observer.observe(el));
      measure();
      queue(() => queue(() => track.classList.add("live")));
      return { measure, draw };
    }
    const stories = Array.from(tracks, setup);
    let frame = 0;
    function schedule() {
      if (!frame)
        frame = queue(() => {
          frame = 0;
          stories.forEach((story) => story.draw());
        });
    }
    listen(window, "scroll", schedule, { passive: true });
    listen(window, "pageshow", schedule);
    listen(window, "resize", () => stories.forEach((story) => story.measure()));
  }
  teaching();

  /* Reversible motion, anchored to untransformed layout boxes. Nothing
   here captures input or adjusts the page height while scrolling. */
  function journey() {
    const all = (selector, node = home) => Array.from(node.querySelectorAll(selector));
    const one = (selector) => home.querySelector(selector);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (n) => Math.max(0, Math.min(1, n));
    const pairs = all("[data-float]");
    const steps = all(".j-road li");
    const guide = one(".j-guide");
    const markers = all(".j-waypoints a");
    const counter = one(".j-waypoints b");
    const line = one(".j-road ol");
    const fixed = one(".contact");
    const tail = all(".j-social li");
    let pending = 0,
      current = -1,
      questions = [];

    const roles = all(".j-switch button");
    for (const role of roles) {
      listen(role, "click", () => {
        for (const item of roles) {
          item.setAttribute("aria-pressed", String(item === role));
          home.querySelector("#" + item.getAttribute("aria-controls")).hidden = item !== role;
        }
      });
    }

    // Measure the natural positions only when layout changes. Reading a tilted
    // element's bounding box on every frame would feed its own motion back in.
    let positions = new Map(),
      dirty = true;
    function invalidate() {
      dirty = true;
      schedule();
    }
    function measure() {
      positions.clear();
      for (const el of [...pairs, ...steps, ...questions, ...tail, fixed]) {
        if (!el) continue;
        let top = 0;
        for (let parent = el; parent; parent = parent.offsetParent) {
          top += parent.offsetTop;
          if (parent !== el) top += parent.clientTop;
        }
        positions.set(el, { top, height: el.offsetHeight });
      }
      if (line) {
        const range = positions.get(steps.at(-1)).top - positions.get(steps[0]).top;
        line.style.setProperty("--length", range + "px");
      }
      dirty = false;
    }
    function set(el, name, value) {
      const v = value.toFixed(3);
      if (el.style.getPropertyValue(name) !== v) el.style.setProperty(name, v);
    }
    function draw() {
      pending = 0;
      const h = window.innerHeight;
      if (dirty) measure();
      const scroll = scrollY;
      const rect = (el) => {
        const r = positions.get(el);
        return { top: r.top - scroll, height: r.height };
      };
      const rows = steps.map(rect);
      const portraits = pairs.map(rect);
      const details = questions.map(rect);
      const banner = fixed && rect(fixed);
      const blocks = tail.map(rect);
      // Move the progress line in document coordinates, including when a
      // font swap or resized browser changes an individual step's height.
      if (line) {
        const range = Math.max(1, rows.at(-1).top - rows[0].top);
        const cursor = h * 0.43;
        const index = Math.max(
          0,
          rows.findLastIndex((r) => r.top <= cursor),
        );
        if (current !== index) {
          current = index;
          counter.textContent = String(index + 1).padStart(2, "0");
          steps.forEach((step, i) => {
            step.classList.toggle("passed", i <= index);
            step.classList.toggle("current", i === index);
            markers[i].classList.toggle("current", i === index);
            if (i === index) markers[i].setAttribute("aria-current", "step");
            else markers[i].removeAttribute("aria-current");
          });
        }
        const frac = clamp((cursor - rows[0].top) / range);
        set(line, "--line", frac);
        set(guide, "--drift", 1 - 2 * frac);
      }
      if (still.matches) return;
      function reveal(el, r, stagger = 0) {
        const entry = clamp((r.top / h - 0.64 + stagger) / 0.38);
        set(el, "--arrive", entry * entry);
      }
      portraits.forEach((r, i) => {
        const mid = r.top + r.height / 2 - h / 2;
        set(pairs[i], "--drift", clamp(0.5 + mid / (h + r.height)) * 2 - 1);
        reveal(pairs[i], r);
      });
      rows.forEach((r, i) => reveal(steps[i], r));
      details.forEach((r, i) => reveal(questions[i], r));
      if (fixed) reveal(fixed, banner);
      blocks.forEach((r, i) => reveal(tail[i], r, (i % 4) * 0.023));
    }
    function schedule() {
      if (!pending) pending = queue(draw);
    }
    const faqBox = one("#faq-list");
    if (faqBox) {
      function updateQuestions() {
        questions = all("details", faqBox);
        invalidate();
      }
      listen(faqBox, "toggle", invalidate, true);
      watch(new MutationObserver(updateQuestions)).observe(faqBox, { childList: true });
      updateQuestions();
    }
    listen(window, "scroll", schedule, { passive: true });
    for (const event of ["resize", "pageshow", "load"]) listen(window, event, invalidate);
    const resize = watch(new ResizeObserver(invalidate));
    for (const box of [document.body, ...pairs, line, faqBox]) if (box) resize.observe(box);
    listen(still, "change", schedule);
    schedule();
  }
  journey();

  /* Keep the document as the only page scroller. Wheel deltas accumulate in
   CSS pixels. The camera eases to the exact destination without overshoot. */
  function smooth() {
    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      target = 0,
      y = 0,
      written = 0,
      time = 0,
      decay = 100;

    function stop() {
      if (frame) {
        cancelAnimationFrame(frame);
        frames.delete(frame);
      }
      frame = 0;
    }
    function interrupted() {
      return reduce.matches || dialog.open || document.hidden || Math.abs(scrollY - written) > 1;
    }
    function advance(now) {
      frame = 0;
      if (interrupted()) return;
      const dt = Math.min(64, Math.max(1, now - time));
      time = now;
      const max = Math.max(0, root.scrollHeight - root.clientHeight);
      target = Math.min(target, max);
      y += (target - y) * -Math.expm1(-dt / decay);
      if (Math.abs(target - y) < 0.55) y = target;
      // Bypass CSS smooth anchor navigation for individual animation frames.
      window.scrollTo({ top: y, behavior: "instant" });
      written = scrollY;
      if (y !== target) frame = queue(advance);
    }
    function localScroll(e) {
      for (const node of e.composedPath()) {
        if (node === document.body || node === root) break;
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches('dialog,textarea,select,input,[contenteditable="true"]')) return true;
        if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll|overlay/.test(getComputedStyle(node).overflowY))
          return true;
      }
      return false;
    }
    function wheel(e) {
      // Leave pinch zoom, horizontal gestures, dialogs and inner scrollbars native.
      const mode = e.deltaMode;
      if (
        !e.cancelable ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey ||
        !e.deltaY ||
        Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
        reduce.matches ||
        dialog.open ||
        localScroll(e)
      )
        return stop();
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
      decay = Math.min(110, 44 + Math.abs(d) * 0.66);
      e.preventDefault();
      if (!frame && target !== y) frame = queue(advance);
    }
    function configure() {
      stop();
      window.removeEventListener("wheel", wheel);
      if (!reduce.matches) listen(window, "wheel", wheel, { passive: false });
    }
    for (const event of ["keydown", "pointerdown", "touchstart", "blur", "pagehide", "hashchange", "popstate"])
      listen(window, event, stop, { passive: true });
    listen(document, "visibilitychange", stop);
    listen(reduce, "change", configure);
    configure();
  }
  smooth();

  return () => {
    controller.abort();
    frames.forEach((id) => cancelAnimationFrame(id));
  };
}
