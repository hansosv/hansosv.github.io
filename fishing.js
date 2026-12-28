// The boat, the person in it, and everything that should not be in a fjord.
// Drawn on an 800 x 800 canvas with the waterline at y = 560.

const WATER = 560, TIP = { x: 632, y: 318 };

const P = (c, fill, path) => { c.fillStyle = fill; c.fill(new Path2D(path)); };
const S = (c, stroke, w, path) => { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(path)); };

// Each one hangs from (0, 0) and is roughly 100 units tall.
const CATCHES = [
  { id: 'cod', no: 'En torsk. Den virker skuffet over deg.', en: 'A cod. It seems disappointed in you.',
    draw(c) {
      P(c, '#8f9a7c', 'M0 2C26 18 30 58 12 92L26 116L0 108L-26 116L-12 92C-30 58-26 18 0 2Z');
      P(c, '#dfe0c8', 'M-4 14C-22 30-22 62-9 90C-4 70-2 40-4 14Z');
      P(c, '#6c7860', 'M20 44L42 58L19 72Z'); P(c, '#fff', 'M4 24a7 7 0 1 0 14 0a7 7 0 1 0-14 0');
      P(c, '#1c1c28', 'M8 26a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0'); S(c, '#4c553f', 3, 'M3 17L18 14');
    } },
  { id: 'cheese', no: 'Brunost. Fortsatt god.', en: 'Brown cheese. Still good.',
    draw(c) {
      P(c, '#b26a35', 'M-42 22L30 10L46 26L46 78L-28 92L-42 76Z'); P(c, '#cf8a4c', 'M-42 22L30 10L46 26L-28 38Z');
      P(c, '#8e4f26', 'M-42 22L-28 38L-28 92L-42 76Z'); P(c, '#c0392f', 'M-28 56L46 43L46 78L-28 92Z');
      S(c, '#f5e8d2', 4, 'M-16 76L34 67');
    } },
  { id: 'boot', no: 'Venstre støvel. Den høyre ligger på hytta.', en: 'A left boot. The right one is at the cabin.',
    draw(c) {
      P(c, '#2f6b4f', 'M-22 6L18 2L20 62C40 66 54 74 54 92L-22 96Z'); P(c, '#e5b84b', 'M-24 90L56 86L56 98L-24 104Z');
      P(c, '#23523c', 'M-23 6L18 2L18 14L-23 18Z'); P(c, '#5fb7d6', 'M-30 34q8 14 0 18q-8-4 0-18');
    } },
  { id: 'phone', no: 'Telefon fra 2003. 84 % batteri.', en: 'A phone from 2003. 84% battery.',
    draw(c) {
      P(c, '#33466e', 'M-26 14Q0 0 26 14L23 100Q0 112-23 100Z'); P(c, '#a9c77a', 'M-17 24H17V52H-17Z');
      P(c, '#2c3b1e', 'M-11 30H7V34H-11ZM-11 38H2V42H-11Z');
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) P(c, '#dfe6f2', `M${-17 + x * 13} ${62 + y * 13}h8v7h-8Z`);
    } },
  { id: 'duck', no: 'En badeand. Den mener dette er badekaret dens.', en: 'A rubber duck. It considers this its bath.',
    draw(c) {
      P(c, '#f5b921', 'M-46 58C-40 44-24 56-8 52C-22 34-12 6 12 8C36 10 38 38 24 50C46 62 40 100 0 100C-36 100-50 82-46 58Z');
      P(c, '#dd9512', 'M-26 68C-10 60 10 66 12 78C-2 90-24 86-26 68Z'); P(c, '#ea6a2c', 'M30 26L54 32L31 42Z');
      P(c, '#20202c', 'M14 26a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0');
    } },
  { id: 'plug', no: 'Bunnproppen. Oi.', en: 'The plug. Oops.',
    draw(c) {
      for (let i = 0; i < 4; i++) S(c, '#aeb6c6', 4, `M0 ${4 + i * 13}a4 6 0 1 0 .1 0`);
      P(c, '#24242f', 'M-40 66Q0 52 40 66L30 98Q0 108-30 98Z'); P(c, '#44445a', 'M-40 66Q0 54 40 66Q0 78-40 66Z');
    } },
  { id: 'cone', no: 'En trafikkjegle. Fjorden er stengt for veiarbeid.', en: 'A traffic cone. The fjord is closed for roadworks.',
    draw(c) {
      P(c, '#e8602c', 'M-8 4H8L32 92H-32Z'); P(c, '#fbf3e6', 'M-14 28H14L20 48H-20ZM-25 66H25L29 80H-29Z');
      P(c, '#b8431a', 'M-46 92H46V104H-46Z');
    } },
  { id: 'sock', no: 'Den andre sokken. DEN sokken.', en: 'The other sock. THAT sock.',
    draw(c) {
      P(c, '#e9e2d4', 'M-20 4H18V58C40 62 50 74 46 92C40 104 8 100-10 92C-22 84-20 70-20 58Z');
      P(c, '#bf3a3a', 'M-20 4H18V16H-20ZM-20 26H18V34H-20ZM46 92C40 104 28 101 22 99Q28 78 42 74Q48 82 46 92Z');
    } },
  { id: 'router', no: 'En ruter. Bedre dekning her nede enn på hytta.', en: 'A router. Better signal down there than at the cabin.',
    draw(c) {
      S(c, '#3b3d4c', 7, 'M-34 62L-42 16M34 62L42 16M0 62V6'); P(c, '#4a4d60', 'M-52 58H52L46 92H-46Z');
      P(c, '#7bea9a', 'M-34 72h9v7h-9ZM-16 72h9v7h-9ZM2 72h9v7h-9Z'); P(c, '#f0604a', 'M22 72h9v7h-9Z');
    } },
  { id: 'bottle', no: 'Flaskepost: «Vi har prøvd å nå deg angående bilgarantien din.»', en: 'Message in a bottle: “We’ve been trying to reach you about your car’s extended warranty.”',
    draw(c) {
      P(c, '#9a6b42', 'M-7 0H7V14H-7Z'); P(c, '#5fa68a', 'M-9 12H9V34C26 42 26 50 26 58V104H-26V58C-26 50-26 42-9 34Z');
      P(c, '#f6ecd6', 'M-14 54H13V94H-14Z'); S(c, '#7d7364', 3, 'M-8 64H7M-8 73H7M-8 82H2');
    } },
  { id: 'stool', no: 'En flatpakket krakk. Én skrue mangler.', en: 'A flat-pack stool. One screw missing.',
    draw(c) {
      S(c, '#c79a62', 9, 'M-26 26L-36 100M26 26L20 66M0 28V96'); S(c, '#a87c48', 7, 'M-31 66H22');
      P(c, '#e2b981', 'M-44 12Q0 2 44 12V26Q0 34-44 26Z'); S(c, '#c79a62', 9, 'M34 82L44 104');
    } },
  { id: 'gps', no: 'En GPS. «Snu når det er mulig.»', en: 'A sat nav. “Make a U-turn when possible.”',
    draw(c) {
      P(c, '#2b2d3a', 'M-50 14H50V88H-50Z'); P(c, '#8fcbe0', 'M-42 22H42V80H-42Z');
      S(c, '#fff', 9, 'M-14 80V52Q-14 36 2 36Q18 36 18 52V62'); P(c, '#fff', 'M4 58H32L18 76Z');
    } },
];

function drawSerpent(c, t, show, blink) {
  if (show <= 0) return;
  c.save();
  c.globalAlpha = Math.min(1, show * 1.6);
  c.translate(-52, (1 - show) * 60);
  const g = '#4d8a72', d = '#366a5a';
  S(c, g, 44, 'M60 590C70 440 150 440 160 590'); S(c, d, 8, 'M68 520C82 452 138 452 152 520');
  S(c, g, 40, 'M196 590V470C196 420 210 400 236 398');
  P(c, g, 'M206 372H262Q292 376 292 398Q290 418 262 418H214Z');
  P(c, '#d8745c', 'M196 420L176 408L194 398L180 382L204 378Z');
  if (blink) S(c, '#1d2b2b', 4, 'M240 386H254');
  else { P(c, '#fff', 'M236 386a10 10 0 1 0 20 0a10 10 0 1 0-20 0'); P(c, '#1d2b2b', 'M246 388a5 5 0 1 0 10 0a5 5 0 1 0-10 0'); }
  P(c, '#ef9d8c', 'M222 400a7 5 0 1 0 14 0a7 5 0 1 0-14 0');
  S(c, '#1d2b2b', 3, 'M264 406Q274 400 282 406');
  c.restore();
}

// The skipper: wavy hair, a beard going grey, round clear glasses.
function drawHead(c, surprised) {
  const skin = '#efbd9f', hair = '#5a4032', beard = '#75503c', grey = '#a8978a';
  c.save();
  c.translate(384, 341); c.scale(.53, .53);
  P(c, '#d9a184', 'M-42 50L-46 128Q0 150 40 124L36 60Z');
  P(c, skin, 'M-52 -40C-50 -96 62 -98 74 -48L76 -20L98 14Q100 27 80 27L80 70C50 104 -40 98 -54 40Z');
  P(c, '#e59a86', 'M34 28a15 10 0 1 0 30 0a15 10 0 1 0-30 0');
  // beard
  P(c, beard, 'M-36 -14C-34 24 -46 62 -30 90C-8 122 58 126 82 100C94 86 92 66 88 54L86 36C70 26 50 34 38 50C16 52 -4 34 -10 -12Z');
  S(c, grey, 5, 'M34 104Q50 112 66 102M46 92Q58 98 72 90M-18 62Q-14 80 -2 92M-20 34Q-18 46 -13 56M10 82Q16 94 26 100');
  P(c, surprised ? '#6b2a2a' : '#c9776a', surprised ? 'M62 64a10 11 0 1 0 20 0a10 11 0 1 0-20 0' : 'M56 62Q72 54 88 60Q74 70 56 62Z');
  // hair: short at the side, tousled on top
  P(c, hair, 'M-30 -4C-34 16 -48 40 -62 34C-84 20 -92 -10 -88 -34C-102 -52 -90 -78 -74 -82C-72 -106 -46 -116 -30 -108C-16 -126 12 -124 22 -112C40 -124 64 -116 68 -102C88 -102 96 -82 86 -70C88 -58 80 -50 70 -54C62 -68 46 -64 36 -72C22 -60 6 -66 -4 -58C-14 -48 -8 -26 -12 -8Z');
  S(c, '#7d5b46', 5, 'M-70 -56Q-60 -84 -36 -84M-28 -76Q-14 -100 12 -92M20 -84Q38 -100 62 -86M-74 -20Q-70 -38 -56 -46');
  // ear
  P(c, skin, 'M-52 4C-56 -18 -26 -22 -24 0C-24 20 -34 32 -42 28C-48 24 -50 14 -52 4Z');
  S(c, '#c98d74', 4, 'M-42 2Q-36 -8 -32 2Q-32 12 -38 16');
  // eye, brow, glasses
  const r = surprised ? 9 : 6;
  if (surprised) P(c, '#fff', 'M48 -8a13 13 0 1 0 26 0a13 13 0 1 0-26 0');
  P(c, '#22222e', `M${63 - r} -7a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`);
  S(c, hair, 8, surprised ? 'M40 -46Q54 -56 72 -46' : 'M40 -38Q56 -46 74 -37');
  S(c, '#4c3d38', 5, 'M32 -10L-34 -6');
  P(c, 'rgba(235,245,250,.28)', 'M32 -7a24 24 0 1 0 48 0a24 24 0 1 0-48 0');
  S(c, '#eef3f2', 5.5, 'M32 -7a24 24 0 1 0 48 0a24 24 0 1 0-48 0M80 -10Q86 -16 90 -12M90 -27Q104 -8 93 10');
  c.restore();
}

function drawBoat(c, s) {
  c.clearRect(0, 0, 800, 800);
  drawSerpent(c, s.time, s.drain, Math.sin(s.time * 1.7) > .93);
  c.save();
  c.translate(400, WATER);
  c.rotate(Math.sin(s.time * .9) * .014 * (1 - s.drain) + .05 * s.drain + s.pull * .03);
  c.translate(-400, -WATER + Math.sin(s.time * 1.3) * 4 * (1 - s.drain) + s.pull * 5);

  // lantern on its pole
  S(c, '#4b342e', 6, 'M204 520V426H222');
  P(c, '#35303c', 'M194 428H214V436H194ZM196 462H212V468H196Z'); P(c, '#ffd98a', 'M197 436H211V462H197Z');

  // far side, then the person, then the near side
  P(c, '#5a3027', 'M196 494Q400 536 606 482L596 512Q400 546 208 514Z');
  P(c, '#46689a', 'M340 520Q340 470 396 474L458 484Q478 490 476 528H340Z');
  P(c, '#30323f', 'M332 514C318 446 326 398 372 390C420 388 450 440 446 512Z');
  P(c, '#3d404f', 'M412 402C438 426 450 470 446 512L434 512C438 470 430 430 412 402Z');
  drawHead(c, s.surprised);

  // rod: the tip dips when something bites
  const dip = s.bend * 34, tip = { x: TIP.x - dip * .5, y: TIP.y + dip };
  S(c, '#3a2a26', 5, `M436 468Q540 ${388 - dip * .2} ${tip.x} ${tip.y}`);
  S(c, '#efbd9f', 18, 'M388 444Q404 468 436 466'); P(c, '#efbd9f', 'M426 465a12 12 0 1 0 24 0a12 12 0 1 0-24 0');
  S(c, '#1c1d26', 8, 'M417 456L413 474');                       // watch
  S(c, '#262833', 32, 'M374 418L386 440'); S(c, '#454858', 3, 'M371 454L402 440');

  P(c, '#9c4a32', 'M184 484Q400 548 622 470Q604 560 556 592H262Q208 566 184 484Z');
  P(c, '#7f3827', 'M204 528Q400 578 602 520Q584 566 556 592H262Q220 574 204 528Z');
  S(c, '#f1dfc3', 7, 'M184 486Q400 550 622 472');
  c.restore();

  // line, float and catch
  const lineEnd = tip.y + s.line;
  S(c, 'rgba(245,240,230,.85)', 2, `M${tip.x} ${tip.y}L${tip.x + s.swing * 60} ${lineEnd}`);
  if (s.item) {
    c.save(); c.translate(tip.x + s.swing * 60, lineEnd); c.rotate(-s.swing * .6);
    c.scale(1.08, 1.08); s.item.draw(c); c.restore();
  } else if (s.line > 190) {
    P(c, '#e2483d', `M${tip.x - 8} ${lineEnd - 10}a8 9 0 1 0 16 0Z`); P(c, '#fff', `M${tip.x - 8} ${lineEnd - 10}a8 9 0 0 0 16 0Z`);
  }
}
