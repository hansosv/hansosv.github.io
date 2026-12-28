// A wall of thousands of pins. Each frame a tiny greyscale picture is painted on a hidden
// canvas, one pixel per pin; bright pixels push their pin out and give it the text colour.
import { InstancedMesh, Mesh, PlaneGeometry, LatheGeometry, MeshStandardMaterial, DynamicDrawUsage, InstancedBufferAttribute, Vector2, Color } from 'three';
import { words } from 'words';

export const THEMES = {
  red:   ['#d8371c', '#fff1d8'],
  gpu:   ['#2f8f3e', '#eaffc4'],
  taco:  ['#e08a06', '#fff6da'],
  train: ['#23479f', '#ffd9c9'],
  ring:  ['#0f8f9c', '#fff3c9'],
  vinyl: ['#d8371c', '#fff1d8'],
  box:   ['#c42a6b', '#ffe9a8'],
};
const palette = Object.fromEntries(Object.entries(THEMES).map(([k, v]) => [k, v.map(c => new Color(c))]));

export function createWall(scene) {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const backing = new Mesh(new PlaneGeometry(200, 60), new MeshStandardMaterial({ roughness: .9 }));
  backing.position.z = -.75; backing.receiveShadow = true; scene.add(backing);
  let mesh, cols, rows, pitch, count, height, speed, tint, floods = [], ripples = [], tall = false, show = { type: 'title', t0: -9 };

  function build(width, tallness, centreY, portrait) {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
    tall = portrait;
    cols = portrait ? 84 : Math.round(Math.min(150, Math.max(116, 116 * width / tallness / 1.75)));
    pitch = width / cols; rows = Math.ceil(tallness / pitch); count = cols * rows;
    canvas.width = cols; canvas.height = rows;
    const r = pitch * .47;
    const profile = [[r, -2.2], [r, -.10 * pitch], [r * .93, .06 * pitch], [r * .70, .17 * pitch], [r * .36, .24 * pitch], [0, .26 * pitch]].map(p => new Vector2(...p));
    const geo = new LatheGeometry(profile, 8); geo.rotateX(Math.PI / 2);
    mesh = new InstancedMesh(geo, new MeshStandardMaterial({ roughness: .42, envMapIntensity: .55 }), count);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < count; i++) {
      const x = (i % cols - (cols - 1) / 2) * pitch, y = centreY + ((rows - 1) / 2 - (i / cols | 0)) * pitch;
      m[i * 16] = m[i * 16 + 5] = m[i * 16 + 10] = m[i * 16 + 15] = 1; m[i * 16 + 12] = x; m[i * 16 + 13] = y;
    }
    height = new Float32Array(count); speed = new Float32Array(count); tint = new Float32Array(count);
    floods = [{ x: 0, y: 0, t: -99, theme: floods.at(-1)?.theme || 'red' }]; ripples = [];
    scene.add(mesh);
  }

  // ---- painting. The middle of the visible wall sits at row `mid`.
  let mid = 0, visible = 0, vw = 0;
  const font = px => { g.font = `${px}px 'Bowlby One'`; };
  function text(str, x, y, w, maxH = 99) {           // fitted and centred on (x, y)
    font(100); const s = Math.min(w / g.measureText(str).width * 100, maxH / .74);
    font(s); g.textAlign = 'center'; g.fillText(str, x, y + s * .37); return s;
  }
  // The name gets air between the letters, or the V closes up on small screens.
  function spaced(str, x, y, w) {
    font(100); const gap = Math.max(1.6, w * .016), widths = [...str].map(c => g.measureText(c).width);
    const s = (w - gap * (str.length - 1)) / widths.reduce((a, b) => a + b) * 100; font(s); g.textAlign = 'left';
    x -= w / 2; [...str].forEach((c, i) => { g.fillText(c, x, y + s * .37); if (tall) { g.strokeStyle = '#000'; g.lineWidth = s * .045; g.strokeText(c, x, y + s * .37); } x += widths[i] * s / 100 + gap; }); return s;
  }
  function title(scale = 1) {
    if (tall) { const s = spaced('OSVOLD', cols / 2, mid - vw * .13, vw * .90 * scale); spaced('.XYZ', cols / 2, mid + s * .62, vw * .80 * scale); }
    else spaced('OSVOLD.XYZ', cols / 2, mid, vw * .90 * scale);
  }

  const paint = {
    title() { title(); },
    // a corridor flying past at an unreasonable frame rate
    gpu(t, beat) {
      g.lineWidth = Math.max(1.6, cols / 60);
      for (let i = 0; i < 7; i++) {
        const z = ((i + t * 1.6) % 7) / 7, s = z ** 2.2 * vw * .75;
        g.save(); g.translate(cols / 2, mid); g.rotate(Math.sin(t * .5) * .5 + z * .5); g.globalAlpha = .35 + z * .4;
        g.strokeRect(-s, -s * .6, s * 2, s * 1.2); g.restore();
      }
      g.globalAlpha = 1; g.fillStyle = '#000'; const w = vw * (tall ? .84 : .5), h = w * .36;
      g.fillRect(cols / 2 - w / 2, mid - h / 2, w, h); g.fillStyle = '#fff';
      text('5080', cols / 2, mid, w * .92, h * .8);
    },
    // Hans on food: does not stop
    taco(t) {
      const px = tall ? vw * .32 : visible * .42; font(px); g.textAlign = 'left';
      g.fillText(words.food, cols / 2 + vw * .1 - t * vw * (tall ? .55 : .34), mid + px * .37);
    },
    train(t, beat, dur) {
      const u = t / dur, h = visible * (tall ? .13 : .27), L = vw * (tall ? 2.1 : 1.05), y = mid + visible * (tall ? .10 : .13);
      const x = (cols / 2 + vw * .53) - (vw * 1.1 + L) * u;
      const stop = Math.min(3, Math.floor(u * 4));
      text(words.stops[stop], cols / 2, mid - visible * (tall ? .12 : .23), vw * (words.stops[stop].length > 8 ? .9 : tall ? .8 : .5), visible * .3);
      const car = L / 3;
      for (let c = 0; c < 3; c++) {
        const cx = x + c * car, w = car - 1.5;
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx, y - h / 2, w, h, c === 0 ? [h * .7, 1, 1, h * .15] : 1); g.fill();
        g.fillStyle = '#000';
        const n = 5; for (let i = c ? 0 : 1; i < n; i++) g.fillRect(cx + (i + .22) * w / n, y - h * .28, w / n * .58, h * .3);
        for (const p of [.18, .82]) { g.beginPath(); g.arc(cx + w * p, y + h * .5, h * .16, 0, 7); g.fillStyle = '#fff'; g.fill(); }
      }
      g.fillStyle = '#777';
      for (let i = -1; i < cols / 6; i++) g.fillRect(i * 6 - (t * 30 % 6) + 6, Math.round(y + h * .72), 3.4, Math.max(1, h * .08));
    },
    ring(t) {                                        // a wave pool
      for (let x = 0; x < cols; x++) {
        const a = Math.sin(x / cols * 9 + t * 2.4) + .6 * Math.sin(x / cols * 17 - t * 3.3);
        for (let k = 0; k < 4; k++) {
          const y = mid + (k - .9) * visible * .22 + a * visible * .045 * (1 + k * .25);
          g.globalAlpha = 1 - k * .16; g.fillRect(x, y, 1, visible * .075);
        }
      }
      const x = cols / 2 + vw * .3 * Math.sin(t * .5), r = visible * (tall ? .07 : .12);
      const y = mid - visible * .30 + Math.sin(x / cols * 9 + t * 2.4) * visible * .045;
      g.globalAlpha = 1; g.lineWidth = r * .62; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    },
    vinyl(t, beat, dur, band) {                      // equaliser, or a polite imitation when silent
      const n = tall ? 13 : 25, w = cols / n;
      for (let i = 0; i < n; i++) {
        const k = Math.abs(i - (n - 1) / 2) * 2 / n, live = band(Math.round(k * (n - 1)), n);
        const v = live ?? (.25 + .5 * beat * (1 - k) + .25 * Math.abs(Math.sin(i * 2.1 + t * 5)));
        const h = visible * (.05 + .8 * v) * (tall ? .6 : .9);
        g.fillRect(i * w + w * .14, mid - h / 2, w * .72, h);
      }
    },
    box(t, beat) {
      const r = tall ? vw * .30 : visible * .33;
      for (const s of [-1, 1]) {
        const x = tall ? cols / 2 : cols / 2 + s * vw * .23, y = tall ? mid + s * r * 1.08 : mid;
        g.lineWidth = r * .16;
        for (const [k, a] of [[.9, 1], [.62 + beat * .06, .55]]) { g.globalAlpha = a; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.stroke(); }
        g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r * (.28 + beat * .13), 0, 7); g.fill();
      }
    },
    paid(t) {
      if (t < 3.4) text(words.paidWall, cols / 2, mid, vw * .8 * Math.min(1, .5 + t * 4));
      else title(1);
    },
    crude() { text(words.crude, cols / 2, mid, vw * .94, visible * .3); },
  };

  function update(now, dt, s) {
    const t = now - show.t0;
    if (show.type !== 'title' && t > show.dur) show = { type: 'title', t0: now };
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, cols, rows);
    g.fillStyle = g.strokeStyle = '#fff';
    paint[show.type](Math.max(0, now - show.t0), s.beat, show.dur, s.band);
    g.globalAlpha = 1;
    const px = g.getImageData(0, 0, cols, rows).data;

    const m = mesh.instanceMatrix.array, c = mesh.instanceColor.array;
    const sdt = Math.min(dt, .04), ease = 1 - Math.exp(-dt * 26), calm = s.calm ? .25 : 1;
    ripples = ripples.filter(r => now - r.t < 3.2);
    if (floods.length > 5) floods.splice(0, floods.length - 5);
    for (let i = 0; i < count; i++) {
      const x = m[i * 16 + 12], y = m[i * 16 + 13], v = px[i * 4] / 255;
      // resting relief: slow swell, plus a soft push on every kick
      let h = v * .85 + calm * (.10 * Math.sin(x * .55 + now * .7) * Math.sin(y * .7 - now * .45)
        + s.kick * .16 * Math.cos(Math.hypot(x, y - s.midY) * 1.5 - s.beat * 2) * (1 - v * .6));
      for (const r of ripples) {
        const d = Math.hypot(x - r.x, y - r.y) - (now - r.t) * 9;
        if (d > -3 && d < 1.2) h += r.power * Math.exp(-d * d * 1.6) * Math.exp(-(now - r.t) * 1.1) * calm;
      }
      if (s.pointer) { const d2 = (x - s.pointer.x) ** 2 + (y - s.pointer.y) ** 2; if (d2 < 6) h += .55 * Math.exp(-d2 * 1.1); }
      // springy, so letters overshoot a little when they pop out
      speed[i] += ((h - height[i]) * 420 - speed[i] * 28) * sdt;
      height[i] += speed[i] * sdt;
      m[i * 16 + 14] = height[i];

      let theme = floods[0].theme;
      for (const f of floods) if (Math.hypot(x - f.x, y - f.y) < (now - f.t) * 13) theme = f.theme;
      const [bg, fg] = palette[theme];
      tint[i] += (v - tint[i]) * Math.min(1, dt * 26);
      const k = tint[i], shade = (.80 + Math.min(.45, Math.max(-.2, height[i] * .42))) * (1 - k) + k * 1.14;
      c[i * 3] += ((bg.r + (fg.r - bg.r) * k) * shade - c[i * 3]) * ease;
      c[i * 3 + 1] += ((bg.g + (fg.g - bg.g) * k) * shade - c[i * 3 + 1]) * ease;
      c[i * 3 + 2] += ((bg.b + (fg.b - bg.b) * k) * shade - c[i * 3 + 2]) * ease;
    }
    backing.material.color.lerp(palette[floods.at(-1).theme][0], Math.min(1, dt * 3)); 
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }

  return {
    build(o) {
      build(o.width, o.height, o.centreY, o.portrait);
      visible = o.clear / pitch; vw = o.view / pitch; mid = (o.centreY + (rows - 1) / 2 * pitch - o.midY) / pitch;
      const bg = palette[floods[0].theme][0]; for (let i = 0; i < count; i++) mesh.instanceColor.setXYZ(i, bg.r * .8, bg.g * .8, bg.b * .8);
    },
    update,
    show(type, now, dur) { show = { type, t0: now, dur }; },
    flood(theme, x, y, t) { floods.push({ theme, x, y, t }); },
    ripple(x, y, t, power = .8) { ripples.push({ x, y, t, power }); if (ripples.length > 7) ripples.shift(); },
    get mesh() { return mesh; },
  };
}
