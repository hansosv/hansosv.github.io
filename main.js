(async () => {
  const $ = id => document.getElementById(id);
  const canvas = $('fjord'), caption = $('caption'), slider = $('time'), nowButton = $('now'), boatButton = $('boat');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const no = /^(nb|nn|no|da|sv)\b/i.test(navigator.language);
  const text = no ? {
    hint: ['Trykk på båten for å fiske.', 'Dra i himmelen for å flytte sola.'],
    boat: 'Fisk', time: 'Klokkeslett', now: 'Nå', clock: 'i Norge', biting: 'Noe napper …',
    count: (n, all) => `${n} av ${all} fanget`,
    serpent: 'Sjøormen ber om litt privatliv.', all: 'Fjorden er tom. Bra jobba, tror vi.',
  } : {
    hint: ['Click the boat to fish.', 'Drag the sky to move the sun.'],
    boat: 'Go fishing', time: 'Time of day', now: 'Now', clock: 'in Norway', biting: 'Something’s biting …',
    count: (n, all) => `${n} of ${all} caught`,
    serpent: 'The sea serpent would like some privacy.', all: 'The fjord is empty. Good job, probably.',
  };
  document.documentElement.lang = no ? 'nb' : 'en';
  boatButton.setAttribute('aria-label', text.boat);
  slider.setAttribute('aria-label', text.time);
  nowButton.textContent = text.now;

  // The cliffs are cut from this font, so it has to be here first.
  try { await document.fonts.load("100px 'Bowlby One'"); } catch { /* the fallback font makes fine cliffs too */ }
  let scene = null;
  try { scene = createScene(canvas); } catch (e) { console.warn(e); }
  if (!scene) return;   // the plain heading on a sunset stays

  // ---- caption
  let captionTimer;
  function say(main, sub = '') {
    clearTimeout(captionTimer);
    caption.style.opacity = 0;
    captionTimer = setTimeout(() => {
      caption.textContent = main;
      if (sub) caption.append(Object.assign(document.createElement('small'), { textContent: sub }));
      caption.style.opacity = 1;
    }, calm.matches ? 0 : 220);
  }
  say(...text.hint);

  // ---- time of day
  const MIN = 6e4, DAY = 1440;
  const osloFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const osloMinutes = d => { const [h, m] = osloFormat.format(d).split(':').map(Number); return h * 60 + m; };
  let shift = 0;                 // minutes away from the real time
  let shown = 0;                 // eased towards shift
  const wrap = m => ((m + DAY / 2) % DAY + DAY) % DAY - DAY / 2;
  function setShift(m, instant) {
    shift = m;
    if (instant || calm.matches) shown = m;
    nowButton.hidden = Math.abs(shift) < 1;
  }
  slider.addEventListener('input', () => setShift(+slider.value - osloMinutes(new Date()), true));
  nowButton.addEventListener('click', () => { shown = wrap(shown); setShift(0); slider.focus({ preventScroll: true }); });

  // ---- fishing
  const state = { time: 0, drain: 0, line: 238, swing: 0, bend: 0, pull: 0, item: null, surprised: false };
  const rings = [0, 1, 2, 3].map(() => [0, 0, -99]);
  let ringIndex = 0;
  const ring = (x, y) => { rings[ringIndex++ % 4] = [x, y, state.time]; };
  const floatSpot = () => {
    const { boat, boatS } = scene.layout;
    return [boat[0] + (TIP.x - 400) / 800 * boatS, boat[1]];
  };

  let caught = new Set();
  try { caught = new Set(JSON.parse(localStorage.getItem('fjord') || '[]').filter(id => CATCHES.some(c => c.id === id))); } catch { /* private mode */ }
  let deck = [];
  function nextCatch() {
    if (!deck.length) {
      const shuffled = CATCHES.filter(c => c.id !== 'plug').sort(() => Math.random() - .5);
      const fresh = c => caught.has(c.id) ? 1 : 0;
      shuffled.sort((a, b) => fresh(a) - fresh(b));
      // The plug always turns up fifth: late enough to surprise, early enough to be seen.
      shuffled.splice(4, 0, CATCHES.find(c => c.id === 'plug'));
      deck = shuffled;
    }
    return deck.shift();
  }

  const ease = t => t * t * (3 - 2 * t);
  const steps = [];              // a tiny timeline: [duration, onFrame(0..1), onEnd]
  let stepStart = 0, busy = false;
  const queue = (dur, frame, end) => steps.push([dur, frame, end]);
  function runTimeline(now) {
    if (!steps.length) { busy = false; return; }
    if (!stepStart) stepStart = now;
    const [dur, frame, end] = steps[0];
    const t = Math.min(1, (now - stepStart) / (calm.matches ? Math.min(dur, 250) : dur));
    frame?.(t);
    if (t === 1) { steps.shift(); stepStart = now; end?.(); if (!steps.length) stepStart = 0; }
  }

  function fish() {
    if (busy) return;
    busy = true;
    const DOWN = 238, UP = 34;
    if (state.item) {
      queue(500, t => { state.line = UP + (DOWN - UP + 130) * ease(t); state.swing = 0; }, () => {
        ring(...floatSpot()); state.item = null; state.line = DOWN;
      });
    }
    queue(300, null, () => { say(text.biting); ring(...floatSpot()); });
    queue(1300, t => {
      const nibble = Math.max(0, Math.sin(t * 22)) * t;
      state.bend = nibble; state.line = DOWN + nibble * 14;
    }, () => ring(...floatSpot()));
    let item;
    queue(450, t => { state.bend = 1.5 * ease(t); state.pull = ease(t); state.line = DOWN + 20; }, () => {
      item = state.item = nextCatch();
      state.line = DOWN + 20; ring(...floatSpot());
    });
    queue(700, t => {
      const e = 1 - Math.pow(1 - t, 3);
      state.line = DOWN + 20 + (UP - DOWN - 20) * e;
      state.bend = 1.5 - 1.1 * e; state.pull = 1 - e;
      state.swing = Math.sin(t * 9) * (1 - t) * .5;
    }, () => {
      state.swing = 0;
      caught.add(item.id);
      try { localStorage.setItem('fjord', JSON.stringify([...caught])); } catch { /* private mode */ }
      const done = caught.size === CATCHES.length;
      say(no ? item.no : item.en, done ? text.all : text.count(caught.size, CATCHES.length));
      if (item.id === 'plug') state.surprised = true;
    });
    queue(1, null, () => {
      if (item.id !== 'plug') return;
      queue(1300);
      queue(3800, t => { state.drain = ease(t); }, () => say(text.serpent));
      queue(5200);
      queue(3600, t => { state.drain = 1 - ease(t); }, () => {
        state.surprised = false;
        say(...text.hint.slice(0, 1), text.count(caught.size, CATCHES.length));
      });
    });
  }
  boatButton.addEventListener('click', fish);

  // ---- pointer: drag the sky, poke the water
  let drag = null;
  const toWorld = e => {
    const { w, h, lift } = scene.layout;
    return [(e.clientX - w / 2) / h, 1 - e.clientY / h - lift];
  };
  canvas.addEventListener('pointerdown', e => {
    const p = toWorld(e);
    if (p[1] < HORIZON) { if (state.drain < .5) ring(...p); return; }
    drag = { x: e.clientX, shift: shown };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', e => {
    canvas.classList.toggle('water', !drag && toWorld(e)[1] < HORIZON);
    // Half a screen is eight hours, so the sun stays under your finger.
    if (drag) setShift(drag.shift + (e.clientX - drag.x) / (scene.layout.w / 2) * 480, true);
  });
  const release = () => { drag = null; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // ---- layout
  const boat = document.createElement('canvas'), ctx = boat.getContext('2d');
  function resize() {
    scene.resize();
    const { w, h, boat: at, boatS, lift } = scene.layout, u = boatS / 800 * h;
    const cx = w / 2 + at[0] * h, cy = h - (at[1] + lift) * h;
    boat.width = boat.height = Math.round(Math.min(1400, Math.max(800, boatS * canvas.height)));
    ctx.setTransform(boat.width / 800, 0, 0, boat.width / 800, 0, 0);
    Object.assign(boatButton.style, {
      left: `${cx - 225 * u}px`, top: `${cy - 275 * u}px`, width: `${490 * u}px`, height: `${315 * u}px`,
    });
  }
  addEventListener('resize', resize);
  resize();
  document.body.classList.add('live');

  // ---- loop
  let last = 0, slow = 0, frames = 0, lost = false;
  canvas.addEventListener('webglcontextlost', () => { lost = true; document.body.classList.remove('live'); canvas.hidden = true; });

  function frame(ms) {
    if (lost) return;
    const dt = Math.min(100, ms - last || 16);
    last = ms;
    if (++frames > 20) slow = dt > 38 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 25) { slow = 0; frames = 0; scene.lowerQuality(); resize(); }

    // With reduced motion the water stands still until you touch something.
    const rippling = state.time - Math.max(...rings.map(r => r[2])) < 4;
    if (!calm.matches || rippling) state.time += dt / 1000;
    runTimeline(ms);
    shown += (shift - shown) * Math.min(1, dt / 350);

    const now = new Date(), then = new Date(+now + shown * MIN);
    const minutes = osloMinutes(then);
    const label = `${String(minutes / 60 | 0).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} ${text.clock}`;
    if ($('clock').textContent !== label) {
      $('clock').textContent = label;
      slider.value = minutes;
      slider.setAttribute('aria-valuetext', label);
    }
    const month = now.getMonth();
    drawBoat(ctx, state);
    scene.draw({ ...state, boat, rings, sky: heavens(then), winter: month >= 10 || month <= 3 ? 1 : 0 });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
