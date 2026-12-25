import { coiffure } from './figure-coiffure.mjs';
import { brocade } from './figure-silk.mjs';
import { sculptHead } from './figure-portrait.mjs';
import { createGeometry3D, createSphereGeometry3D, createSdfGeometry3D, sdfSweep } from '@egret/engine/world3d';
import { BALL, BOX, ROD, beam, grad, mix, shade } from './shapes.mjs';

const BEAD = createSphereGeometry3D({ radius:1,widthSegments:6,heightSegments:3 });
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
  const silk=brocade(style.school);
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
        torso.push([BOX, [col * .058 * w, .17 + row * .064, (.164 - Math.abs(col) * .007) * w], [.055 * w, .061, .018], shade(outer, .78 + row * .17), [0, col * .14, 0]]);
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
      torso.push([LOZENGE, [sign * .144 * w, .36, -.025], [.214 * w, .176, .248], grad(cape, .68, 1.17), [.15, .08 * sign, .52 * sign]], [BEAD, [sign * .117 * w, .351, .124 * w], [.021, .023, .011], trim]);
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
        return [[x, y + trailingEdge, depth + t * t * .057 + wave], color, shares, shade(mix(cape, inner, .48), .66),silk(t,[0,.08,.47,.88,1][row])];
      })), [-1, 1]);
    }
  }
  // Shoulder pieces follow the clavicle and blend into a short turned
  // collar. Their outline remains distinct even from the command camera.
  if(rank>=3||cut==='petals'||cut==='hidden'){
    const profiles={
      priest:[.269,.145,0x344358],petals:[.252,.187,0xb4d3be],
      mantle:[.296,.212,0x415774],flame:[.29,.162,0x542b27],
      lamellar:[.278,.188,0xe7dbbf],hidden:[.289,.192,0x312946],
      lotus:[.233,.134,0x8d3541],kasaya:[.248,.097,0xad5d2b],
      river:[.259,.163,0x395362],herbal:[.244,.125,0x869156],
      patchwork:[.24,.122,0x886747]
    };
    const [span,drop,hue]=profiles[cut];
    const accent=style.school==='quanzhen'?0x635d85:hue;
    for(const s of [-1,1]){
      if(s<0 && (cut==='kasaya'||cut==='lotus'||cut==='patchwork'))continue;
      const arm=s>0?armL:armR;
      const xs=s<0?[1,.93,.76,.56,.4,.19,.05,0]:[0,.05,.19,.4,.56,.76,.93,1];
      const layers=[[1,.006,.146],[.953,.001,.139],[.847,.008,.133],[.44,.018,.087],
        [.049,.018,.019],[0,.016,.005],[.42,.016,-.096],[.84,.005,-.148],[.89,.003,-.151]];
      cloth.panel(layers.map(([v,lift,depth],j)=>xs.map(t=>{
        const brim=(cut==='petals'?Math.cos(t*Math.PI*4)*.02:cut==='hidden' ? .062*Math.sin(3*t):0)*v;
        const x=(.033+.069*(1-v)+t*(span-.022-.05*(1-v)))*w;
        const reach=Math.min(1,Math.max(0,(x/w-.152)*8));
        const ash=shade(accent,.84+.22*Math.sin(t*13+j*.24));
        const tone=(j===1||j===7||t===.05||t===.93)?trim:j===0?ink:ash;
        const share=reach?[[chest,1-.64*reach],[arm.shoulder,.64*reach]]:[[chest,1]];
        const y=1.481-drop*v*(.59+.40*Math.cos(4*t))+lift-.085*t*t+brim;
        const z=depth*w*(1-.6*t*t)+(depth>0?1:-1)*(.008+.015*Math.sin(Math.PI*t));
        return [[s*x,y,z],tone,share,shade(accent,.88)];
      })));
    }
  }
  // Two trailing ends of the belt move on the front cloth joint.
  for (const sign of [-1, 1]) {
    const ribbon = cut === 'river' || cut === 'patchwork' ? belt : trim;
    const width = rank >= 3 ? .037 : .024;
    const mid = sign * .035;
    cloth.panel([
      [.565 + sign * .047, mid + sign * .04, .230 * w, [[body, .15], [clothFront, .85]]],
      [.727, mid + sign * .035, .211 * w, [[body, .24], [clothFront, .76]]],
      [.852, mid * 1.6, .179 * w, [[body, .62], [clothFront, .38]]],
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
  const { hair, skin, female, beard } = style;
  const low = quality === 'low', share = [[head, 1]], face = [];
  sculptHead(cloth, head, style, low);
  // Curved ridges, warm inside and cooler around the cartilage.
  for (const sign of [-1,1]) {
    const root = (female ? .074 : .078) * sign;
    cloth.tube([
      [root,1.588,.009,.005,.006, shade(skin,.85),share],
      [root+sign*.006,1.601,.006,.009,.013,mix(skin,0xbf7055,.42),share],
      [root+sign*.008,1.622,.003,.012,.017,shade(skin,.96),share],
      [root+sign*.006,1.632,.002,.008,.011,skin,share],
    ],6);
    cloth.panel([[.001,1.593,.012],[.012,1.607,.016],[.014,1.621,.014],[.008,1.627,.012]].map(([x,y,z])=>[-1,1].map(t=>[
      [root+sign*x+.003*t,y,z+.0035*t*sign],t*sign>0?skin:mix(skin,0x983f35,.54),share])),[1]);
  }
  coiffure(cloth,head,style,low);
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
        [full ? -.015 : .004,.095,.005,.004],
        [.009,.102,.023,.018],
        [.023,.081,full ? .042 : .031,.023],[.036,.077,full ? .055 : .035,.021],
        [.041,.069,full ? .052 : .033,.016],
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

// One casting for all swords. The grip bone carries the entire guard in
// the same draw as the blade. Keep the simple bevel on distant figures.
let guard;
function swordGuard(copper, low) {
  if (low) return [LOZENGE, [0, .115, 0], [.19, .059, .054], copper];
  guard ??= createSdfGeometry3D(sdfSweep(
    [[-.108, .036, 0], [-.073, .006, 0], [0, 0, 0], [.073, .006, 0], [.108, .036, 0]],
    [.009, .016, .029, .016, .009],
    { aspect: .81, facing: [0, 0, 1] }
  ), { resolution: 20, triangles: 128, occlusion: 0 });
  return [guard, [0, .106, 0], 1, grad(copper, .69, 1.34)];
}

export function weaponDetails(slot, { trim, ink, outer, cut }, low = false) {
  const grip = 0x3e3333;
  const copper = mix(trim, BRASS, .58);
  switch (slot) {
    case 'sword':
      return [[LOZENGE, [0, .486, 0], [.065, .86, .037], grad(STEEL, .71, 1.25)], [LOZENGE, [0, .51, .015], [.025, .79, .016], EDGE], swordGuard(copper, low), [ROD, [0, 0, 0], [.024, .175, .024], grip], [BALL, [0, -.092, 0], .036, copper]];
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
