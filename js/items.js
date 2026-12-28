// The groceries, modelled from primitives. Each stands on y = 0, roughly 2 units tall, facing +z.
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, TorusGeometry, SphereGeometry, ExtrudeGeometry, IcosahedronGeometry, ConeGeometry, PlaneGeometry,
  Shape, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, RoundedBoxGeometry, DoubleSide,
} from 'three';

const mat = (color, roughness = .5, metalness = 0, more) => new MeshStandardMaterial({ color, roughness, metalness, ...more });
function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function print(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const type = (g, px) => { g.font = `${px}px 'Bowlby One'`; };

function gpu() {
  const o = new Group(), body = new Group(); o.add(body); body.position.y = .95; body.rotation.set(-.06, -.32, .05);
  const dark = mat('#23262b', .38, .7), steel = mat('#b9bec4', .25, .95), green = mat('#8edb2f', .4, 0, { emissive: '#7ed321', emissiveIntensity: .9 });
  add(body, new RoundedBoxGeometry(3.3, 1.45, .55, 3, .09), dark);
  add(body, new BoxGeometry(3.34, .05, .57), green, 0, .5, 0);
  for (let i = 0; i < 26; i++) add(body, new BoxGeometry(.03, .12, .5), steel, -1.5 + i * .12, .74, 0);
  const fans = [-.78, .78].map(x => {
    add(body, new TorusGeometry(.6, .05, 10, 40), steel, x, -.06, .28);
    add(body, new CylinderGeometry(.58, .58, .04, 32), mat('#0d0f11', .9), x, -.06, .262, Math.PI / 2);
    const fan = new Group(); fan.position.set(x, -.06, .3); body.add(fan);
    for (let i = 0; i < 9; i++) { const b = add(fan, new BoxGeometry(.13, .42, .025), mat('#4a5058', .45, .4)); b.geometry.translate(0, .33, 0); b.rotation.set(0, .5, i * Math.PI * 2 / 9, 'ZYX'); }
    add(fan, new CylinderGeometry(.15, .17, .07, 24), steel, 0, 0, .03, Math.PI / 2); return fan;
  });
  add(body, new PlaneGeometry(.5, .16), new MeshStandardMaterial({ map: print(256, 82, (g, w, h) => { g.fillStyle = '#23262b'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; type(g, 74); g.textAlign = 'center'; g.fillText('5080', w / 2, 68); }), roughness: .5 }), 0, -.58, .281);
  add(body, new BoxGeometry(1.5, .16, .05), mat('#d8a935', .3, .9), -.2, -.8, -.1);
  add(body, new BoxGeometry(.06, 1.75, .6), steel, -1.68, -.06, 0);
  return { o, tick: (t, dt, on) => fans.forEach((f, i) => { f.rotation.z -= dt * (on ? 26 : 2.2) * (i ? 1 : -1); }) };
}

function taco() {
  const o = new Group(), body = new Group(); o.add(body); body.rotation.y = -.3; body.position.y = .16;
  const half = r => { const s = new Shape(); s.moveTo(-r, 0); for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; s.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.02); } s.lineTo(-r, 0); return s; };
  const shell = mat('#cf7d18', .7), bake = mat('#a9620f', .85);
  const side = new ExtrudeGeometry(half(1.35), { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 });
  add(body, side, shell, 0, 0, .28, .13); add(body, side, shell, 0, 0, -.42, -.13);
add(body, new CylinderGeometry(.33, .33, 2.3, 24), mat('#6b3418', .9), 0, .24, -.03, 0, 0, Math.PI / 2);
  let seed = 3; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const a = r() * 2.7 + .22, k = 1.22 + r() * .1; add(body, new IcosahedronGeometry(.13 + r() * .05, 0), mat('#6b3418', .9), Math.cos(a) * k * .92, Math.sin(a) * k * .92, (r() - .5) * .35, r() * 3, r() * 3); }
  const leaf = mat('#6fbf3a', .6, 0, { side: DoubleSide }), tomato = mat('#e03423', .3), cheese = mat('#ffd24a', .5), onion = mat('#d74c9a', .35);
  for (let i = 0; i < 17; i++) { const a = .2 + i * .168; add(body, new IcosahedronGeometry(.21, 1), leaf, Math.cos(a) * 1.4, Math.sin(a) * 1.4, i % 2 ? .13 : -.12, i, i * 2, a).scale.set(1, .55 + r() * .3, .4); }
  for (let i = 0; i < 8; i++) { const a = .4 + i * .34; add(body, new BoxGeometry(.19, .19, .19), tomato, Math.cos(a) * 1.5, Math.sin(a) * 1.5, (i % 3 - 1) * .1, i, i); }
  for (let i = 0; i < 12; i++) { const a = .3 + r() * 2.5; add(body, new BoxGeometry(.05, .34, .05), cheese, Math.cos(a) * 1.5, Math.sin(a) * 1.5, .2 - r() * .4, r() * 3, r() * 3, r() * 3); }
  for (let i = 0; i < 6; i++) { const a = .5 + i * .43; add(body, new TorusGeometry(.13, .025, 6, 16, 4), onion, Math.cos(a) * 1.55, Math.sin(a) * 1.55, .1, i, i); }
  for (let i = 0; i < 16; i++) { const a = r() * 2.8 + .17, k = r() * 1.05 + .15; add(body, new SphereGeometry(.05, 8, 6), bake, Math.cos(a) * k, Math.sin(a) * k + .02, .40 - Math.sin(a) * k * .13 + .02).scale.z = .3; }
  return { o, tick() {} };
}

function train() {
  const o = new Group(), body = new Group(); o.add(body); body.position.y = 1.0; body.rotation.set(-.1, .22, -.08);
  const w = 2.9, h = 1.65, n = .17, s = new Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(.55 - n, -h / 2); s.absarc(.55, -h / 2, n, Math.PI, 0, true); s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, h / 2); s.lineTo(.55 + n, h / 2); s.absarc(.55, h / 2, n, 0, Math.PI, true); s.lineTo(-w / 2, h / 2);
  const face = print(1024, 584, (g, W, H) => {
    g.fillStyle = '#fff4e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#23479f'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#fff4e2'; type(g, 62); g.fillText('BILLETT', 40, 82);
    g.fillStyle = '#1c2b52'; type(g, 92); ['OSLO', 'MOSS', 'ÅLESUND'].forEach((t, i) => { g.fillText(t, 108, 232 + i * 128); g.beginPath(); g.arc(62, 200 + i * 128, 18, 0, 7); g.fill(); });
    g.fillRect(57, 200, 10, 256);
    for (let i = 0, x = 750; x < 975; i++) { const b = [5, 10, 4, 14, 6, 8, 12][i % 7]; g.fillRect(x, 160, b, 340); x += b + [6, 9, 5, 12][i % 4]; }
  });
  face.repeat.set(1 / w, 1 / h); face.offset.set(.5, .5);
  add(body, new ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }), [new MeshStandardMaterial({ map: face, roughness: .6 }), mat('#e9dcc4', .7)]);
  return { o, tick() {} };
}

function ring() {
  const o = new Group(), body = new Group(); o.add(body); body.position.y = .98; body.rotation.set(.0, -.35, 0);
  const seg = 12, colours = [mat('#fff8ea', .18), mat('#ff5a3c', .18)];
  for (let i = 0; i < seg; i++) add(body, new TorusGeometry(.72, .3, 18, 8, Math.PI * 2 / seg + .002), colours[i % 2], 0, 0, 0, 0, 0, i * Math.PI * 2 / seg);
  const duck = new Group(); duck.position.set(.62, .80, .1); duck.rotation.y = .5; body.add(duck);
  const yellow = mat('#ffcb1f', .22);
  add(duck, new CylinderGeometry(.17, .24, .5, 20), yellow, 0, .02, 0); add(duck, new SphereGeometry(.31, 28, 20), yellow, 0, .36, .03);
  add(duck, new ConeGeometry(.13, .27, 20), mat('#ff7a1a', .3), 0, .33, .40, Math.PI / 2).scale.x = 1.4;
  for (const x of [-.14, .14]) { add(duck, new SphereGeometry(.055, 12, 10), mat('#17120f', .1), x, .45, .28); }
  return { o, tick: (t, dt, on) => { duck.rotation.z = Math.sin(t * (on ? 6.5 : 1.4)) * (on ? .16 : .05); } };
}

function vinyl() {
  const o = new Group(), body = new Group(); o.add(body); body.position.y = 1.08; body.rotation.set(-.1, .3, 0);
  const sleeve = print(512, 512, (g, W) => { g.fillStyle = '#ffe3b0'; g.fillRect(0, 0, W, W); g.fillStyle = '#d8371c'; g.beginPath(); g.arc(256, 268, 170, 0, 7); g.fill(); g.fillStyle = '#ffe3b0'; for (let i = 0; i < 7; i++) g.fillRect(0, 270 + i * 27, W, 5 + i * 3); });
  add(body, new BoxGeometry(2.05, 2.05, .09), [1, 2, 3, 4].map(() => mat('#ffe3b0')).concat([new MeshStandardMaterial({ map: sleeve, roughness: .55 }), mat('#ffe3b0')]), -.38, 0, -.05);
  const disc = new Group(); disc.position.set(.52, 0, .06); body.add(disc);
  add(disc, new CylinderGeometry(.98, .98, .035, 64), mat('#141215', .22, .3), 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 7; i++) add(disc, new TorusGeometry(.42 + i * .08, .006, 6, 64), mat('#3a363d', .2, .6), 0, 0, .019);
  add(disc, new CylinderGeometry(.33, .33, .04, 40), mat('#ffb02e', .6), 0, 0, .003, Math.PI / 2);
  add(disc, new BoxGeometry(.32, .06, .01), mat('#2a120c'), 0, .15, .026); add(disc, new CylinderGeometry(.035, .035, .05, 12), mat('#141215'), 0, 0, .005, Math.PI / 2);
  return { o, tick: (t, dt, on) => { disc.rotation.z -= dt * (on ? 3.5 : .25); } };
}

function box() {
  const o = new Group(), body = new Group(); o.add(body); body.position.y = .8; body.rotation.y = -.2;
  const chrome = mat('#c9cdd2', .2, .95), black = mat('#1b191d', .5), pink = mat('#ff4f8f', .4);
  add(body, new RoundedBoxGeometry(3.2, 1.55, .75, 3, .1), pink);
  add(body, new RoundedBoxGeometry(3.0, .30, .06, 2, .02), black, 0, .52, .375);
  for (let i = 0; i < 6; i++) add(body, new CylinderGeometry(.07, .07, .1, 16), chrome, .45 + i * .19, .52, .43, Math.PI / 2);
  add(body, new BoxGeometry(1.3, .13, .02), mat('#fff1c4', .5, 0, { emissive: '#ffdf90', emissiveIntensity: .6 }), -.65, .52, .41);
  add(body, new RoundedBoxGeometry(.72, .55, .06, 2, .03), black, 0, -.12, .375); for (const x of [-.16, .16]) add(body, new CylinderGeometry(.09, .09, .06, 6), chrome, x, -.12, .40, Math.PI / 2);
  const cones = [-1.0, 1.0].map(x => {
    add(body, new TorusGeometry(.5, .05, 10, 40), chrome, x, -.18, .39); add(body, new CylinderGeometry(.48, .48, .03, 36), black, x, -.18, .38, Math.PI / 2);
    const c = new Group(); c.position.set(x, -.18, .4); body.add(c);
    add(c, new TorusGeometry(.33, .07, 10, 36), mat('#39343c', .6)); add(c, new SphereGeometry(.19, 20, 14), chrome).scale.z = .5; return c;
  });
  add(body, new TorusGeometry(1.15, .06, 10, 40, Math.PI), chrome, 0, .72, 0).scale.y = .42;
  return { o, tick: (t, dt, on, beat) => cones.forEach(c => { c.position.z = .4 + (on ? beat * .13 : 0); c.scale.setScalar(1 + (on ? beat * .1 : 0)); }) };
}

export const ITEMS = [['gpu', gpu, 4], ['taco', taco, 0], ['train', train, 7], ['ring', ring, 12], ['vinyl', vinyl, 3], ['box', box, 9]];
