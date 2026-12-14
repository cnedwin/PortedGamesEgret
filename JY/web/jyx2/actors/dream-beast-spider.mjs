import { sculpt, blend, row, ink, ivory, gold } from './dream-beast-sculpt.mjs';
import { sides, add, mix, mul, sub, unit, cross } from './dream-beast-rig.mjs';

const indigo = 0x262235, raven = 0x333144, umber = 0x724134, copper = 0xbd6435;
const vermilion = 0xe34528, silk = 0xe8af72, velvet = 0x513544;

export function spider() {
  const { bone, loft, tube, oval, scales, lock, eye, finish } = sculpt('Spider');
  const thorax = bone('prosoma', [0,.293,.058]);
  const waist = bone('pedicel', [0,.33,-.125], thorax);
  const abdomen = bone('opisthosoma', [0,.372,-.192], waist);
  const mask = bone('ocelli', [0,.33,.209], thorax);
  const shell = loft(i => i > 5 ? blend(abdomen,waist,.55) : abdomen,
    (i,x,y) => y > .42 ? indigo : y < -.24 ? velvet : raven, [
      [0,.424,-.693,0], [0,.444,-.639,.143,.13], [0,.45,-.557,.206,.19],
      [0,.444,-.464,.243,.222], [0,.433,-.367,.251,.223], [0,.406,-.274,.223,.187],
      [0,.364,-.184,.152,.137], [0,.324,-.106,.088,.089], [0,.304,-.034,0],
    ], 16);
  // Silk-coloured chevrons and a central vermilion chain on the abdomen.
  for (let i = 1; i <= 6; i++) {
    const f = shell[i];
    scales(f, Math.PI/2, .077, .082, .018, i === 3 || i === 4 ? vermilion : copper, gold);
    for (const s of sides) {
      for (let j = 1; j <= 3; j++) {
        scales(f, Math.PI/2+s*j*.37, .053, .075, .016,
          j === 2 ? (i%2 ? silk : copper) : j === 1 ? umber : velvet);
      }
      const { p, a, b } = f;
      for (let j = -1; j <= 2; j++) {
        const z = i < 4 ? -.07 : -.034;
        lock(f.w, j === 1 ? copper : umber, add(p,[s*a*.81,j*.22*b,0]),
          add(p,[s*(a+.006),j*.24*b,z*.45]), add(p,[s*(a+.022),j*.23*b-.045,z]), .022,.012,[0,0,1]);
      }
    }
  }
  loft(i => i >= 5 ? blend(thorax,mask,.78) : thorax, (i,x,y) => y > .18 ? umber : indigo, [
    [0,.302,-.182,0], [0,.295,-.108,.145,.11], [0,.3,-.006,.193,.143],
    [0,.316,.105,.202,.15], [0,.332,.192,.173,.15],
    [0,.327,.262,.148,.135], [0,.329,.324,.118,.105], [0,.32,.365,0],
  ], 14);
  const limbs = [], palps = [];
  for (const s of sides) {
    const x = a => s*a;
    tube(mask, row(indigo,copper,silk,umber), [[x(.039),.42,-.04,0],[x(.067),.463,.115,.022],
      [x(.061),.476,.186,.017],[x(.022),.442,.29,0]]);
    for (let i = 0; i < 3; i++) {
      lock(mask, i === 0 ? silk : copper, [x(.081),.406-i*.024,.206],
        [x(.144),.424-i*.034,.244], [x(.184),.377-i*.038,.291], .024);
    }
    for (const [dx,y,z,r,yaw] of [[.049,.371,.342,.046,.25],[.112,.362,.311,.025,.85],
      [.04,.427,.298,.02,.22],[.139,.393,.265,.017,1.18]]) {
      eye(mask, [x(dx),y,z], r, x(yaw), -.39, 0x9b472b, .81);
    }
    const palp = bone('pedipalp.'+s, [x(.109),.273,.257], mask);
    const claw = bone('chelicera.'+s, [x(.047),.289,.319], mask);
    palps.push({ palp, claw, s });
    oval(claw, raven, [x(.047),.247,.343], [.055,.073,.058], 10, [-.26,0,0]);
    tube(claw, row(ink,umber,gold,ivory), [[x(.058),.239,.375,.026],[x(.058),.184,.396,.022],
      [x(.042),.143,.387,.015],[x(.016),.121,.362,0]]);
    tube(palp, row(umber,copper,indigo,velvet,ink), [[...palp.p,.035],[x(.164),.233,.329,.042],
      [x(.176),.2,.395,.031],[x(.153),.158,.448,.038],[x(.125),.143,.471,0]]);
    for (let i = 0; i < 4; i++) {
      lock(palp, i%2 ? umber : copper, [x(.144),.228,.317+i*.019],
        [x(.189),.238-i*.019,.339+i*.019],[x(.198),.195-i*.022,.355+i*.019], .014);
    }

    // Coxae radiate around the carapace. Long femora rise to the patella,
    // then tibiae and metatarsi fold back down into hooked tarsi.
    const knees = [[.33,.508,.463],[.491,.492,.235],[.525,.523,-.116],[.419,.571,-.381]];
    const toes = [[.429,.07,.657],[.606,.07,.295],[.644,.07,-.159],[.515,.07,-.552]];
    for (let i = 0; i < 4; i++) {
      const name = (s < 0 ? 'L' : 'R') + (i+1);
      const upper = bone('femur.'+name, [x(.133),.283,.217-.103*i], thorax);
      const knee = bone('tibia.'+name, [x(knees[i][0]),...knees[i].slice(1)], upper);
      const foot = bone('tarsus.'+name, [x(toes[i][0]),...toes[i].slice(1)], knee);
      limbs.push({ foot, s, i });
      const a = upper.p, b = knee.p, c = foot.p, r = i === 3 ? .052 : .046;
      const normal = unit(cross(sub(b,a), [0,1,0]));
      const upperSkin = j => j === 0 ? blend(thorax,upper,.39) : j === 5 ? blend(upper,knee,.35) : upper;
      tube(upperSkin, row(indigo,velvet,raven,umber,silk,ink), [
        [...a,r*.82], [...mix(a,b,.21),r*.96], [...mix(a,b,.53),r*1.03],
        [...mix(a,b,.73),r], [...mix(a,b,.84),r*.92], [...b,r*.71],
      ], 9, normal);
      oval(blend(upper,knee,.5), umber, b, [r*1.13,r*1.17,r*1.13], 8);
      tube(j => j === 0 ? blend(upper,knee,.65) : j === 6 ? blend(knee,foot,.56) : knee,
        row(ink,copper,umber,raven,velvet,copper,indigo), [
          [...b,r*.89], [...mix(b,c,.11),r*1.04], [...mix(b,c,.21),r*.97],
          [...mix(b,c,.47),r*.77], [...mix(b,c,.61),r*.65], [...mix(b,c,.67),r*.68], [...c,r*.36],
        ], 9, normal);
      const z = .022*(1.5-i);
      tube(foot, row(raven,ink,0x795349), [[...c,.021], [...add(c,[x(.009),-.04,z*.6]),.016],
        [...add(c,[x(.006),-.07,z]),0]], 7);
      for (let j = 0; j < 5; j++) {
        const off = mul(normal, .024*(j%2 ? 1 : -1)), h = .24+j*.119;
        lock(upper, j%2 ? copper : umber, mix(a,b,h),
          add(mix(a,b,h+.087),add(off,[0,r*.87,0])), add(mix(a,b,h+.21),add(off,[0,r*1.42,0])), .017,.013,normal);
        lock(knee, j===0 ? silk : umber, mix(b,c,h-.15),
          add(mix(b,c,h-.06),add(off,[x(r*.81),0,0])), add(mix(b,c,h+.07),add(off,[x(r*1.09),-.025,0])), .014,.011,normal);
      }
    }
  }

  return finish({ idle: 5/3, walk: 11/15, attack: 4/3, 'attack-76': 1, hit: .5, dodge: .53, guard: .75, defeat: .91 },
    ({ name, phase, wave, breathe, walk, prep, strike, follow, hit, jolt, dodge, guard, fall, drop }, pose, plant) => {
      const rear = name === 'attack-76' ? strike : 0;
      const lunge = strike - rear;
      pose(thorax, [-.28*prep+.113*lunge-.32*rear-.13*hit+.037*breathe, .06*walk*wave+.149*dodge-.11*jolt,
        .07*walk*wave+.15*hit+.25*fall], [-.168*dodge+.017*walk*wave,
        .017*breathe+.019*walk*Math.sin(phase*2)-.051*prep+.041*lunge+.078*rear-.06*guard-.113*fall-.019*drop,
        .17*strike-.059*prep-.055*hit]);
      pose(waist, [.132*breathe-.18*walk*wave+.205*prep-.22*strike+.18*guard-.33*fall, .27*dodge, 0]);
      pose(abdomen, [.13*Math.cos(phase)*walk-.17*follow+.26*jolt+.08*drop, .038*breathe-.16*hit, 0]);
      pose(mask, [-.05*breathe-.117*prep+.12*follow+.09*guard-.089*fall, .18*jolt, 0]);
      for (const { palp, claw, s } of palps) {
        pose(palp, [s*.19*breathe-.47*prep-.76*strike+.16*guard-.34*fall,s*(.23*hit+.45*rear),0]);
        pose(claw, [-.123*breathe-.4*prep-.64*strike+.17*follow-.43*fall,s*(.47*prep-.16*strike),0]);
      }
      for (const { foot, s, i } of limbs) {
        const side = i%2 ? -s : s, a = phase - i*.18;
        const lift = walk*Math.max(0,side*Math.sin(a))**2;
        const reach = i === 0 ? 1 : i === 1 ? .46 : 0;
        const curl = i === 3 ? 0 : fall;
        plant(foot, [-.142*dodge+s*(.026*lift+.062*rear*reach-.083*guard-.14*curl),
          .094*lift+reach*(.138*prep+.29*rear+.058*lunge)+.127*curl,
          -.122*walk*side*Math.cos(a)+reach*(.215*strike-.074*prep)+.086*strike-.054*hit+(i-1.5)*.081*fall],
        [-.76*reach*strike+.48*curl,s*.13*dodge,-s*.69*curl]);
      }
    }, .54);
}
