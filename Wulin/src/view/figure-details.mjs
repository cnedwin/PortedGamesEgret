import { sculptHead } from './figure-portrait.mjs';
import { createGeometry3D, createSphereGeometry3D } from '@egret/engine/world3d';
import { BALL, BOX, ROD, beam, grad, mix, shade } from './shapes.mjs';

const BEAD = createSphereGeometry3D({ radius:1,widthSegments:7,heightSegments:4 });
const ROSARY = createSphereGeometry3D({radius:1,widthSegments:6,heightSegments:3});
const BRASS = 0xb99a60;
const STEEL = 0xadbfc5;
const EDGE = 0xe4e7de;
const WOOD = 0x735342;
const TAU = Math.PI * 2;

// Flat planes on opposite sides of a convex lozenge form the bevel of weapons,
// and also the angled edge of a hair lock or a projecting cloth fold.
const LOZENGE = createGeometry3D({
  positions: [0, -.5, 0, -.5, -.22, 0, -.42, .26, 0, 0, .5, 0, .42, .26, 0, .5, -.22, 0, 0, -.08, .5, 0, -.08, -.5],
  indices: [0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0, 0, 1, 7, 1, 2, 7, 2, 3, 7, 3, 4, 7, 4, 5, 7, 5, 0, 7],
  computeNormals: true,
});

export function dressDetails(cloth, rig, style) {
  const { body, chest, armL, armR, legL, legR, clothFront, clothBack } = rig;
  const { w, cut, rank, outer, inner, trim, belt, ink } = style;
  const sash = [
    [ROD, [0, .031, .002], [.169 * w, .073, .131 * w], grad(belt, .76, 1.18)],
    [ROD, [0, .009, .002], [.172 * w, .014, .133 * w], shade(belt, .67)],
    [ROD, [0, .059, .002], [.172 * w, .014, .133 * w], mix(belt, trim, .57)],
    [BEAD, [.018 * w, .032, .135 * w], [.034, .027, .019], trim],
    [BEAD, [.018 * w, .032, .148 * w], [.017, .013, .012], cut === 'petals' ? 0x6fa697 : ink],
  ];
  const torso = [];
  if (cut === 'kasaya' || cut === 'lotus') {
    // The patched kasaya falls from the left shoulder. Beads frame the two collars.
    const wrap = cut === 'kasaya' ? 0x8d4931 : 0x8e3447;
    const braid = mix(trim,0xffcc71,.62);
    const drape = [
      [.984,-.158,-.035,.165,.117],[1.05,-.155,.019,.17,.122],
      [1.12,-.143,.075,.18,.132],[1.18,-.108,.125,.193,.143],
      [1.26,-.071,.163,.204,.15],[1.335,-.035,.19,.216,.155],
      [1.40,.016,.209,.243,.144],[1.442,.063,.212,.25,.116],
      [1.47,.074,.20,.25,.025],[1.452,.062,.20,.24,-.09],
      [1.35,.028,.18,.21,-.133]
    ];
    cloth.panel(drape.map(([y,from,to,width,depth],row) =>
      [0,.041,.087,.31,.48,.67,.90,.96,1].map((t,i)=>{
        const x = from + (to-from)*t;
        const z = depth*Math.sqrt(Math.max(.11,1-(x/width)**2)) + .003*Math.sin(t*12);
        const edge = i===1 || i===7;
        const tone = edge ? braid : row%3===2 ? mix(wrap,trim,.50) : shade(wrap,[.62,1,.71,1.09,.84,1.15,.83,1,.63][i]);
        return [[x*w,y - .036*t,z*w + Math.sign(depth)*.011],tone,row ? [[chest,1]] : [[body,.8],[chest,.2]]];
      })),[1]);
    const beads = rank >= 4 ? 17 : 15;
    const cord = [];
    for (let index = 0; index < beads; index++) {
      const angle = Math.PI * index / (beads - 1), arc = Math.sin(angle);
      const x = Math.cos(angle)*.12*w, y = .438 - arc*.214;
      // Allow extra clearance where the raised, gold-edged sash crosses
      // the monk's left shoulder. Keep the thread in the same plane.
      const z = (.075 + .106*arc + (x>0 ? .048 : .015)*Math.sin(Math.PI*arc))*w;
      const scale = rank >= 4 ? .020 : .016;
      cord.push([-.003,.003].map(offset=>[[
        x+offset*Math.cos(angle), 1.02+y-offset*arc,z
      ],0x955e34,[[chest,1]]]));
      torso.push([ROSARY,[x,y,z],scale,
        grad(index===(beads-1)/2 ? braid : index%4===1 ? 0x986143 : 0x4f2b20)]);
    }
    cloth.panel(cord);
    sash.push([BOX, [-.08 * w, -.087, .126 * w], [.032, .20, .012], wrap, [.14, 0, -.16]]);
  }
  if (cut === 'lamellar') {
    // Bright fur picks out the shoulder silhouette over the horizontal armor plates.
    for (const sign of [-1, 1]) {
      torso.push([BEAD, [sign * .162 * w, .402, -.034], [.114 * w, .071, .112], grad(inner, .66, 1.15)]);
      for (let i = 0; i < 4; i++) {
        torso.push([LOZENGE, [sign * (.143 + i * .027) * w, .39 + .024 * Math.sin(i), .045], [.075, .156, .04], shade(inner, .87 + i * .08), [-.65, .18 * sign, .31 * sign]]);
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let col = -2; col <= 2; col++) {
        torso.push([BOX, [col * .058 * w, .17 + row * .064, (.149 - Math.abs(col) * .007) * w], [.055 * w, .061, .018], shade(outer, .78 + row * .17), [0, col * .14, 0]]);
      }
    }
  }
  if (cut === 'patchwork' || cut === 'herbal') {
    const gourd = cut === 'patchwork' ? 0xa57639 : 0xb59955;
    sash.push([BEAD, [-.182 * w, -.109, .076], [.058, .076, .047], grad(gourd)], [BEAD, [-.174 * w, -.045, .076], [.039, .044, .033], grad(gourd)], [ROD, [-.169 * w, -.016, .076], [.019, .024, .016], shade(gourd, .65)]);
    if (cut === 'patchwork') {
      torso.push([BOX, [-.095 * w, .20, .138 * w], [.087, .094, .013], 0x9d8262, [.14, -.17, .17]], [BOX, [-.092 * w, .25, .139 * w], [.082, .009, .013], 0x514438, [.14, -.17, .17]]);
      if (rank >= 4) torso.push([BEAD, [.089 * w, .31, -.118 * w], [.195, .205, .046], grad(0x90744a), [.19, .21, 0]], [ROD, [.087 * w, .32, -.146 * w], [.148, .019, .153], 0xa48a59, [Math.PI / 2, .15, .16]]);
    } else {
      torso.push([BOX, [.038 * w, .22, .137 * w], [.047, .32, .015], 0xa28758, [0, -.13, -.55]]);
      sash.push([BOX, [.162 * w, -.103, -.045], [.119, .167, .113], grad(0x8e7345), [0, .15, .17]]);
    }
  }
  if (cut === 'river') {
    for (let index = 0; index < 4; index++) {
      torso.push([BOX, [.021 * w, .17 + .052 * index, .145 * w], [.093, .012, .009], 0xad9170, [0, 0, -.1]], [BEAD, [.063 * w, .17 + .052 * index, .146 * w], .012, trim]);
    }
  }
  if (cut === 'hidden' || cut === 'flame') {
    torso.push([BOX, [.002, .209, .141 * w], [.112 * w, .192, .016], grad(shade(ink, 1.2)), [-.14, 0, .12]], [LOZENGE, [.004, .287, .154 * w], [.105, .11, .022], trim]);
    if (cut === 'hidden') for (const sign of [-1, 1]) {
      sash.push([BOX, [sign * .155 * w, -.081, .087], [.073, .18, .032], shade(ink, 1.12), [.1, sign * .28, sign * .24]]);
      for (let index = 0; index < 3; index++) sash.push([LOZENGE, [sign * (.133 + index * .018) * w, -.092, .107], [.022, .127, .012], STEEL, [.1, sign * .28, sign * .17]]);
    }
  }
  if (cut === 'petals' || cut === 'priest') {
    sash.push([BEAD, [-.105 * w, -.075, .137 * w], [.029, .039, .016], cut === 'petals' ? 0x679f8f : trim], [BOX, [-.105 * w, -.151, .136 * w], [.019, .12, .012], inner, [.11, 0, .09]]);
  }
  // Across the torso use broad color planes that still read at the arena camera distance.
  const hasMantle = rank >= 4 || cut === 'mantle' || cut === 'flame' || cut === 'lamellar' || cut === 'petals';
  if (hasMantle) {
    const cape = cut === 'mantle' ? mix(outer, inner, .21) : cut === 'lamellar' ? shade(outer, .75) : outer;
    for (const sign of [-1, 1]) {
      torso.push([LOZENGE, [sign * .141 * w, .36, -.025], [.214 * w, .176, .248], grad(cape, .68, 1.17), [.15, .08 * sign, .52 * sign]], [BEAD, [sign * .117 * w, .351, .124 * w], [.021, .023, .011], trim]);
      const columns = sign < 0 ? [0, .12, .45, .76, .93, 1] : [1, .93, .76, .45, .12, 0];
      const skirtLine = cut === 'mantle' ? -.064 : cut === 'flame' ? .12 : cut === 'petals' ? -.08 : .035;
      const hem = rank >= 4 ? style.hem + skirtLine : .71;
      const mantleWidth = cut === 'flame' || cut === 'mantle' ? .35 : cut === 'petals' ? .32 : .28;
      cloth.panel([
        [hem, mantleWidth, -.237, [[body, .11], [clothBack, .89]]],
        [hem + .035, mantleWidth, -.241, [[body, .11], [clothBack, .89]]],
        [.86, .257, -.210, [[chest, .24], [body, .26], [clothBack, .50]]],
        [1.22, .228, -.151, [[chest, .94], [clothBack, .06]]],
        [1.42, .162, -.105, [[chest, 1]]],
      ].map(([y, width, depth, shares], row) => columns.map((t) => {
        const wave = row < 3 ? Math.sin(t * TAU * 1.26) * .028 * (1 - row * .22) : 0;
        const x = sign * width * w * t;
        const color = row === 1 || t === .93 ? mix(trim, cape, .45) : shade(cape, t === .45 ? 1.15 : .80 + .21 * t);
        const trailingEdge = row < 2 ? wave * 1.75 + (cut === 'mantle' || cut === 'flame' ? sign * .044 + t * .115 : .044 * t) : 0;
        return [[x, y + trailingEdge, depth + t * t * .057 + wave], color, shares, shade(mix(cape, inner, .48), .66)];
      })), [-1, 1]);
    }
  }
  // Two trailing ends of the belt move on the front cloth joint.
  for (const sign of [-1, 1]) {
    const ribbon = cut === 'river' || cut === 'patchwork' ? belt : trim;
    const width = rank >= 3 ? .037 : .024;
    const mid = sign * .035;
    cloth.panel([
      [.565 + sign * .047, mid + sign * .04, .179 * w, [[body, .15], [clothFront, .85]]],
      [.727, mid + sign * .035, .179 * w, [[body, .24], [clothFront, .76]]],
      [.852, mid * 1.6, .163 * w, [[body, .62], [clothFront, .38]]],
      [.956, .024 + mid * .17, .139 * w, [[body, 1]]],
    ].map(([y, center, z, shares], index) => [
      [[center - width * .55, y, z], shade(ribbon, .68), shares],
      [[center, y + (index ? 0 : .02), z + .013], ribbon, shares],
      [[center + width * .55, y, z - .008], shade(ribbon, .83), shares],
    ]));
  }
  cloth.rigid(body, sash);
  cloth.rigid(chest, torso);
  // Wrist wraps and tall boots also provide distinct rank and school silhouettes.
  for (const { shoulder, elbow } of [armL, armR]) {
    if (cut === 'lamellar' || cut === 'hidden' || cut === 'flame') {
      cloth.rigid(elbow, [[LOZENGE, [0, -.22, -.038], [.089, .17, .034], grad(ink, .81, 1.25)], [LOZENGE, [0, -.218, -.052], [.023, .143, .008], trim]]);
    } else if (cut === 'river' || cut === 'patchwork') {
      cloth.rigid(elbow, [-.29, -.258, -.226].map((y) => [ROD, [0, y, .004], [.041, .014, .042], shade(inner, .74), [0, 0, shoulder.position[0] > 0 ? -.18 : .18]]));
    }
  }
  if (cut === 'lamellar' || cut === 'hidden' || cut === 'flame') for (const { knee } of [legL, legR]) {
    cloth.rigid(knee, [[LOZENGE, [0, -.28, .054], [.09, .204, .03], grad(ink, .74, 1.24)], [LOZENGE, [0, -.275, .069], [.026, .143, .012], trim]]);
  }
}

export function headDetails(cloth, head, style, quality) {
  const { hair, skin, trim, outer, inner, shaved, female, rank, cut, beard, hairStyle } = style;
  const low = quality === 'low', share = [[head, 1]], face = [];
  sculptHead(cloth, head, style, low);
  // Curved ridges, warm inside and cooler around the cartilage.
  for (const sign of [-1,1]) {
    const root = (female ? .071 : .077) * sign;
    cloth.tube([
      [root,1.587,.009,.006,.006, shade(skin,.85),share],
      [root+sign*.006,1.600,.003,.010,.012,mix(skin,0xbf7055,.42),share],
      [root+sign*.008,1.620,-.003,.013,.017,shade(skin,.96),share],
      [root+sign*.006,1.630,-.004,.009,.011,skin,share],
    ],6);
  }
  if (!shaved) {
    const swept = female || hairStyle === 'loose';
    const half = low ? 8 : 12;
    const crown = [];
    for (let j=0;j<=6;j++) {
      const row = [];
      for(let k=-half;k<=half;k++) {
        const a = Math.PI*k/half, side = Math.sin(a), front = Math.cos(a);
        // V-shaped temples sweep to a nape behind the ears.
        const edge = .086 + .066*front + .008*Math.sin(Math.abs(a)*3) - .008*Math.max(0,1-Math.abs(a)*3);
        const radius = [.43,1,1.06,1.11,1.07,.83,.005][j];
        const z = -.014 + front * .103 * radius;
        const y = 1.52 + edge + (.245-edge)*[.16,0,.09,.35,.68,.89,1][j];
        row.push([[side*.088*radius,y,z],shade(hair,(.76+.095*j)*(k%2 ? 1.09 : .94)),share]);
      }
      crown.push(row);
    }
    cloth.panel(crown,[1]);
    for (const sign of [-1, 1]) {
      const locks = [
        [swept ? .029 : .085,.074,.032,.001,.003],
        [.106,.078,.036,.008,.012],
        [.143,.072,.046,.012,.016],
        [.173,.052,.062,.018,.013],
        [.190,.021,.063,.012,.009],
      ];
      cloth.tube(locks.map(([h,x,z,rx,rz],i)=>[sign*x,h+1.52,z,rx,rz,shade(hair,.87+.07*i),share]),6);
    }
    const high = hairStyle === 'crown' ? .274 : .253;
    face.push([BALL,[.011,high,-.044],[.047,.050,.051],grad(hair,.71,1.21)],
      [ROD,[.011,.239,-.044],[.050,.029,.054],rank>=3?trim:shade(outer,1.17)]);
    if (rank >= 4 || female) face.push(beam([-.054, high + .004, -.059], [.075, high + .042, -.062], .006, trim), [BEAD, [.075, high + .041, -.062], .011, cut === 'petals' ? 0xb3949a : trim]);
    if (hairStyle==='braid'||hairStyle==='loose') {
      const loose = hairStyle === 'loose';
      const braid = [
        [-.205,.088,-.154,.005],[-.163,.102,-.159,.018],[-.113,.111,-.164,.026],
        [-.018,.095,-.147,.036],[.066,.054,-.121,.039],[.170,.009,-.079,.034]
      ];
      cloth.tube(braid.map(([y,x,z,r],i)=>[loose?-x*.42:x,y+1.52,z,r*(loose?2:1),r,
        shade(hair,.88+.22*(i%2)),share]),low?6:9);
      if(!loose) face.push([BEAD,[.102,-.163,-.159],.021,trim]);
    } else if (rank <= 1) face.push([ROD, [0, .183, -.009], [.104, .016, .110], shade(outer, 1.15), [.11, 0, -.05]]);
    if (cut === 'river' && rank >= 3) face.push([LOZENGE, [.02, .108, -.166], [.078, .225, .035], shade(inner, .85), [.27, .16, .32]]);
  }
  if (beard !== 'none' && !female) {
    const long = beard === 'long', full = beard === 'full';
    for (const sign of [-1,1]) {
      cloth.tube([
        [sign*(long ? .044 : .036),long ? 1.534 : 1.554,.099,.002,.003,shade(hair,.79),share],
        [sign*.031,1.564,.093,.011,.009,shade(hair,.87),share],
        [sign*.013,1.572,.096,.012,.007,hair,share],
        [sign*.008,1.578,.094,.006,.003,hair,share],
      ],6);
    }
    if (long) {
      // Curved, layered locks break the silhouette of the flowing beard.
      const locks = [[1.395,.141,.021,.006],[1.458,.126,.027,.016],[1.494,.107,.032,.018],
        [1.532,.091,.041,.019],[1.550,.079,.049,.021],[1.562,.063,.049,.021]];
      const sweep = [.015,.002,-.004,0,0,0];
      cloth.tube(locks.map(([y,z,rx,rz],i)=>[sweep[i],y+(i?0:.022),z,rx*(i ? .91 : .14),rz,
        a=>shade(hair,.72+.11*Math.sin(5*a)),share]),low?7:10);
      const streaks = [.81,.99,1.06,.82,1.02,1.09,.94,1.03,1.12,.92,1.05,.93,.76];
      cloth.panel(locks.map(([y,z,rx,rz],row)=>streaks.map((tone,i)=>{
        const t=i/6-1;
        const ragged = row ? 0 : .027*(1-Math.cos(t*13))*.5 + .033*t*t;
        return [[sweep[row]+rx*t+.004*Math.sin(8*t+row)*(!row?1:.6),y+ragged+Math.max(0,row-3)*.007*t*t,
          z+rz*Math.sqrt(1-t*t)+.003*tone-ragged*.36-Math.max(0,row-3)*.008*t*t],shade(hair,tone*(row<2?1.18:1)),share];
      })),[1]);
    } else {
      const tuft = [
        [full ? -.023 : -.002,.106,.006,.004],
        [.009,.102,.023,.018],
        [.023,.081,full ? .060 : .039,.025],[.036,.077,full ? .069 : .043,.021],
        [.041,.069,full ? .065 : .039,.017],
      ];
      cloth.tube(tuft.map(([y,z,rx,rz])=>[0,1.52+y,z,rx,rz,(a)=>shade(hair,.85+.12*Math.cos(5*a)),share]),low?8:12);
    }
  }
  cloth.rigid(head, face);
}

export function limbDetails(cloth, rig, { skin, ink, trim, cut }, weapon) {
  const { armL, armR, legL, legR } = rig;
  for (const arm of [armL, armR]) {
    const sign = arm===armL ? 1 : -1;
    const grasp = arm===armR && weapon;
    const hand = grasp ? .821 : .791;
    const x = arm.shoulder.position[0];
    const bare = [[arm.elbow,1]];
    if (grasp) {
      cloth.tube([
        [x,hand-.045,.023,.014,.019,shade(skin,.73),bare],
        [x,hand-.034,.021,.028,.036,shade(skin,.89),bare],
        [x,hand-.009,.015,.033,.044,skin,bare],
        [x,hand+.018,.012,.029,.035,shade(skin,.93),bare],
        [x,hand+.040,.006,.025,.027,shade(skin,.70),bare]
      ],8);
      cloth.tube([
        [x-sign*.009,hand-.021,.047,.007,.009,shade(skin,.81),bare],
        [x-sign*.019,hand-.012,.043,.013,.012,skin,bare],
        [x-sign*.020,hand+.013,.025,.012,.016,skin,bare],
      ],6);
      continue;
    }
    // Relaxed hand. Index and little finger lengths differ and each tip
    // curls toward the thigh. Flattening the palm keeps its edge readable.
    cloth.tube([
      [x,hand-.023,.014,.015,.029,shade(skin,.84),bare],
      [x,hand-.009,.014,.021,.042,skin,bare],
      [x,hand+.018,.012,.024,.035,shade(skin,.93),bare],
      [x,hand+.048,.006,.025,.027,shade(skin,.76),bare],
    ],6);
    cloth.tube([
      [x-sign*.019,hand-.032,.054,.005,.006,shade(skin,.79),bare],
      [x-sign*.014,hand-.012,.05,.012,.012,skin,bare],
      [x-sign*.011,hand+.015,.029,.013,.016,skin,bare],
    ],4);
    for (let i=0; i<4; i++) {
      const z = .042 - i*.019;
      const reach = [.077,.082,.073,.061][i];
      const turn = sign * (.016 + .005*i);
      cloth.tube([
        [x-turn,hand-reach,z+.003,.003,.004,shade(skin,.70),bare],
        [x-turn*.31,hand-.050,z,.011,.009,shade(skin,.93),bare],
        [x,hand-.010,z,.015,.012,skin,bare]
      ],4,false);
    }
  }
  const wrap = cut === 'kasaya' || cut === 'lotus';
  const boot = wrap ? 0x675444 : shade(ink, .76);
  const binding = wrap ? 0xbdae91 : shade(trim, .72);
  for (const { hip,knee } of [legL, legR]) {
    const x = hip.position[0], foot = [[knee,1]];
    // Flat sole, leather welt, rounded toe and rising instep. The lowest
    // points are shared with the footfall calculation in the motion clips.
    cloth.tube([
      [x,0,.054,.046,.101,shade(boot,.56),foot],
      [x,.010,.054,.050,.109,binding,foot],
      [x,.020,.054,.052,.110,shade(boot,.82),foot],
      [x,.049,.054,.053,.104,boot,foot],
      [x,.062,.026,.052,.079,shade(boot,1.12),foot],
      [x,.086,.002,.047,.054,boot,foot],
    ],9);
    cloth.rigid(knee,[-.32,-.28,-.24].map((y,i)=>[BOX,[0,y,.047],[.093,.012,.019],binding,[0,0,i%2 ? .23 : -.23]]));
  }
}

export function weaponDetails(slot, { trim, ink, outer, cut }) {
  const grip = 0x3e3333;
  const copper = mix(trim, BRASS, .58);
  switch (slot) {
    case 'sword':
      return [[LOZENGE, [0, .486, 0], [.065, .86, .037], grad(STEEL, .71, 1.25)], [LOZENGE, [0, .51, .015], [.025, .79, .016], EDGE], [LOZENGE, [0, .115, 0], [.19, .059, .054], copper], [ROD, [0, 0, 0], [.024, .175, .024], grip], [BALL, [0, -.092, 0], .036, copper]];
    case 'saber':
      return [[LOZENGE, [0, .436, .018], [.046, .75, .136], grad(STEEL, .69, 1.19), [.08, 0, 0]], [LOZENGE, [0, .58, .05], [.026, .59, .108], EDGE, [-.14, 0, 0]], [ROD, [0, .093, 0], [.078, .031, .083], copper], [ROD, [0, 0, 0], [.026, .18, .026], grip], [BALL, [0, -.09, 0], .035, copper]];
    case 'spear':
      return [[ROD, [0, .49, 0], [.021, 1.91, .021], grad(WOOD)], [ROD, [0, 1.36, 0], [.034, .22, .033], copper], [LOZENGE, [0, 1.613, 0], [.092, .38, .044], grad(STEEL, .7, 1.2)], [LOZENGE, [0, 1.61, .018], [.025, .29, .013], EDGE], [LOZENGE, [.044, 1.337, .01], [.13, .35, .04], outer, [.30, 0, .28]], [ROD, [0, -.431, 0], [.028, .078, .028], copper]];
    case 'staff': {
      const parts = [[ROD, [0, .445, 0], [.027, 1.91, .027], grad(WOOD)], [ROD, [0, 1.36, 0], [.041, .098, .041], copper], [ROD, [0, -.48, 0], [.041, .099, .041], copper], [ROD, [0, .052, 0], [.032, .195, .031], grip]];
      if (cut === 'kasaya' || cut === 'lotus') {
        parts.push([LOZENGE, [0, 1.53, 0], [.137, .30, .046], copper], [BALL, [0, 1.54, .015], [.044, .053, .026], shade(outer, 1.2)]);
      }
      return parts;
    }
    case 'stylus':
      return [[ROD, [0, .108, 0], [.022, .32, .022], ink], [LOZENGE, [0, .28, 0], [.046, .11, .042], STEEL], [ROD, [0, .059, 0], [.026, .038, .026], copper]];
    case 'dart':
      return [[LOZENGE, [0, .118, .009], [.073, .258, .026], grad(STEEL, .71, 1.22)], [BOX, [0, .029, .019], [.041, .072, .021], grip]];
    default:
      return [];
  }
}
