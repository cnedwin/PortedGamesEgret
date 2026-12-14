import { sculpt, blend, row, ink, ivory, wine } from './dream-beast-sculpt.mjs';
import { sides, add, mix } from './dream-beast-rig.mjs';

const olive = 0x808449, ochre = 0xb79b52, straw = 0xeac47b, basalt = 0x32453b, reed = 0x596833;

export function crocodile() {
  const { bone, tube, loft, oval, plate, scales, eye, finish } = sculpt('Crocodile');
  const hips = bone('sacrum', [0,.23,-.32]);
  const back = bone('loins', [0,.25,-.22], hips);
  const chest = bone('ribs', [0,.27,.04], back);
  const neck = bone('nape', [0,.285,.285], chest);
  const head = bone('cranium', [0,.295,.405], neck);
  const jaw = bone('dentary', [0,.29,.474], head);

  const tailPath = [
    [0,.222,-.35,.214,.159], [0,.21,-.49,.18,.155], [-.015,.19,-.64,.143,.136],
    [-.047,.17,-.78,.12,.12], [-.104,.148,-.898,.097,.111], [-.185,.126,-1,.078,.098],
    [-.29,.109,-1.071,.062,.085], [-.407,.09,-1.114,.043,.072],
    [-.525,.072,-1.121,.028,.05], [-.641,.053,-1.102,.014,.028], [-.737,.048,-1.049,0],
  ];
  const tail = [hips];
  for (let i = 1; i < tailPath.length - 1; i++) tail.push(bone('caudal.' + i, tailPath[i - 1].slice(0, 3), tail[i - 1]));
  const tailRings = tube(i => i === 0 ? hips : i === tail.length ? tail.at(-1) : blend(tail[i - 1], tail[i], .8),
    (i, x, y) => y < -.44 ? straw : i % 3 === 0 ? basalt : reed, tailPath, 12, [-1,0,0]);
  for (const [i, frame] of tailRings.slice(0, -1).entries()) {
    const { p, a, b, w } = frame;
    for (const s of sides) scales(frame, Math.PI / 2 + s * .78, a * .56, .088, .025, i % 3 ? olive : ochre);
    for (const s of i < 5 ? sides : [0]) {
      const h = .087 - i * .006, x = s * a * (.51 - i * .05);
      const origin = add(p, [x, b * .79, 0]);
      tube(w, row(basalt, olive, straw), [
        [...origin, .27 * h, .85 * h], [...add(origin, [-.009,h * .81,-.018]),.19 * h,.62 * h],
        [...add(origin, [-.03,h * 1.27,-.057]),0],
      ], 6);
    }
  }

  const bodySkin = [hips, hips, blend(hips,back,.5), back, blend(back,chest,.46), chest,
    chest, blend(chest,neck,.54), neck, blend(neck,head,.55), head];
  const torso = loft(i => bodySkin[i], (i,x,y) => y < -.4 ? straw : y < 0 ? ochre : i % 2 ? olive : reed, [
    [0,.218,-.511,0], [0,.225,-.413,.203,.154], [0,.235,-.314,.246,.175],
    [0,.238,-.208,.278,.187], [0,.245,-.09,.299,.203], [0,.255,.031,.294,.211],
    [0,.269,.147,.262,.201], [0,.278,.246,.24,.187], [0,.287,.341,.214,.17],
    [0,.292,.432,.189,.143], [0,.287,.537,0],
  ], 16);
  for (const [i, f] of torso.entries()) {
    if (!i || i > 9) continue;
    for (let j = -4; j <= 4; j++) {
      const main = Math.abs(j) === 1 || Math.abs(j) === 2;
      scales(f, Math.PI / 2 + j * .37, f.a * .22, .082, main ? .062 : .025,
        main ? (j % 2 ? olive : reed) : (i + j) % 2 ? ochre : olive, basalt);
    }
    for (const s of sides) {
      const u = [s * f.a * .4, f.b * .87, 0];
      const p = add(f.p, u);
      tube(f.w, row(basalt, reed, ochre), [
        [...p,.039,.078], [...add(p, [s*.01,.048,-.013]),.026,.05], [...add(p,[s*.018,.085,-.066]),0],
      ], 6);
    }
  }

  // Broad cranial table, pinched maxilla and flared, upturned nose.
  const snout = loft(head, (i,x,y) => y < -.65 ? wine : y < -.09 ? straw : y < .42 ? ochre : olive, [
    [0,.326,.32,0], [0,.328,.412,.193,.13], [0,.356,.515,.217,.137],
    [0,.368,.624,.19,.113], [0,.361,.733,.153,.082], [0,.362,.849,.131,.073],
    [0,.366,.944,.143,.078], [0,.373,1.015,.148,.083], [0,.366,1.069,.108,.067], [0,.355,1.096,0],
  ], 16, .66);
  for (let i = 2; i < 8; i++) {
    scales(snout[i], Math.PI / 2, .066, .084, .016, i % 2 ? reed : olive);
    for (const s of sides) scales(snout[i], Math.PI / 2 + s * .73, .059, .074, .027, ochre);
  }
  loft(jaw, (i,x,y) => y > .55 ? wine : y > 0 ? ochre : straw, [
    [0,.242,.352,0], [0,.219,.465,.188,.085], [0,.207,.581,.198,.094],
    [0,.201,.727,.149,.072], [0,.205,.88,.117,.051], [0,.219,1,.13,.05],
    [0,.222,1.049,.1,.042], [0,.23,1.078,0],
  ], 16, .7);
  oval(jaw, 0x953740, [0,.263,.77], [.112,.024,.276], 14, [.056,0,0]);
  tube(jaw, wine, [[0,.299,.557,.005], [0,.287,.806,.005], [0,.261,.996,0]], 5);
  for (const s of sides) {
    const x = a => s * a;
    oval(head, reed, [x(.136),.44,.554], [.092,.096,.125], 12);
    eye(head, [x(.165),.462,.626], .044, s * .8, -.21, 0xfbb532, .165);
    tube(head, row(reed, basalt, olive, ochre, reed), [
      [x(.093),.446,.364,0], [x(.129),.51,.5,.042], [x(.158),.508,.577,.033],
      [x(.155),.49,.641,.023], [x(.105),.426,.739,0],
    ]);
    oval(head, ochre, [x(.079),.438,1.005], [.053,.042,.058], 10);
    oval(head, ink, [x(.081),.467,1.025], [.026,.017,.029], 8, [.51,0,0]);
    for (let i = 0; i < 9; i++) {
      const z = .577 + i * .054;
      const w = [.184,.174,.16,.144,.132,.12,.121,.128,.114][i], r = i % 3 === 2 ? .021 : .014;
      const h = r * 3.7;
      const y = .292 + .012 * Math.cos(1.7 * i);
      tube(head, row(ochre, ivory, ivory), [
        [x(w),y+.029,z,r], [x(w),y,z,r*.91], [x(w-.009),y-h*.83,z-.012,0],
      ], 7);
      tube(jaw, row(ochre, ivory, ivory), [
        [x(w-.007),.218,z+.028,r], [x(w-.009),.245,z+.028,r*.84], [x(w-.014),.252+h*.71,z+.021,0],
      ], 7);
      plate(head, olive, [x(w+.009),.369,z], [0,0,-s*.028], [0,.039,0], .014);
    }
  }

  const legs = [];
  for (const s of sides) for (const front of [true, false]) {
    const dir = front ? 1 : -1, label = (front ? 'fore' : 'hind') + s;
    const hip = bone(label + '.upper', [s*.183,.243,dir*.26], front ? chest : hips);
    const knee = bone(label + '.bend', [s*.415,.155,dir*.115], hip);
    const foot = bone(label + '.foot', [s*.442,.054,dir*.298], knee);
    legs.push({ foot, s, dir });
    const a = hip.p, b = knee.p, c = foot.p, radius = front ? .088 : .11;
    tube(i => [blend(hip.parent,hip,.45),hip,hip,blend(hip,knee,.5),knee,knee,blend(knee,foot,.7)][i],
      row(basalt, olive, reed, olive, ochre, reed, basalt), [
        [...a,radius], [...mix(a,b,.43),radius*1.11], [...mix(a,b,.8),radius*.91], [...b,radius*.76],
        [...mix(b,c,.3),.068], [...mix(b,c,.7),.056], [...c,.04],
      ], 10, [0,1,0]);
    oval(foot, olive, c, [.079,.054,.083], 12);
    for (let i = -1; i <= 2; i++) {
      const toe = add(c,[s*(i*.037+.01),-.033,.12-.015*Math.abs(i)]);
      tube(foot, row(reed, ochre, ivory), [
        [...add(c,[s*i*.019,-.012,.007]),.028], [...toe,.021], [...add(toe,[s*.014,-.016,.046]),0],
      ], 7);
    }
  }

  return finish({ idle: 1.45, walk: .66, attack: .48, hit: .68, dodge: .6, guard: .94, defeat: .93 },
    ({ phase, wave, walk, breathe, prep, strike, follow, hit, jolt, dodge, guard, fall, drop }, pose, plant) => {
      const twist = .093 * walk * wave + .019 * breathe;
      const low = .036 * guard + .038 * fall + .029 * prep + .016 * follow;
      pose(hips, [0,-twist + .13*dodge,0], [.033*walk*wave-.12*dodge,
        .009*breathe + .016*walk*(1-Math.cos(phase*2)) - low, .127*strike - .018*follow - .058*hit - .05*prep]);
      pose(back, [-.039*strike, twist*1.48-.22*dodge+.12*jolt, .13*fall]);
      pose(chest, [-.08*hit, twist - .12*jolt, .053*hit + .04*drop]);
      pose(neck, [-.16*prep-.12*hit+.04*follow+.022*fall, -.64*twist+.26*hit-.13*dodge-.44*fall, .08*fall]);
      pose(head, [-.26*prep-.04*strike-.088*hit+.057*follow+.013*breathe,
        -.7*twist-.19*hit+.22*dodge, .14*prep-.07*strike-.12*jolt]);
      pose(jaw, [.036+.027*breathe+.66*prep-.027*strike+.12*follow+.21*hit+.06*guard+.07*fall,0,0]);
      for (let i = 1; i < tail.length; i++) {
        const sway = Math.sin(phase - i*.49);
        pose(tail[i], [i === 1 ? low : 0, (.019 * breathe + .044 * walk * sway) - .05 * hit + .046 * follow - .04 * dodge + .09*fall, 0]);
      }
      for (const { foot, s, dir } of legs) {
        const step = wave * s * dir, lift = Math.max(0, step) ** 2 * walk;
        plant(foot, [-.093*dodge+s*(.016*lift+.045*fall), .078*lift,
          -.108*walk*Math.cos(phase)*s*dir + .05*strike], [0,s*.16*lift,0]);
      }
    }, .51);
}
