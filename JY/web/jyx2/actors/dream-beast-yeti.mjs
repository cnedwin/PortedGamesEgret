import { sculpt, blend, row, tint, ink, ivory, wine } from './dream-beast-sculpt.mjs';
import { TAU, sides, mix, add } from './dream-beast-rig.mjs';

const snow = 0xfff4dc, pearl = 0xe1e5db, blue = 0x9fb6c0, slate = 0x617488;
const skin = 0x755955, cheek = 0x997868, lip = 0x533a40;

export function yeti() {
  const { bone, tube, oval, lock, eye, finish } = sculpt('Snow ape');
  const hip = bone('pelvis', [0,.81,-.082]);
  const spine = bone('lumbar', [0,.927,-.068], hip);
  const chest = bone('thorax', [0,1.206,-.037], spine);
  const head = bone('occiput', [0,1.57,.115], chest);
  const jaw = bone('jaw', [0,1.617,.346], head);
  const mane = bone('ruff', [0,1.78,.013], head);
  const beard = bone('beard', [0,1.536,.369], jaw);

  // Varied clumps follow the fall of the fur. Leave the outside tips free
  // of the next clump so a rim light can separate the three tiers.
  function fringe(w, center, rx, rz, length, width, count, color, lean = 0) {
    // Anchor the proximal fur in the adjoining muscle. The tips follow
    // the distal joint, keeping the coat continuous across a deep bend.
    const roots = j => w.parent && j < 2 ? blend(w.parent, w, j ? .93 : .78) : w;
    for (let i = 0; i < count; i++) {
      const angle = TAU * i / count + lean, x = Math.sin(angle), z = Math.cos(angle);
      const h = length * (1 + .19 * Math.cos(13.1 * i + 1) - .12 * Math.cos(3 * angle));
      const sweep = .29 * width * Math.cos(i * 4.6);
      const flare = width * (1 + .52 * Math.min(0, z));
      lock(roots, tint(color, .86 + .14 * Math.sin(i * 3.61)),
        add(center, [rx*x,-.01,rz*z]),
        add(center, [(rx+width*.6)*x+sweep, -h*.49, (rz+flare*.6)*z]),
        add(center, [(rx+width)*x+sweep*1.9, -h, (rz+flare)*z+lean*.08]),
        width, width*.68, [z,0,-x]);
    }
  }

  const torso = [hip, hip, blend(hip,spine,.65), spine, blend(spine,chest,.63), chest, chest, chest, chest];
  tube(i => torso[i], row(slate, blue, pearl, blue, pearl, pearl, snow, pearl, blue), [
    [0,.613,-.073,0], [0,.747,-.086,.286,.228], [0,.935,-.056,.259,.231],
    [0,1.077,-.036,.29,.239], [0,1.236,-.027,.364,.294],
    [0,1.417,-.023,.455,.326], [0,1.526,-.034,.434,.314],
    [0,1.658,-.027,.31,.25], [0,1.775,.018,0],
  ], 16);
  fringe(hip, [0,.893,-.08], .235,.19,.258,.073,14,blue);
  fringe(spine, [0,1.203,-.036], .294,.226,.317,.098,14,pearl,.21);
  fringe(chest, [0,1.461,-.033], .368,.277,.339,.124,16,snow);
  oval(head, pearl, [0,1.705,.088], [.359,.314,.311], 16);
  oval(head, pearl, [0,1.76,.209], [.303,.272,.268], 14);
  fringe(mane, [0,1.858,.037], .31,.254,.451,.113,15,pearl,.17);

  // Recessed eyes beneath the orbital ridge, a broad nasal pad and mobile
  // lower lip. The brow and beard part along the centreline.
  oval(head, skin, [0,1.728,.367], [.213,.209,.146], 16);
  oval(head, cheek, [0,1.632,.465], [.164,.09,.093], 14);
  oval(head, wine, [0,1.585,.467], [.151,.062,.097], 12);
  oval(jaw, cheek, [0,1.541,.445], [.157,.078,.112], 14);
  oval(jaw, lip, [0,1.555,.519], [.137,.038,.055], 12);
  oval(head, lip, [0,1.709,.511], [.086,.056,.071], 12);
  tube(head, row(skin,cheek,skin), [[0,1.811,.466,.041], [0,1.742,.51,.048], [0,1.697,.536,.034]]);
  for (const s of sides) {
    const x = a => s * a;
    oval(head, ink, [x(.04),1.706,.567], [.029,.016,.02], 10, [0,0,s*.29]);
    oval(head, lip, [x(.099),1.773,.463], [.086,.061,.056], 12, [0,0,s*.23]);
    eye(head, [x(.093),1.773,.5], .032, s*.27, -.04, 0xf2ac4d, .48);
    tube(head, row(skin,cheek,skin,lip), [
      [x(.004),1.79,.496,.033], [x(.07),1.818,.507,.038],
      [x(.14),1.851,.458,.039], [x(.202),1.814,.4,0],
    ], 10);
    lock(head, pearl, [x(.016),1.833,.472], [x(.125),1.876,.457], [x(.227),1.827,.37], .035,.031,[0,1,0]);
    tube(head, row(lip,skin,cheek), [[x(.062),1.714,.526,.012],[x(.117),1.67,.524,.014],[x(.163),1.583,.471,0]]);
    tube(jaw, row(cheek,ivory,ivory), [[x(.114),1.548,.508,.023],[x(.112),1.589,.538,.017],[x(.121),1.64,.533,0]]);
    for (let i = 0; i < 3; i++) {
      oval(head, ivory, [x(.017+i*.031),1.592-i*.004,.55-i*.006], [.015,.017,.014], 8);
      const k = i*.05;
      lock(head, i === 0 ? snow : pearl, [x(.196+k),1.814,.333-k], [x(.212+k),1.661,.409-k],
        [x(.153+1.6*k),1.406+k,.403-k], .073);
    }
    for (let i = 0; i < 8; i++) {
      const z = .392 - i * .081;
      const h = 2.048 - (i-3)**2*.009 + .014*Math.sin(4*i+s);
      lock(mane, i % 3 ? snow : pearl, [x(.013),h-.057,z],
        [x(.134+.017*Math.cos(i)),h,z-.017], [x(.374+.016*i),1.757-i*.032,z-.079], .082,.076,[0,0,1]);
      lock(mane, i % 2 ? pearl : blue, [x(.131),h-.043,z],
        [x(.31+.014*Math.sin(i)),1.891-.004*(i-2)**2,z-.03], [x(.419+.03*Math.sin(i)),1.49-.06*Math.cos(i),z-.137],
        .09,.079,[0,0,1]);
    }
    for (let i = 0; i < 4; i++) {
      const d = i*.047;
      lock(beard, i % 2 ? pearl : snow, [x(d+.014),1.53,.482-d*.6],
        [x(d+.035),1.411+d*.43,.491-d*.4], [x(d*1.16+.026),1.192+d,.395+d*.26], .059,.057);
    }
  }
  lock(beard, snow, [0,1.516,.528], [0,1.392,.538], [-.013,1.265,.475], .062);

  const limbs = [];
  for (const s of sides) {
    const x = a => s*a;
    const shoulder = bone('shoulder.'+s, [x(.355),1.446,.004], chest);
    const elbow = bone('elbow.'+s, [x(.521),1.01,-.007], shoulder);
    const wrist = bone('wrist.'+s, [x(.523),.717,.246], elbow);
    const digits = bone('knuckles.'+s, [x(.52),.59,.33], wrist);
    const thigh = bone('femur.'+s, [x(.151),.802,-.092], hip);
    const knee = bone('knee.'+s, [x(.215),.443,.108], thigh);
    const foot = bone('ankle.'+s, [x(.217),.11,-.023], knee);
    limbs.push({ s, shoulder, elbow, wrist, digits, foot });

    const a = shoulder.p, b = elbow.p, c = wrist.p;
    tube(i => [blend(chest,shoulder,.36),shoulder,shoulder,blend(shoulder,elbow,.54),elbow,elbow,blend(elbow,wrist,.73)][i],
      row(pearl, snow, blue, slate, blue, pearl, slate), [
        [...a,.17], [...mix(a,b,.34),.189], [...mix(a,b,.72),.155],
        [...b,.135], [...mix(b,c,.35),.154], [...mix(b,c,.69),.145], [...c,.094],
      ], 12);
    oval(shoulder, pearl, a, [.206,.21,.217], 12);
    fringe(shoulder, add(a,[x(.06),-.09,0]),.159,.164,.293,.068,11,blue,.26);
    fringe(shoulder, add(a,[x(.034),.111,0]),.156,.168,.348,.092,11,snow);
    for (let i = 0; i < 12; i++) {
      const angle = TAU*i/12, radial = Math.cos(angle);
      const point = (t,r) => add(mix(b,c,t), [r*Math.sin(angle),.64*r*radial,.77*r*radial]);
      lock(elbow, i%4 ? pearl : blue, point(.02,.098), point(.4,.161), point(.92+.13*Math.sin(i*4),.16),
        .057,.039,[radial,-.64*Math.sin(angle),-.77*Math.sin(angle)]);
    }
    for (let i = -1; i <= 1; i++) {
      lock(elbow, snow, add(b,[x(.089),.018,.056*i]), add(b,[x(.16),-.118,.028+.084*i]),
        add(c,[x(.178),.031,-.07+.081*i]), .066,.059,[0,0,1]);
    }
    oval(wrist, skin, [x(.521),.63,.299], [.133,.121,.116], 12, [-.42,0,0]);
    for (let i = 0; i < 4; i++) {
      const shift = .057*i-.086, h = .483+.017*Math.abs(i-1);
      const v = x(.522+shift);
      tube(i => i < 1 ? blend(wrist,digits,.4) : digits, row(cheek,skin,lip,skin,lip), [
        [v,.639,.375,.038], [v,h+.061,.393,.042], [v,h,.338,.037], [v,h+.024,.281,.029], [v,h+.058,.279,0],
      ]);
      oval(digits, 0xba9881, [v,h+.035,.412], [.022,.029,.01], 8, [-.42,0,0]);
    }
    tube(wrist, row(skin,cheek,skin,lip), [[x(.433),.65,.298,.052], [x(.374),.619,.361,.046],
      [x(.409),.569,.404,.041], [x(.452),.568,.405,0]]);
    const d = thigh.p, e = knee.p, f = foot.p;
    tube(i => [blend(hip,thigh,.6),thigh,thigh,blend(thigh,knee,.5),knee,knee,blend(knee,foot,.61)][i],
      row(slate,blue,pearl,blue,slate,pearl,slate), [
        [...d,.143],[...mix(d,e,.3),.174],[...mix(d,e,.7),.152],
        [...e,.13],[...mix(e,f,.34),.146],[...mix(e,f,.69),.125],[...f,.089],
      ], 12);
    fringe(thigh, mix(d,e,.44),.137,.143,.259,.07,10,pearl);
    fringe(knee, mix(e,f,.23),.113,.106,.219,.055,10,blue);
    oval(foot, skin, [x(.217),.085,.045], [.144,.085,.204], 12);
    for (let i = 0; i < 4; i++) {
      const v = x(.125+.062*i), z = .216-.022*i;
      oval(foot, cheek, [v,.051,z], [.046,.05,.09], 8);
      oval(foot, 0xc2a588, [v,.069,z+.065], [.026,.017,.026], 8);
    }
  }

  return finish({ idle: 4/3, walk: .7, attack: .48, hit: 1, dodge: .65, guard: .88, defeat: 1.17 },
    ({ phase, wave, walk, breathe, prep, strike, follow, hit, jolt, dodge, guard, fall, drop }, pose, plant) => {
      const stride = walk * wave;
      pose(hip, [0,.14*stride,0], [.044*stride-.136*dodge,
        .009*breathe-.044*walk*wave**2-.075*prep-.06*strike-.054*hit-.146*guard-.316*fall-.033*drop,
        .024*strike-.079*hit-.083*guard-.095*fall]);
      pose(spine, [.025*breathe+.11*strike-.121*hit+.15*guard+.36*fall, -.15*stride+.18*strike, .19*dodge]);
      pose(chest, [-.04*breathe-.106*prep+.13*strike+.055*follow-.16*hit+.1*guard+.45*fall,
        -.13*stride-.37*prep+.26*strike-.32*jolt, -.21*hit-.1*strike+.1*fall]);
      pose(head, [.036*breathe-.19*prep-.15*strike-.25*jolt+.09*guard+.36*fall, .064*breathe-.22*strike+.25*prep, .143*jolt]);
      pose(jaw, [.056+.047*breathe+.316*prep+.19*hit+.126*strike,0,0]);
      pose(mane, [-.07*follow+.16*jolt+.09*drop,.06*stride,.03*breathe]);
      pose(beard, [-.09*breathe-.151*walk*Math.cos(phase*2)-.31*prep+.32*follow-.43*fall,.123*stride,.23*jolt]);
      for (const { s, shoulder, elbow, wrist, digits, foot } of limbs) {
        const punch = s < 0 ? 1 : 0, reach = punch*strike, counter = (1-punch)*strike;
        pose(shoulder, [.52*stride*s+.31*prep*punch-1.42*reach+.29*counter-.62*guard-.29*hit+.16*fall,
          -s*(.094*breathe+.31*guard+.32*reach), s*(.036*breathe+.47*prep+.1*strike+.37*reach+.36*jolt+.2*dodge-.15*guard)]);
        pose(elbow, [-.157*prep-.33*guard+.32*reach+.07*follow+.16*fall,-s*(.62*guard+.18*prep+.38*reach),.87*reach]);
        pose(wrist, [-.19*prep+.17*follow-.1*stride*s,0,s*.18*guard]);
        pose(digits, [.11*breathe+.46*strike+.33*guard-.26*hit,0,0]);
        plant(foot, [-.097*dodge+s*.074*fall, .124*walk*Math.max(0,wave*s)**2,
          -.218*walk*s*Math.cos(phase)-s*.082*strike+.054*fall], [0,s*.11*walk,.01*s*fall]);
      }
    }, .78);
}
