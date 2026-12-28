// Everything the page says. Scandinavian browsers get Norwegian, everyone else English.
export const norwegian = /^(nb|nn|no|da|sv)\b/i.test(navigator.language);

const no = {
  hint: 'Trykk på varene. Skru på lyden.',
  more: 'Scann resten også.',
  void: 'Trykk på en vare igjen for å ta den ut av miksen.',
  sound: 'Lyd', gpu: '5080', till: 'Kasse 1. Betjent av Hans.', total: 'Å betale',
  sum: n => n === 6 ? '1 hel Hans' : `${n} av 6 Hans`,
  approved: 'Godkjent', bye: 'Takk for handelen. Miksen er din nå.', back: 'Retur: 1 fisketur (ubrukt)',
  goods: {
    gpu:   ['Skjermkort 5080', '«til jobb»'],
    taco:  ['Taco', 'inkl. foredrag'],
    train: ['Oslo–Moss–Ålesund', 'buss for tog'],
    ring:  ['Badeland', '0 min ro'],
    vinyl: ['Kalkbrenner', 'på repeat'],
    box:   ['Tøyen Holding', 'nabovarsel'],
  },
  scan: 'Scann', food: 'NEI MEN VENT: BIFFEN MÅ HVILE. OG LIMEN! IKKE GLEM LIMEN. SALSAEN LAGES KVELDEN I FORVEIEN. VENT, JEG ER IKKE FERDIG. ',
  // The pins are too coarse for a slash through an O, so keep Ø out of anything shown on the wall.
  stops: ['OSLO', 'MOSS', 'BUSS FOR TOG', 'ÅLESUND'], paidWall: 'GODKJENT', crude: 'INTEGRERT GRAFIKK',
};
const en = {
  hint: 'Tap the groceries. Turn the sound on.',
  more: 'Scan the rest too.',
  void: 'Tap an item again to take it out of the mix.',
  sound: 'Sound', gpu: '5080', till: 'Till 1. Served by Hans.', total: 'To pay',
  sum: n => n === 6 ? '1 whole Hans' : `${n}/6 of a Hans`,
  approved: 'Approved', bye: 'Thanks for shopping. The mix is yours now.', back: 'Return: 1 fishing trip (unused)',
  goods: {
    gpu:   ['5080 graphics card', '“for work”'],
    taco:  ['Taco', 'lecture incl.'],
    train: ['Oslo–Moss–Ålesund', 'replacement bus'],
    ring:  ['Water park', '0 min of peace'],
    vinyl: ['Kalkbrenner', 'on repeat'],
    box:   ['Tøyen Holding', 'neighbours warned'],
  },
  scan: 'Scan', food: 'NO BUT LISTEN: YOU HAVE TO LET THE MEAT REST. AND THE LIME! NEVER FORGET THE LIME. PICKLE THE ONIONS THE DAY BEFORE. WAIT, I AM NOT DONE. ',
  stops: ['OSLO', 'MOSS', 'BUS FROM HERE', 'ÅLESUND'], paidWall: 'APPROVED', crude: 'INTEGRATED GRAPHICS',
};
export const words = norwegian ? no : en;
