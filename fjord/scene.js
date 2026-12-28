// The fjord: one fragment shader, plus canvas textures for the name and the boat.
// World units: y runs 0..1 from the bottom of the screen (minus a lift on tall screens), x is centred and uses the same scale.

const HORIZON = 0.40;   // where the mountains meet the water
const SHORE = 0.355;    // where the letters stand
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uAlt, uNight, uWinter, uDrain, uLamp, uMoonPhase, uBoatS, uLift;
uniform vec2 uSun, uMoon, uBoat;
uniform vec3 uTop, uMid, uLow, uLight, uAmb;
uniform vec4 uName;            // x0, y0, w, h of the name texture
uniform vec3 uRings[4];
uniform sampler2D tName, tProps, tBoat;

const float H = ${HORIZON.toFixed(3)};
const float L = ${SHORE.toFixed(3)};

float hash(float n){ n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(hash(i), hash(i+1.), f); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash2(i), hash2(i+vec2(1,0)), f.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), f.x), f.y); }

// Cracked rock: a flat shade per cell.
float shards(vec2 p, out vec2 centre){
  vec2 i = floor(p), f = fract(p); float best = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y); float h = hash2(i + g);
    vec2 o = g + vec2(h, hash2(i + g + 31.)) - f; float d = dot(o, o);
    if (d < best) { best = d; id = h; centre = p + o; }
  }
  return id;
}
float shards(vec2 p){ vec2 c; return shards(p, c); }
float zig(float x){ float i = floor(x); return mix(hash(i), hash(i + 1.), fract(x)); }

// Pointy in the way Norwegian mountains are pointy.
float ridge(float x){
  float s = 0., a = .55;
  for (int i = 0; i < 4; i++) { s += a * (1. - abs(n1(x) * 2. - 1.)); x = x * 2.13 + 17.3; a *= .42; }
  return s;
}

vec3 sky(vec2 p){
  float h = clamp((p.y - H) / (1. - H), 0., 1.);
  vec3 c = mix(uLow, uMid, smoothstep(0., .38, h));
  c = mix(c, uTop, smoothstep(.25, 1., h));

  // stars
  vec2 g = p * 95.; vec2 id = floor(g); float r = hash2(id);
  vec2 o = vec2(hash2(id + 7.), hash2(id + 13.)) * .6 + .2;
  float star = step(.9, r) * smoothstep(.13 * (r - .82) * 7., 0., length(fract(g) - o));
  c += star * uNight * (.55 + .45 * sin(uTime * (1. + r * 2.) + r * 90.)) * smoothstep(.05, .4, h);

  // aurora: three hanging curtains
  if (uNight > .01) {
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float x = p.x + .10 * sin(p.x * 3.1 + uTime * .11 + k * 2.) + k * 3.7;
      float base = .66 + k * .085 + .07 * sin(x * 2.3 + uTime * .07) + .05 * (n1(x * 3. + uTime * .09) - .5);
      float up = p.y - base;
      float fold = n1(x * 7. + uTime * .16 + k * 9.);
      float rays = .45 + .55 * n1(x * 46. + sin(uTime * .2 + k) * 2.);
      float v = smoothstep(-.012, .02, up) * exp(-max(up, 0.) * (7. + 5. * fold)) * rays * (.25 + fold);
      vec3 col = mix(vec3(.16, .95, .55), vec3(.55, .25, .85), smoothstep(.02, .24, up));
      c += col * v * uNight * (.62 - k * .13);
    }
  }

  // thin poster-ish clouds
  float cl = n2(vec2(p.x * 2.2 + uTime * .006, p.y * 17.)) * .65 + n2(vec2(p.x * 6. - uTime * .004, p.y * 38.)) * .35;
  cl = smoothstep(.60, .68, cl) * smoothstep(.12, .3, h) * smoothstep(.95, .55, h);
  c = mix(c, mix(uLow, uLight, .45), cl * .5 * (1. - uNight * .85));

  // sun
  float d = length(p - uSun);
  c += uLight * (.32 * exp(-d * 5.) + .28 * exp(-d * 16.)) * (1. - uNight);
  c = mix(c, mix(vec3(1., .93, .70), vec3(1., .60, .32), smoothstep(5., -3., uAlt)), smoothstep(.052, .050, d));

  // moon, in its actual phase
  vec2 m = (p - uMoon) / .036; float md = length(m);
  if (md < 9.) {
    float lit = .5 - .5 * cos(uMoonPhase * 6.28318);
    float edge = cos(uMoonPhase * 6.28318) * sqrt(max(1. - m.y * m.y, 0.));
    float side = uMoonPhase < .5 ? m.x : -m.x;
    float face = smoothstep(1., .94, md) * smoothstep(edge - .05, edge + .05, side);
    float maria = .86 + .14 * smoothstep(.4, .6, n2(m * 2.2 + 5.));
    c += vec3(.55, .65, .95) * exp(-md * .75) * .35 * lit * uNight;
    c = mix(c, vec3(1., .97, .88) * maria, face * mix(.25, 1., uNight));
  }
  return c;
}

// Front to back, so nothing hidden gets computed. Returns colour and coverage.
vec4 mountains(vec2 p){
  vec3 c = vec3(0.); float a = 0.;
  float half_ = .5 * uRes.x / uRes.y, alt = p.y - H, px = 1. / uRes.y;
  float dir = clamp(((uNight > .5 ? uMoon.x : uSun.x) - p.x) * 5., -1., 1.);
  for (int i = 2; i >= 0; i--) {
    float k = float(i);
    float f = 2.1 + k * .7, s = 11.7 + k * 31.3;
    float open = smoothstep(.0, .35 + max(half_, .4), abs(p.x + .05 - .04 * k));
    float amp = mix(.30 - .09 * k, .44 - .07 * k, open), foot = .02 + k * .02;
    if (alt > amp * .95 - foot) continue;
    float below = amp * ridge(p.x * f + s) - foot - alt;
    float cover = smoothstep(-px, px, below) * (1. - a);
    if (cover <= 0.) continue;

    // Each rock face is flat and gets one shade, from how the ridge above it leans.
    vec2 q = vec2(p.x * 15. + alt * (k == 1. ? 7. : -7.), alt * 13.) + s, at;
    float id = shards(q, at);
    float x = p.x + (at.x - q.x) / 15.;
    float slope = (ridge((x + .03) * f + s) - ridge((x - .03) * f + s)) * 3.2;
    float lit = clamp(.5 - slope * dir + (id - .5) * .55 + .12 * (1. - abs(dir)), 0., 1.);
    lit = smoothstep(.22, .78, lit);

    vec3 rock = mix(vec3(.17, .21, .33), vec3(.42, .36, .40), lit);
    vec3 forest = mix(vec3(.07, .15, .17), vec3(.16, .27, .20), lit * .6 + .2 * n1(p.x * 70.));
    float line = mix(.25, .055, uWinter) + (zig(p.x * 55. + k * 9.) - .5) * .035 + (id - .5) * .05;
    float trees = .030 + .022 * n1(p.x * 9. + s) + .012 * abs(fract(p.x * 85. + k * .4) * 2. - 1.) * (.4 + hash(floor(p.x * 85. + k * .4)));
    vec3 m = mix(rock, mix(vec3(.50, .60, .84), vec3(1.0, .97, .95), lit), smoothstep(line - px, line + px, alt));
    m = mix(forest, m, smoothstep(trees - px, trees + px, alt));
    m *= uAmb + uLight * lit * .55 * (1. - uNight * .7);
    float haze = (.62 - k * .22) * mix(1., .6, smoothstep(0., .3, alt));
    m = mix(m, mix(uLow, uMid, .35), haze);
    c += m * cover; a += cover;
    if (a > .995) break;
  }
  // a few lit windows along the shore
  vec2 g = vec2(p.x * 26., (p.y - H) * 60.); float id = floor(g.x);
  float on = step(.72, hash(id + 40.)) * step(.02, p.y - H + .02);
  vec2 q = vec2(fract(g.x) - .5, g.y - .5 - hash(id + 3.) * 1.4);
  c += vec3(1., .68, .28) * on * uNight * (smoothstep(.12, .05, length(q)) * 1.2 + .22 * exp(-length(q) * 5.)) * a;
  return vec4(c, a);
}

vec4 nameTex(vec2 p){
  vec2 uv = (p - uName.xy) / uName.zw;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec4(0);
  vec4 t = texture2D(tName, uv);
  float soft = clamp(1024. / (uName.z * uRes.y), .06, .5);   // the texture is 2048 wide: sharpen it when stretched
  t.rb = smoothstep(.5 - soft, .5 + soft, t.rb);
  return t;
}

void letters(vec2 p, inout vec3 c){
  if (p.y < L || p.y > uName.y + uName.w + .01 || abs(p.x) > uName.z * .5 + .01) return;
  vec2 light = uNight > .5 ? uMoon : uSun;
  float dir = clamp((light.x - p.x) * 3., -1., 1.);
  float unit = uName.z * .0034;
  vec4 cut = nameTex(p);         // face, soft copy, receding sides
  float m = cut.r, side = cut.b;
  vec3 lit = uAmb + uLight * .5 * (1. - uNight * .7);

  float crack = shards(vec2(p.x * 34. + p.y * 12., p.y * 19.));
  float grit = shards(vec2(p.x * 90. - p.y * 20., p.y * 60.));
  vec3 dark = vec3(.15, .16, .29) * (.8 + .35 * crack) * uAmb;
  c = mix(c, mix(dark, uLow, .08), side);

  float rim = cut.g - nameTex(p + vec2(dir * 4., 3.) * unit).g;
  vec3 rock = mix(vec3(.40, .38, .50), vec3(.70, .64, .68), crack * .75 + grit * .25);
  rock *= lit * (.66 + .34 * smoothstep(L, L + .09, p.y));
  rock += uLight * clamp(rim, 0., 1.) * .5 * (1. - uNight * .6);
  float cap = unit * (2.6 + 2.6 * n1(p.x * 60.) + 1.5 * n1(p.x * 190.));
  float roof = 1. - nameTex(p + vec2(0., cap)).r;
  vec3 snow = vec3(1., .98, .97), turf = mix(vec3(.30, .50, .18), vec3(.52, .66, .24), n1(p.x * 260.));
  rock = mix(rock, mix(turf, snow, uWinter) * (lit * .88 + .08), smoothstep(.4, .6, roof));
  c = mix(c, rock, m);

  vec2 uv = (p - uName.xy) / uName.zw;
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    vec4 t = texture2D(tProps, uv);
    vec3 pc = t.rgb / max(t.a, .001);
    float window = step(.9, pc.r) * step(pc.b, .5);
    c = mix(c, mix(pc * lit, pc * 1.25, window * max(uNight, .35)), t.a);
  }
}

vec4 boatTex(vec2 p){
  vec2 uv = vec2(.5, .3) + (p - uBoat) / uBoatS;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec4(0);
  return texture2D(tBoat, uv);
}
vec3 lamp(vec2 p){
  float d = length(p - uBoat - vec2(-.245, .135) * uBoatS);
  return vec3(1., .62, .25) * (exp(-d * 26.) * .8 + exp(-d * 9.) * .22) * uLamp;
}

vec3 world(vec2 p){
  vec4 m = p.y < H + .45 ? mountains(p) : vec4(0.);
  return m.a > .995 ? m.rgb : m.rgb + sky(p) * (1. - m.a);
}

void main(){
  vec2 p = vec2((gl_FragCoord.x - .5 * uRes.x) / uRes.y, gl_FragCoord.y / uRes.y - uLift);
  vec3 c;
  if (p.y >= H) {
    c = world(p);
    letters(p, c);
  } else {
    float d = H - p.y;
    float z = 1. / (d + .035);
    // ripples, squeezed by perspective
    float a = n2(vec2(p.x * z * 1.6, z * 7. + uTime * .55));
    float b = n2(vec2(p.x * z * 3.4 + 9., z * 15. - uTime * .8));
    vec2 w = vec2((a - .5) * .10 + (b - .5) * .06, (a - .5) * .30 + (b - .5) * .26) * d;
    float ring = 0.;
    for (int i = 0; i < 4; i++) {
      float age = uTime - uRings[i].z;
      vec2 q = (p - uRings[i].xy) * vec2(1., 2.6);
      float e = length(q) - age * .13;
      if (age > 0. && age < 5.) ring += sin(e * 170.) * exp(-abs(e) * 34.) * exp(-age * 1.1);
    }
    w.y += ring * .02;
    vec2 r = vec2(p.x, 2. * H - p.y) + w;
    r.y = max(r.y, H + .001);
    c = world(r);
    vec2 rl = vec2(p.x, 2. * L - p.y) + w * .8;
    if (p.y < L) letters(rl, c);
    vec3 deep = mix(uTop * .45, vec3(.03, .20, .27), .35 * (1. - uNight));
    c = mix(c * .86, deep, smoothstep(.02, .42, d) * .72);
    // light scattered towards us
    vec2 sm = uNight > .5 ? uMoon : uSun;
    float col = exp(-abs(p.x - sm.x + w.x * 2.) * (16. - d * 18.));
    c += uLight * col * smoothstep(.55, .80, b * .55 + a * .45) * .75 * mix(1., .35, uNight);
    c += (uLow * .35 + .05) * ring * .5;

    // someone pulled the plug
    if (uDrain > .001) {
      vec2 g = vec2(p.x * z * 1.3, z * 2.2);
      float pool = n2(g) * .6 + n2(g * 2.7) * .3 + n2(g * 7.) * .1;
      float level = mix(-.05, .66, uDrain);
      float wet = smoothstep(level, level + .02, pool);
      float bump = n2(vec2(p.x * z * 9., z * 34. + pool * 14.));
      vec3 mud = mix(vec3(.25, .21, .23), vec3(.50, .41, .35), bump * .7 + (pool - .3) * .5);
      mud *= uAmb * .95 + uLight * .28;
      mud = mix(mud, uLow, .22 * smoothstep(.2, 0., d));
      mud *= .72 + .28 * smoothstep(level, level - .10, pool);
      c = mix(mud, c, wet);
      if (p.y < L) c *= mix(1., .55 + .45 * smoothstep(0., .02, L - p.y), uDrain);
    }
    if (p.y >= L) letters(p, c);

    // the boat's reflection (or shadow, when there is no water left)
    if (p.y < uBoat.y) {
      vec4 t = boatTex(vec2(p.x, 2. * uBoat.y - p.y) + w * vec2(.9, .6));
      vec3 tc = t.rgb / max(t.a, .001) * (uAmb + uLight * .2) * .62;
      c = mix(c, tc, t.a * .8 * (1. - uDrain));
      c += lamp(vec2(p.x, 2. * uBoat.y - p.y) + w * 1.4) * .7;
    }
  }
  vec4 t = boatTex(p);
  if (p.y >= uBoat.y - .004) {
    vec3 tc = t.rgb / max(t.a, .001);
    float glow = step(.97, tc.r) * step(tc.b, .62) * step(.8, tc.g);
    c = mix(c, tc * mix(uAmb * (1.05 + .5 * uNight) + uLight * .5 * (1. - uNight * .7) + lamp(p) * 1.6, vec3(1.15), glow), t.a);
    c += lamp(p);
  }
  // settle the foreground so the text stays readable, then printed-paper grain
  c *= 1. - .30 * smoothstep(.20, .0, p.y + uLift);
  c += (hash2(gl_FragCoord.xy) - .5) * .045;
  gl_FragColor = vec4(c, 1.);
}`;

// ---- daylight ------------------------------------------------------------

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// sun altitude, sky top / middle / horizon, direct light, ambient light
const LIGHT = [
  [-16, '#050a20', '#0c1a42', '#1d3a63', '#8fa8e8', '#55639c'],
  [-9,  '#0a1236', '#1d2c6b', '#58528f', '#8f8fd0', '#5f68a4'],
  [-4,  '#17276a', '#6a559c', '#f0907a', '#e08a90', '#837aae'],
  [1,   '#2c4a94', '#c9819a', '#ffb468', '#ffb074', '#a596ae'],
  [7,   '#3d74b0', '#e9b99a', '#ffd694', '#ffcf94', '#bcb0bb'],
  [20,  '#2a7ab8', '#7fbcd2', '#f3e6c4', '#fff0cc', '#c4cbd6'],
  [60,  '#1c6cb0', '#69b4d6', '#dcefe4', '#fff6dd', '#ced7e0'],
].map(([a, ...c]) => [a, c.map(rgb)]);

function palette(alt) {
  let i = 0;
  while (i < LIGHT.length - 2 && alt > LIGHT[i + 1][0]) i++;
  const [a0, c0] = LIGHT[i], [a1, c1] = LIGHT[i + 1];
  const t = Math.min(1, Math.max(0, (alt - a0) / (a1 - a0)));
  return c0.map((c, j) => c.map((v, k) => v + (c1[j][k] - v) * t));
}

// Sun and moon as seen from Oslo. Good to a degree or so, which is plenty for a joke.
function heavens(date) {
  const rad = Math.PI / 180, lat = 59.91 * rad;
  const days = date / 864e5 - 10957.5;               // since J2000
  const g = (357.528 + 0.9856003 * days) * rad;
  const lon = (280.46 + 0.9856474 * days + 1.915 * Math.sin(g)) * rad;
  const phase = (((days - 5.26) / 29.530588) % 1 + 1) % 1;
  const utc = (date / 36e5) % 24;
  const hour = ((utc + 10.75 / 15 + 12) % 24 - 12 + 24) % 24 - 12;   // hours from solar noon
  const body = (l, h) => {
    const dec = Math.asin(Math.sin(23.44 * rad) * Math.sin(l));
    return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h * 15 * rad)) / rad;
  };
  const wrap = h => ((h + 12) % 24 + 24) % 24 - 12;
  const sunH = wrap(hour), moonH = wrap(hour - phase * 24);
  return { phase, sunH, moonH, sun: body(lon, sunH), moon: body(lon + phase * 2 * Math.PI, moonH), lon };
}

// ---- the name, as a cliff ------------------------------------------------

function drawName(stacked) {
  const lines = stacked ? ['OSVOLD', '.XYZ'] : ['OSVOLD.XYZ'];
  const W = 2048, pad = 40, inner = W - pad * 2;
  const probe = document.createElement('canvas').getContext('2d');
  const rows = lines.map(text => {
    probe.font = "100px 'Bowlby One'";
    const m = probe.measureText(text);
    const size = 100 * inner / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    probe.font = `${size}px 'Bowlby One'`;
    const flat = probe.measureText('X').actualBoundingBoxAscent;
    return { text, size, flat, left: probe.measureText(text).actualBoundingBoxLeft };
  });
  const unit = rows[0].flat, headroom = unit * (stacked ? .5 : .62);
  const HH = Math.ceil(headroom + rows.reduce((s, r) => s + r.flat * .985, 0) + (rows.length - 1) * unit * .1);
  const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = HH; return c; };
  const sharp = make(), props = make(), out = make();
  const s = sharp.getContext('2d');
  s.fillStyle = '#fff';
  let y = headroom;
  rows.forEach((r, i) => {
    y += r.flat + (i ? unit * .1 : 0);
    r.base = y;
    s.font = `${r.size}px 'Bowlby One'`;
    s.fillText(r.text, pad + r.left, y);
    y -= r.flat * .015;
  });
  // red = the letter, green = a soft copy used for edge light
  const o = out.getContext('2d');
  const tint = (src, colour) => {
    const c = make(), x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, W, HH);
    return c;
  };
  const small = document.createElement('canvas');
  small.width = W / 16; small.height = Math.ceil(HH / 16);
  small.getContext('2d').drawImage(sharp, 0, 0, small.width, small.height);
  o.fillStyle = '#000'; o.fillRect(0, 0, W, HH);
  o.globalCompositeOperation = 'lighter';
  o.imageSmoothingQuality = 'high';
  o.drawImage(tint(sharp, '#f00'), 0, 0);
  const soft = make(), sc = soft.getContext('2d');
  for (let i = 0; i < 25; i++) {          // a cheap blur that works in every browser
    sc.globalAlpha = 1 / (i + 1);
    sc.drawImage(small, (i % 5 - 2) * 9, ((i / 5 | 0) - 2) * 9, W, HH);
  }
  o.drawImage(tint(soft, '#0f0'), 0, 0);

  // Trees and a cabin on whatever is flat enough to build on.
  const px = s.getImageData(0, 0, W, Math.ceil(headroom + unit * .4)).data;
  const roofAt = x => { for (let i = 0; i < headroom + unit * .4; i++) if (px[(i * W + (x | 0)) * 4 + 3] > 128) return i; return null; };
  const p = props.getContext('2d');
  const k = unit / 300;
  const tree = (x, h) => {
    const yy = roofAt(x); if (yy === null) return;
    const base = yy + 8 * k;
    p.fillStyle = '#3a2a2c'; p.fillRect(x - 2.5 * k, base - 12 * k, 5 * k, 12 * k);
    for (let i = 0; i < 4; i++) {
      const w = h * (.27 - i * .052), t = base - 9 * k - h * .21 * i;
      p.fillStyle = i % 2 ? '#25503f' : '#1d4236';
      p.beginPath(); p.moveTo(x - w, t); p.lineTo(x, t - h * .4); p.lineTo(x + w, t); p.fill();
    }
  };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const widthOf = t => { s.font = `${rows[0].size}px 'Bowlby One'`; return s.measureText(t).width; };
  const cabinX = pad + rows[0].left + widthOf('OSVOL') + widthOf('D') * .42;
  for (let x = pad + 20; x < W - pad; x += (stacked ? 26 : 17) + rnd() * 74 * k) {
    if (Math.abs(x - cabinX) < 74 * k) continue;
    const l = roofAt(x - 10), r = roofAt(x + 10);
    if (l === null || r === null || Math.abs(l - r) > 14 || l > headroom + unit * .1) continue;
    if (rnd() < .62) tree(x, (38 + rnd() * 50) * k);
  }
  const cy = roofAt(cabinX) + 8 * k, b = (x, yy, w, h, c) => { p.fillStyle = c; p.fillRect(cabinX + x * k, cy + yy * k, w * k, h * k); };
  b(-42, -44, 84, 44, '#a8322d'); b(-42, -44, 5, 44, '#f3e9dc'); b(37, -44, 5, 44, '#f3e9dc');
  b(-26, -34, 22, 20, '#ffd34d'); b(-16, -34, 2, 20, '#5e1c1c'); b(10, -32, 17, 32, '#e9ddcf');
  b(18, -92, 11, 30, '#55505c');
  p.fillStyle = '#34303e'; p.beginPath();
  p.moveTo(cabinX - 54 * k, cy - 42 * k); p.lineTo(cabinX, cy - 80 * k); p.lineTo(cabinX + 54 * k, cy - 42 * k); p.fill();
  p.strokeStyle = '#f7f4f2'; p.lineWidth = 8 * k; p.beginPath();
  p.moveTo(cabinX - 55 * k, cy - 43 * k); p.lineTo(cabinX, cy - 82 * k); p.lineTo(cabinX + 55 * k, cy - 43 * k); p.stroke();

  // The sides recede towards a vanishing point on the horizon. They only depend on the layout,
  // so they are drawn once here (blue) instead of in every frame.
  const solid = tint(sharp, '#00f'), full = make();
  const carve = width => {
    const f = full.getContext('2d'), vx = W / 2, vy = HH - (HORIZON - SHORE) / width * W;
    const sides = make(), d = sides.getContext('2d');
    for (let i = 0; i <= 60; i++) {
      const k = 1 / (1 + i * .0026);
      d.setTransform(k, 0, 0, k, vx * (1 - k), vy * (1 - k));
      d.drawImage(solid, 0, 0);
    }
    f.globalCompositeOperation = 'copy'; f.drawImage(out, 0, 0);
    f.globalCompositeOperation = 'lighter'; f.drawImage(sides, 0, 0);
    return full;
  };
  return { carve, props, ratio: HH / W };
}

// ---- WebGL plumbing ------------------------------------------------------

function createScene(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  const cache = {}, loc = n => cache[n] ??= gl.getUniformLocation(prog, n);
  const texture = (unit, name) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']])
      gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
    gl.uniform1i(loc(name), unit);
    return source => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    };
  };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const setName = texture(0, 'tName'), setProps = texture(1, 'tProps'), setBoat = texture(2, 'tBoat');

  let effort = 1, stacked = null, art, carved;
  const layout = {};

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // Sharp where it matters, within what an ordinary graphics card can fill.
    const pixels = Math.max(4.2e6 * effort, 1.6e6);
    const quality = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(pixels / (w * h)));
    canvas.width = Math.round(w * quality); canvas.height = Math.round(h * quality);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const aspect = w / h, tall = aspect < .95;
    if (tall !== stacked) {
      stacked = tall; art = drawName(tall);
      setProps(art.props); carved = 0;
    }
    const width = Math.min(aspect * .9, tall ? .62 : 1.7);
    if (width !== carved) { carved = width; setName(art.carve(width)); }
    Object.assign(layout, {
      w, h, aspect,
      name: [-width / 2, SHORE, width, width * art.ratio],
      boat: tall ? [-.035, .15] : [Math.min(aspect * .2, .34), .17],
      lift: tall ? .10 : 0,
      boatS: tall ? Math.min(.56, aspect * 1.22) : .6,
    });
  }

  function draw(s) {
    const p = palette(s.sky.sun), half = layout.aspect / 2;
    const place = (h, alt) => [h / 8 * half, HORIZON + Math.sign(alt) * .55 * Math.sqrt(Math.abs(alt) / 54)];
    const night = Math.min(1, Math.max(0, (-s.sky.sun - 5) / 7));
    const f = (n, v) => gl.uniform1f(loc(n), v), v2 = (n, v) => gl.uniform2fv(loc(n), v), v3 = (n, v) => gl.uniform3fv(loc(n), v);
    v2('uRes', [canvas.width, canvas.height]);
    f('uTime', s.time); f('uAlt', s.sky.sun); f('uNight', night * night * (3 - 2 * night));
    f('uWinter', s.winter); f('uDrain', s.drain); f('uLamp', Math.min(1, Math.max(0, (2 - s.sky.sun) / 7)));
    f('uMoonPhase', s.sky.phase); f('uBoatS', layout.boatS); f('uLift', layout.lift);
    v2('uSun', place(s.sky.sunH, s.sky.sun)); v2('uMoon', place(s.sky.moonH, s.sky.moon)); v2('uBoat', layout.boat);
    ['uTop', 'uMid', 'uLow', 'uLight', 'uAmb'].forEach((n, i) => v3(n, p[i]));
    gl.uniform4fv(loc('uName'), layout.name);
    gl.uniform3fv(loc('uRings'), s.rings.flat());
    setBoat(s.boat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    layout, resize, draw,
    // Slower machines get fewer pixels instead of fewer frames.
lowerQuality() { if (effort > .5) { effort = Math.max(.5, effort * .8); resize(); } },
  };
}
