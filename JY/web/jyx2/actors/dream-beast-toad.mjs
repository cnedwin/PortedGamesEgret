import { sculpt, blend, row, ink, gold, ivory, wine } from './dream-beast-sculpt.mjs';
import { sides, add, mix, smooth } from './dream-beast-rig.mjs';

const red = 0xc32b21, glaze = 0xf15627, rust = 0x8c2326, plum = 0x531d30;
const peach = 0xff9c50, honey = 0xe6a65b, biscuit = 0xfbe2a0;

export function toad() {
  const { bone, tube, loft, oval, eye, lock, scales, finish } = sculpt('Vermilion toad');
  const pelvis = bone('urostyle', [0,.138,-.129]);
  const trunk = bone('dorsum', [0,.172,-.057], pelvis);
  const head = bone('cranium', [0,.282,.047], trunk);
  const throat = bone('vocalSac', [0,.214,.121], trunk);
  const jaw = bone('mandible', [0,.263,.112], head);
  const tongue = bone('lingua', [0,.272,.258], jaw);
  const tip = bone('pad', [0,.275,.316], tongue);
  const limbs = [];

  const skin = [pelvis,pelvis,blend(pelvis,trunk,.42),trunk,trunk,blend(trunk,head,.33),head,head];
  const back = loft(i => skin[i], (i,x,y) => y < -.34 ? honey : y < 0 ? rust : i%2 ? red : 0xdd3923, [
    [0,.135,-.262,0], [0,.145,-.224,.109,.086], [0,.173,-.158,.161,.13],
    [0,.192,-.08,.19,.154], [0,.206,.006,.202,.167], [0,.24,.063,.193,.153],
    [0,.258,.123,.176,.141], [0,.274,.198,0],
  ], 16);
  for (let i = 1; i < 6; i++) {
    const f = back[i];
    for (let j = -3; j <= 3; j++) {
      const theta = Math.PI/2 + j*.4, r = .018+.008*Math.sin(34*i+14*Math.abs(j));
      const x = f.a*Math.cos(theta), y = f.b*Math.sin(theta);
      const center = add(f.p,[.974*x,.974*y,0]);
      oval(f.w, (k,a,b) => b > .6 ? peach : b > 0 ? glaze : rust, center, [r,r*.94,r*1.25], 8);
      if (j%2 === 0) scales(f,theta,r*1.76,r*2.07,r*.45,red,plum);
    }
  }
  const sac = [throat,throat,throat,blend(throat,jaw,.19),blend(throat,jaw,.54),jaw];
  tube(i => sac[i], row(honey,biscuit,ivory,biscuit,peach,rust), [
    [0,.06,.035,0], [0,.113,.084,.119,.094], [0,.157,.132,.16,.128],
    [0,.21,.154,.175,.121], [0,.25,.181,.163,.109], [0,.264,.186,0],
  ], 16);
  for (let i = 0; i < 3; i++) {
    const y = .101+.046*i, z = [.193,.249,.27][i];
    tube(blend(throat,jaw,i*.14), row(honey,honey,biscuit,honey,honey), [
      [-.125,y+.043,z-.072,0], [-.087,y+.012,z-.025,.008],
      [0,y,z,.008], [.087,y+.012,z-.025,.008], [.125,y+.043,z-.072,0],
    ], 7, [0,1,0]);
  }

  loft(head, (i,x,y) => y < -.49 ? plum : y < 0 ? glaze : red, [
    [0,.322,-.013,0], [0,.318,.079,.187,.092], [0,.307,.142,.205,.1],
    [0,.309,.204,.186,.086], [0,.313,.256,.148,.061],
    [0,.312,.298,.079,.04], [0,.305,.317,0],
  ], 16, .8);
  oval(jaw, wine, [0,.252,.197], [.178,.04,.105], 14, [-.12,0,0]);
  oval(head, plum, [0,.282,.218], [.157,.036,.094], 14);
  oval(jaw, honey, [0,.265,.294], [.046,.022,.021], 10);
  oval(head, glaze, [0,.296,.308], [.034,.014,.015], 10);
  for (const s of sides) {
    const x = a => s*a;
    const crest = bone('crest.'+s, [x(.106),.397,.17], head);
    const whisker = bone('filament.'+s, [x(.174),.335,.085], head);
    // The interrupted gold lip turns down toward the corners of the gape.
    tube(jaw, row(rust,glaze,honey,biscuit,honey), [[x(.177),.249,.085,0],[x(.178),.237,.154,.023],
      [x(.147),.241,.222,.021],[x(.078),.258,.278,.021],[0,.265,.293,.021]]);
    tube(head, row(rust,red,glaze,peach,glaze), [[x(.178),.269,.107,0],[x(.185),.265,.163,.017],
      [x(.136),.275,.248,.017],[x(.081),.291,.29,.015],[0,.296,.309,.013]]);
    oval(head, rust, [x(.114),.375,.172], [.085,.092,.081], 12);
    oval(head, glaze, [x(.116),.395,.184], [.074,.075,.074], 12);
    eye(head, [x(.137),.398,.229], .049, x(.51), -.24, 0xffc033, .25);
    tube(head, row(rust,red,glaze,gold,red), [[x(.16),.354,.064,0],[x(.127),.433,.14,.032],
      [x(.133),.455,.195,.023],[x(.127),.453,.234,.011],[x(.067),.395,.274,0]]);
    oval(head, rust, [x(.062),.34,.285], [.026,.021,.019], 8);
    oval(head, ink, [x(.06),.352,.295], [.013,.01,.011], 8);

    // Swept soft horns from the portrait. Two independent roots carry the
    // crown and the longer cheek filaments through the landing.
    tube(i => i === 0 ? blend(head,crest,.5) : crest, row(rust,red,glaze,red,peach,red), [
      [x(.091),.407,.199,.027], [x(.106),.448,.127,.023], [x(.147),.469,.063,.016],
      [x(.161),.505,.01,.011], [x(.196),.516,-.053,.006], [x(.237),.49,-.089,0],
    ]);
    tube(whisker, row(rust,glaze,red,glaze,rust), [
      [x(.144),.351,.149,.022], [x(.191),.374,.079,.018], [x(.216),.412,.021,.012],
      [x(.25),.42,-.052,.007], [x(.289),.395,-.089,0],
    ]);
    lock(whisker, red, [x(.145),.301,.142], [x(.211),.337,.049], [x(.242),.356,-.066], .023);
    for (let i = 0; i < 4; i++) {
      oval(head, i%2 ? glaze : peach, [x(.192-i*.009),.297+i*.016,.174+i*.016], [.012,.012,.013], 8);
    }
    const arm = bone('humerus.'+s, [x(.146),.209,.083], trunk);
    const elbow = bone('radius.'+s, [x(.242),.13,.032], arm);
    const hand = bone('carpus.'+s, [x(.219),.035,.148], elbow);
    const thigh = bone('femur.'+s, [x(.117),.141,-.137], pelvis);
    const knee = bone('tibiofibula.'+s, [x(.234),.127,.002], thigh);
    const heel = bone('tarsus.'+s, [x(.208),.039,-.205], knee);
    limbs.push({ s, hand, heel, crest, whisker });
    for (const [a,b,c,front] of [[arm,elbow,hand,true],[thigh,knee,heel,false]]) {
      const r = front ? .051 : .084;
      tube(i => [blend(a.parent,a,.33),a,a,blend(a,b,.5),b,b,blend(b,c,.49)][i],
        row(plum,red,glaze,rust,red,glaze,rust), [
          [...a.p,r*.71], [...mix(a.p,b.p,.37),r*1.13], [...mix(a.p,b.p,.72),r],
          [...b.p,r*.75], [...mix(b.p,c.p,.32),r*.79], [...mix(b.p,c.p,.78),r*.55], [...c.p,r*.33],
        ], 10, [0,1,0]);
      if (!front) oval(a, (k,u,v) => v > .4 ? glaze : v > -.35 ? red : rust,
        mix(a.p,b.p,.51), [.105,.103,.151], 12, [0,s*.42,0]);
      for (let j = 0; j < 6; j++) {
        const d = (j-2.5)*.025;
        const p = front ? add(mix(a.p,b.p,.68), [x(.041-Math.abs(d)*.42),d*.62,.02])
          : add(mix(a.p,b.p,.51), [x(.054+.38*d),.082-3.1*d*d,d*1.32]);
        oval(a, j%2 ? peach : glaze, p, [.014,.013,.014], 7);
      }
      oval(c, red, c.p, [.051,.031,.053], 10);
      for (let j = 0; j < 4; j++) {
        const u = j-1.5;
        const toe = add(c.p,[x(u*.043+.011),.015-c.p[1],(.119-.019*Math.abs(u))*(front ? 1 : -1)]);
        tube(c, row(red,glaze,honey), [[...add(c.p,[x(u*.018),0,0]),.016],
          [...add(mix(c.p,toe,.57),[0,-.006,0]),.011],[...toe,.008]], 7);
        oval(c, j%2 ? peach : honey, toe, [.016,.015,.018], 8);
      }
    }
  }

  tube(i => i > 1 ? blend(tongue,tip,.78) : tongue, row(wine,0xc72b44,0xff6765,0xff8c78),
    [[0,.275,.209,.028,.012],[0,.273,.276,.018,.009],[0,.275,.311,.019,.011],[0,.277,.322,0]]);
  oval(tip, 0xe94e52, [0,.275,.313], [.026,.016,.012]);

  return finish({ idle: 29/30, walk: 1.3, attack: 14/15, hit: 19/30, dodge: .56, guard: .85, defeat: .91 },
    ({ phase, t, wave, breathe, walk, prep, strike, follow, hit, jolt, dodge, guard, fall, drop }, pose, plant) => {
      const crouch = walk * (smooth(t/.12)*(1-smooth((t-.12)/.16))+smooth((t-.63)/.15)*(1-smooth((t-.78)/.22)));
      const leap = walk * Math.sin(Math.PI*smooth((t-.12)/.66));
      const lift = .161*leap + .073*dodge;
      const low = .032*crouch + .031*prep + .027*guard + .033*fall;
      pose(pelvis, [-.097*leap+.05*hit, .17*dodge, .11*hit], [-.124*dodge,
        lift-low+.004*breathe, .084*strike-.032*hit+.035*leap]);
      pose(trunk, [-.034*breathe-.09*prep+.084*strike-.16*hit+.094*fall,
        .034*breathe-.13*jolt, .094*dodge]);
      pose(head, [-.036*breathe-.16*prep-.29*strike+.15*follow-.162*jolt+.115*fall, .08*guard, -.08*hit]);
      const air = .101*breathe+.24*prep-.13*strike+.18*guard-.2*fall;
      pose(throat, [.064*wave,0,0], [0,.014*air,.038*air], [1+air*.55,1+air*.28,1+air]);
      pose(jaw, [.014*breathe+.24*prep+.41*strike+.12*hit-.024*guard,0,0]);
      const snap = tongueExtension(t, strike);
      pose(tongue, [-.27*strike,0,0], [0,0,-.027*(1-snap)], [1-.39*snap,1-.16*snap,1+4.21*snap]);
      pose(tip, [.032*wave,0,0]);
      for (const { s, hand, heel, crest, whisker } of limbs) {
        pose(crest, [.093*breathe-.21*leap+.31*follow-.42*jolt+.224*drop,s*.079*wave,0]);
        pose(whisker, [.124*wave-.24*prep+.21*follow+.24*leap,s*.152*hit,s*.11*breathe]);
        plant(hand, [-.117*dodge+s*(.032*guard+.047*fall), lift+.03*leap+.016*strike,
          .053*leap+.044*strike-.011*crouch], [-.16*leap,s*.08*crouch,0]);
        plant(heel, [-.123*dodge+s*.025*fall,lift*.78, -.061*leap+.016*strike], [.18*leap,0,0]);
      }
    }, .39);
}

// The tip shoots out after the mouth opens and retracts before the jaw shuts.
function tongueExtension(t, strike) {
  return strike * smooth((t-.33)/.13) * (1-smooth((t-.46)/.19));
}
