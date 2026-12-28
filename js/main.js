import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, Raycaster, Plane, BoxGeometry, CylinderGeometry, PlaneGeometry, RoundedBoxGeometry,
  MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, DirectionalLight, HemisphereLight,
  ACESFilmicToneMapping, PCFShadowMap, PMREMGenerator, RoomEnvironment, AdditiveBlending,
} from 'three';
import { createWall } from 'wall';
import { ITEMS } from 'items';
import { createMusic } from 'music';
import { words, norwegian } from 'words';

const $ = id => document.getElementById(id);
document.documentElement.lang = norwegian ? 'nb' : 'en';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const music = createMusic();

try { await document.fonts.load("100px 'Bowlby One'"); } catch { /* pins will spell it in another font */ }

let renderer;
try { renderer = new WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { console.warn(e); }
if (renderer) run();

function run() {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 1, 80);
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .42;
  scene.add(new HemisphereLight('#fff4e6', '#7a2415', .55));
  const sun = new DirectionalLight('#fff0dc', 3.1);
  sun.position.set(-9, 13, 13); sun.target.position.set(0, -.5, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // ---- the till
  const BELT_Y = -3.05, BELT_Z = 5.2, ITEM_GAP = 3.9;
  const counter = new Group(); scene.add(counter);
  const solid = (geo, m, x, y, z) => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; counter.add(o); return o; };
  const cream = new MeshStandardMaterial({ color: '#ffe6c2', roughness: .45 }), steel = new MeshStandardMaterial({ color: '#c8c6c2', roughness: .22, metalness: .95 });
  solid(new BoxGeometry(60, 9, 4.6), cream, 0, BELT_Y - 4.66, BELT_Z);
  for (const z of [-1, 1]) solid(new RoundedBoxGeometry(60, .3, .42, 3, .1), steel, 0, BELT_Y - .06, BELT_Z + z * 1.98);
  const ribs = document.createElement('canvas'); ribs.width = 64; ribs.height = 8;
  { const g = ribs.getContext('2d'); g.fillStyle = '#2c2523'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#4a3f3b'; g.fillRect(0, 0, 5, 8); g.fillStyle = '#171211'; g.fillRect(5, 0, 5, 8); }
  const ribMap = new CanvasTexture(ribs); ribMap.wrapS = ribMap.wrapT = RepeatWrapping; ribMap.repeat.set(150, 1); ribMap.colorSpace = SRGBColorSpace; ribMap.anisotropy = 8;
  const belt = solid(new PlaneGeometry(60, 3.6), new MeshStandardMaterial({ map: ribMap, roughness: .38, metalness: .1 }), 0, BELT_Y, BELT_Z); belt.rotation.x = -Math.PI / 2; belt.castShadow = false;

  const laser = new Mesh(new PlaneGeometry(3.6, .05), new MeshBasicMaterial({ color: '#ff2a12', transparent: true, opacity: 0, blending: AdditiveBlending, depthTest: false, toneMapped: false }));
  laser.renderOrder = 5; scene.add(laser);

  // ---- groceries, each with an invisible button on top so keyboards can shop too
  const goods = ITEMS.map(([id, make, pitch], i) => {
    const { o, tick } = make(); scene.add(o);
    const button = document.createElement('button');
    button.type = 'button'; button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${words.scan}: ${words.goods[id][0]}`);
    $('goods').append(button);
    const it = { id, pitch, o, tick, button, on: false, slot: i, hop: 0, scanned: -9 };
    button.addEventListener('click', () => scan(it));
    button.addEventListener('pointerenter', () => { it.hover = true; }); button.addEventListener('pointerleave', () => { it.hover = false; });
    button.addEventListener('focus', () => { it.focus = button.matches(':focus-visible'); }); button.addEventListener('blur', () => { it.focus = false; });
    return it;
  });

  const wall = createWall(scene);
  let now = 0, paidAt = 0, partyBar = -1;

  // ---- scanning
  $('meta').textContent = words.till; $('totalLabel').textContent = words.total;
  $('hint').textContent = words.hint;
  function scan(it) {
    music.start();
    it.on = !it.on; it.scanned = now; it.hop = 1;
    it.button.setAttribute('aria-pressed', it.on);
    music.beep(it.on ? it.pitch : it.pitch - 12); music.set(it.id, it.on);
    const { x, y } = it.o.position;
    if (it.on) {
      const li = document.createElement('li'); li.dataset.id = it.id;
      for (const w of words.goods[it.id]) li.append(Object.assign(document.createElement('span'), { textContent: w }));
      $('lines').append(li);
      wall.flood(it.id, x, y, now); wall.ripple(x, y + 1, now, .9); wall.show(it.id, now + .15, it.id === 'train' ? 9 : it.id === 'taco' ? 12 : 7);
    } else {
      $('lines').querySelector(`[data-id=${it.id}]`)?.remove(); wall.ripple(x, y + 1, now, -.6);
    }
    const n = goods.filter(g => g.on).length;
    $('receipt').hidden = !n; document.body.classList.toggle('printing', n > 0);
    $('total').textContent = words.sum(n);
    $('hint').textContent = n === 0 ? words.hint : n < 3 ? words.more : words.void;
    const all = n === ITEMS.length;
    if (all) setTimeout(() => { if (goods.every(g => g.on)) pay(); }, 900);
    else { music.set('lead', false); paidAt = 0; $('paid').hidden = true; document.body.classList.remove('paid'); }
  }
  function pay() {
    paidAt = now; partyBar = -1; music.fanfare(); music.set('lead', true);
    const p = $('paid'); p.textContent = ''; p.hidden = false; document.body.classList.add('paid');
    p.append(Object.assign(document.createElement('strong'), { textContent: words.approved }), Object.assign(document.createElement('span'), { textContent: words.bye }), document.createElement('br'),
      Object.assign(document.createElement('a'), { href: 'fjord/index.html', textContent: words.back }));
    wall.show('paid', now, 1e9); wall.flood('red', 0, 1, now); wall.ripple(0, 1, now, 1.6);
  }

  // ---- switches
  const flip = (id, label, fn) => {
    const b = $(id); b.textContent = label;
    b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); fn(v); });
  };
  flip('sound', words.sound, v => { music.mute(!v); });
  let fancy = true;
  flip('gpu', words.gpu, v => {          // life before the 5080
    fancy = v; document.body.classList.toggle('crude', !v);
    renderer.shadowMap.enabled = v; scene.environmentIntensity = v ? .42 : .1;
    scene.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (m.isMeshStandardMaterial) { m.flatShading = !v; m.needsUpdate = true; } });
    if (!paidAt) { v ? wall.show('gpu', now, 3) : wall.show('crude', now, 5); }
    resize(true);
  });

  // ---- framing
  let quality = 1, layout = {}, builtFor = '';
  const wallPlane = new Plane(new Vector3(0, 0, 1), -.5), ray = new Raycaster(), corner = new Vector3(), aim = new Vector3();
  function hit(nx, ny, out) { ray.setFromCamera(new Vector2(nx, ny), camera); return ray.ray.intersectPlane(wallPlane, out); }
  function frameCamera(px = 0, py = 0) {
    const p = layout.portrait;
    aim.set(0, p ? -1.9 : -.95, 0);
    camera.position.set(px * 1.3, (p ? 2.6 : 2.2) + py * .6, layout.dist); camera.lookAt(aim); camera.updateMatrixWorld();
  }
  function resize(force) {
    const w = innerWidth, h = innerHeight, portrait = w / h < .9;
    const cap = Math.sqrt(5e6 * quality / (w * h));
    renderer.setPixelRatio(fancy ? Math.min(devicePixelRatio || 1, 2, Math.max(cap, .6)) : 210 / Math.min(w, h));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; layout.portrait = portrait; layout.dist = portrait ? 31 : 23; camera.updateProjectionMatrix();
    frameCamera();
    const top = hit(0, 1, corner).y, side = hit(1, 1, corner).x, bottom = hit(0, -1, corner).y;
    const view = hit(1, .4, corner).x * 2 - .5;
    const key = `${portrait}${(w / h).toFixed(2)}`;
    if (key !== builtFor) {
      builtFor = key;
      const width = side * 2 + (portrait ? 1 : 2.6), lowest = Math.max(bottom, BELT_Y - (portrait ? 3 : 2.2)), hi = top + 1.2;
      const clearLow = portrait ? -1.6 : -1.5;     // the belt hides everything below this
      wall.build({ width, height: hi - lowest, centreY: (hi + lowest) / 2, midY: portrait ? (top + clearLow) / 2 : (top + clearLow) / 2 + .1, clear: top - clearLow, view, portrait });
      layout.midY = (top + clearLow) / 2;
      const c = sun.shadow.camera, r = Math.max(side + 2, 9); c.left = -r; c.right = r; c.top = Math.max(9, top + 3); c.bottom = -Math.max(9, top + 3); c.near = 1; c.far = 50; c.updateProjectionMatrix(); sun.shadow.needsUpdate = true;
      if (!fancy) wall.mesh.material.flatShading = true;
    }
  }
  addEventListener('resize', () => resize());

  // ---- pointer
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, over: null };
  const track = e => {
    pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = 1 - e.clientY / innerHeight * 2;
    pointer.over = e.target === renderer.domElement ? hit(pointer.x, pointer.y, corner)?.clone() : null;
  };
  addEventListener('pointermove', track);
  document.addEventListener('pointerleave', () => { pointer.over = null; });
  renderer.domElement.addEventListener('pointerdown', e => { track(e); if (pointer.over) { wall.ripple(pointer.over.x, pointer.over.y, now, 1); music.thud(); } });
  renderer.domElement.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') pointer.over = null; });

  // ---- loop
  let last = 0, slow = 0, frames = 0, travel = 0;
  const box = new Vector3();
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!fancy && ms - last < 80) return;                      // a cinematic 12 fps
    const dt = Math.min(.05, (ms - last) / 1000 || .016);
    if (fancy && ++frames > 40) { slow = ms - last > 30 ? slow + 1 : Math.max(0, slow - .5); if (slow > 25 && quality > .3) { slow = 0; frames = 0; quality *= .75; resize(); } }
    last = ms; now += dt;
    const calm = reduced.matches, pos = music.clock(ms), beat = Math.exp(-(pos % 4) * .75), playing = goods.some(g => g.on);
    const drums = goods[4].on || goods[5].on;

    if (paidAt && !calm) { const bar = Math.floor(pos / 32); if (partyBar < 0) partyBar = bar + 1; else if (bar > partyBar) { partyBar = bar; const g = goods[bar % 6]; wall.flood(g.id, g.o.position.x, -1, now); wall.ripple(0, layout.midY, now, 1.1); } }

    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    if (!calm) frameCamera(pointer.sx, pointer.sy);

    // The belt pauses while you are aiming at something, like a polite cashier.
    const held = goods.some(g => g.hover || g.focus) ? 0 : 1;
    layout.v = (layout.v ?? 1) + (held - (layout.v ?? 1)) * Math.min(1, dt * 6);
    const v = calm ? 0 : .42 * layout.v; travel += v * dt;
    // Tabbing to something off screen brings it round.
    const edge = hit(1, -.5, corner).x * .62, wanted = goods.find(g => g.focus && Math.abs(g.o.position.x) > edge);
    if (wanted) travel += wanted.o.position.x * Math.min(1, dt * 5);
    ribMap.offset.x = travel * 2.5 % 1;
    goods.forEach((g, i) => {
      const base = layout.portrait ? 1.95 : 2.5, SPACING = layout.portrait ? 3.4 : ITEM_GAP, LOOP = SPACING * ITEMS.length;
      const x = ((g.slot * SPACING - travel + base * SPACING) % LOOP + LOOP) % LOOP - LOOP / 2;
      g.hop = Math.max(0, g.hop - dt * 1.7);
      const jump = Math.sin(Math.min(1, 1 - g.hop) * Math.PI) * 1.1 * (g.hop > 0 ? 1 : 0);
      const bounce = g.on && !calm ? Math.abs(Math.sin(pos / 4 * Math.PI)) * .26 : 0, size = g.on ? 1.0 : (g.hover || g.focus ? 1.0 : .92);
      g.o.position.set(x, BELT_Y + .02 + (calm ? 0 : jump + bounce), BELT_Z);
      g.o.rotation.y = calm ? 0 : g.on ? Math.sin(pos / 8 * Math.PI + i) * .16 : Math.sin(now * .6 + i * 2) * .05;
      if (g.hop > 0 && !calm) g.o.rotation.y += (1 - (1 - g.hop) ** 2) * 0 + Math.PI * 2 * (1 - g.hop) ** 2;
      g.o.scale.setScalar(g.o.scale.x + (size - g.o.scale.x) * Math.min(1, dt * 12));
      g.tick(now, dt, g.on, beat);

      const px = (dx, y) => { box.set(x + dx, y, BELT_Z + .4).project(camera); return [(box.x + 1) / 2 * innerWidth, (1 - box.y) / 2 * innerHeight]; };
      const [l, t] = px(-1.75, BELT_Y + 2.25), [r, b] = px(1.75, BELT_Y - .15);
      const away = r < 0 || l > innerWidth;                     // parked inside the frame, so focusing it never scrolls the page
      Object.assign(g.button.style, { transform: `translate(${away ? 0 : l}px, ${t}px)`, width: `${r - l}px`, height: `${b - t}px`, pointerEvents: away ? 'none' : '', opacity: away ? 0 : '' });
    });

    const last_ = goods.reduce((a, g) => g.scanned > a.scanned ? g : a), since = now - last_.scanned;
    laser.material.opacity = since < .35 ? 1 - since / .35 : 0;
    laser.position.set(last_.o.position.x, BELT_Y + .2 + since * 5.4, BELT_Z + 1.3);

    wall.update(now, dt, { beat, kick: playing ? (drums ? beat : beat * .35) : 0, midY: layout.midY, calm, pointer: pointer.over, band: music.band });
    renderer.render(scene, camera);
  }
  resize();
  document.body.classList.add('live');
  requestAnimationFrame(frame);
}
