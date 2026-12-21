// The enamel field, brass rim and ten engraved techniques share a 120-unit die.
const ice =   { light: 0x9beaff, mid: 0x327cbd, dark: 0x112145 };
const jade =  { light: 0x78f7d4, mid: 0x148b79, dark: 0x072e37 };
const fire =  { light: 0xff9970, mid: 0xc94124, dark: 0x490f1b };
const plum =  { light: 0xe6b3ff, mid: 0x8948aa, dark: 0x2e1649 };
const amber = { light: 0xffdc86, mid: 0xb2741d, dark: 0x441c16 };
const gold = 0xffdc95, white = 0xfffae5;

// Reserve the distinctive fire, snow and wine colours before resolving overlaps.
const finishes = {
  fireCut: [fire], fiveStars: [ice], parryWine: [amber],
  keen: [jade], slipBreak: [plum], sharp: [amber, fire, ice],
  denseRain: [ice, jade, plum], parryBreath: [jade, ice, amber],
  ram: [fire, amber, jade], piercing: [plum, ice, fire]
};

export function sealFinishes(options) {
  const assigned = new Map();
  for (const [id, choices] of Object.entries(finishes)) {
    if (!options.includes(id)) continue;
    const used = [...assigned.values()];
    assigned.set(id, choices.find(tone => !used.includes(tone)));
  }
  return options.map(id => assigned.get(id));
}

function leaf(g, color, x, y, w, h) {
  g.beginFill(color).moveTo(x,y-h).lineTo(x+w,y).lineTo(x,y+h).lineTo(x-w,y).endFill();
}

function star(g, x, y, r) {
  const s = r * .23;
  g.beginFill(white).moveTo(x,y-r).lineTo(x+s,y-s).lineTo(x+r,y).lineTo(x+s,y+s)
    .lineTo(x,y+r).lineTo(x-s,y+s).lineTo(x-r,y).lineTo(x-s,y-s).endFill();
}

function engraving(g, id, { light, mid, dark }) {
  switch (id) {
    case 'fiveStars':
      for (const [x,y,r] of [[60,56,20],[40,40,9],[80,40,9],[39,75,10],[81,75,10]]) star(g,x,y,r);
      break;
    case 'piercing':
      g.beginFill(white).moveTo(32,40).lineTo(56,31).lineTo(80,40).lineTo(79,60)
        .curveTo(77,75,56,88).curveTo(35,75,33,60).endFill();
      g.beginFill(dark).moveTo(37,44).lineTo(56,37).lineTo(75,44).lineTo(74,60)
        .curveTo(71,72,56,82).curveTo(41,72,38,60).endFill();
      g.beginFill(light).moveTo(26,82).lineTo(69,42).lineTo(79,51).endFill();
      star(g,77,43,17);
      break;
    case 'parryWine':
      g.beginFill(gold).drawRoundRect(53,25,14,10,3).endFill();
      g.beginFill(white).moveTo(54,36).cubicCurveTo(42,40,42,51,49,55)
        .cubicCurveTo(26,71,41,89,60,89).cubicCurveTo(79,89,94,71,71,55)
        .cubicCurveTo(78,51,78,40,66,36).endFill();
      g.beginFill(0xb72b1e).moveTo(47,53).lineTo(73,53).lineTo(88,43).lineTo(83,56)
        .lineTo(93,63).lineTo(75,60).lineTo(47,59).endFill();
      leaf(g,mid,60,73,9,10);
      leaf(g,gold,60,73,4,5);
      break;
    case 'parryBreath':
      for (const side of [-1,1]) {
        const x = u => 60 + side*u, y = v => 58 + side*v;
        g.beginFill(side === 1 ? white : light).moveTo(x(-31),y(1))
          .cubicCurveTo(x(-21),y(-47),x(36),y(-34),x(22),y(-3))
          .curveTo(x(18),y(-35),x(-17),y(-18)).endFill();
        leaf(g,gold,x(-30),y(9),4,6);
      }
      star(g,60,58,15);
      break;
    case 'slipBreak':
      g.beginFill(light).moveTo(35,34).curveTo(74,57,84,84).lineTo(67,69)
        .curveTo(62,59,35,34).endFill();
      g.beginFill(white).moveTo(25,84).curveTo(53,48,93,31).lineTo(74,51)
        .curveTo(48,63,25,84).endFill();
      star(g,61,56,17);
      break;
    case 'fireCut':
      g.beginFill(gold).moveTo(61,90).curveTo(27,85,36,49).lineTo(46,61)
        .curveTo(43,44,63,23).curveTo(60,39,75,50).lineTo(80,40)
        .curveTo(99,79,61,90).endFill();
      g.beginFill(white).moveTo(61,87).curveTo(40,77,60,52)
        .curveTo(60,62,71,66).lineTo(74,59).curveTo(79,80,61,87).endFill();
      leaf(g,gold,34,39,3,6);
      break;
    case 'denseRain':
      for (const x of [41,60,79]) {
        const y = x === 60 ? 90 : 76;
        g.beginFill(x === 60 ? white : light).moveTo(x+12,x === 60 ? 23 : 35)
          .lineTo(x+6,y-20).lineTo(x+12,y-23).lineTo(x,y).lineTo(x-5,y-23)
          .lineTo(x+2,y-20).endFill();
      }
      break;
    case 'ram':
      for (const i of [0,1,2]) {
        const x = 29 + i*18;
        g.beginFill([light,gold,white][i]).moveTo(x,32).lineTo(x+27,58)
          .lineTo(x-5,84).lineTo(x+10,58).endFill();
      }
      break;
    case 'sharp':
      g.beginFill(gold).moveTo(31,82).lineTo(58,55).lineTo(63,60).lineTo(36,87).endFill();
      g.beginFill(0xe64928).moveTo(55,54).curveTo(47,46,26,63)
        .curveTo(42,58,53,64).lineTo(63,63).endFill();
      g.beginFill(white).moveTo(52,52).lineTo(88,28).lineTo(67,66).lineTo(63,57).endFill();
      g.beginFill(light).moveTo(59,57).lineTo(88,28).lineTo(67,66).endFill();
      star(g,43,37,9);
      star(g,79,72,7);
      break;
    case 'keen':
      for (const side of [-1,1]) {
        g.beginFill(light).moveTo(60,82).curveTo(60+side*34,83,60+side*34,56)
          .curveTo(60+side*15,69,60,82).endFill();
        g.beginFill(white).moveTo(60,75).curveTo(60+side*21,57,60+side*24,38)
          .curveTo(60+side*2,51,60,75).endFill();
      }
      leaf(g,gold,60,40,7,15);
      break;
  }
}

export function paintSeal(g, id, tone) {
  g.smoothing = .65;
  g.beginFill(0x090f19,.9).drawCircle(60,62,54).endFill();
  // Only a thin rim is visible. Strike the two highlights on the rim itself
  // so the tessellator never has to shade a hidden disc of brass.
  g.beginFill(0xb47b37).drawCircle(60,60,53).endFill();
  for (const [start,end,color] of [[3.34,5.17,0xffdc95],[3.79,4.71,0xfff4ce],[.15,1.74,0xffdb88]]) {
    g.lineStyle(3,color).drawArc(60,60,51.5,start,end).lineStyle(0);
  }
  g.beginFill(tone.dark).drawCircle(60,60,50).endFill();
  // Glaze the enamel towards the light above the engraving.
  g.beginFill(tone.mid,.24).drawCircle(60,60,45).endFill();
  for (let i=1; i<=8; i++) {
    g.beginFill(tone.mid,.146).drawCircle(60-i*.5,60-i*2.6,45-i*3.5).endFill();
  }
  g.lineStyle(1.3,tone.light,.82).drawCircle(60,60,45).lineStyle(0);
  for (let i=0; i<4; i++) {
    const a = Math.PI*i/2;
    g.lineStyle(1.6,gold,.84).drawArc(60,60,56,a+.18,a+1.39).lineStyle(0);
    const x = 60 + Math.cos(a)*53, y = 60 + Math.sin(a)*53;
    leaf(g,gold,x,y,6,6);
    leaf(g,tone.mid,x,y,3,3);
  }
  engraving(g,id,tone);
}
