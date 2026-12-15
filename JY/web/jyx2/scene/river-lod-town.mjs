import { ink, tile, celadon, shade, wood, red, bronze, gold, rock, stone, chalk, signs } from './river-town-craft.mjs';

// Four swept eaves meet a horizontal ridge. Each face winds outwards: the
// western and northern pitches receive the same low sun as the near roof.
function roof(b, far, base, rise, width, depth, peak, lift, trim) {
  const n = far ? 2 : 4;
  for (const side of signs) {
    const eave = t => [width*t, base+lift*t*t, side*depth];
    const hip = t => [peak*t, base+rise, 0];
    for (let i = 0; i < n; i++) {
      const u = side*(2*i/n-1), v = u+side*2/n;
      const a = eave(u), c = eave(v);
      if (far) b.face(a,c,hip(v),hip(u),0x63767e,tile);
      else {
        const fall = t => [(.55*width+.45*peak)*t,base+.31*rise+.42*lift*t*t,side*depth*.55];
        b.face(a,c,fall(v),fall(u),celadon,tile);
        b.face(fall(u),fall(v),hip(v),hip(u),tile,ink);
        b.face([a[0],a[1]-.043,a[2]],[c[0],c[1]-.043,c[2]],c,a,ink,trim);
      }
    }
    b.face([side*width,base+lift,side*depth],[side*width,base,0],hip(side),null,tile,ink);
    b.face([side*width,base,0],[side*width,base+lift,-side*depth],hip(side),null,tile,ink);
  }
  if (!far) b.box(0,base+rise-.013,0,2*peak+.138,.056,.06,tile,trim);
}

function hall(b, name, far) {
  const temple = name === 'pavilion', manor = name === 'house-white';
  const trim = temple ? 0xd2a15b : celadon;
  const eave = manor ? 1.04 : temple ? .86 : .754;
  const wall = manor ? 0xe9e6d8 : temple ? 0x8d3526 : 0x9f3825;
  b.box(0,0,0,1.76,.148,1.40,rock,stone);
  b.box(0,.142,0,1.52,eave-.14,1.19,manor ? 0xbbb9a7 : 0x75473a,wall);
  const roofY = manor ? eave : temple ? 1.31 : 1.442;
  if (manor) {
    roof(b,far,roofY,.52,.88,.798,.82,.114,trim);
    for (const s of signs) {
      b.box(s*.806,.14,0,.142,1.19,1.342,chalk,wall);
      b.box(s*.806,1.33,0,.14,.314,.59,wall,wall);
      b.box(s*.806,1.644,0,.172,.092,.68,ink,tile);
      if (!far) for (const q of signs) {
        b.box(s*.806,1.33,q*.396,.144,.172,.26,wall,chalk);
        b.box(s*.806,1.502,q*.396,.17,.041,.28,tile,ink);
      }
    }
    b.box(0,.78,.719,.974,.13,.335,shade,tile);
  } else {
    roof(b,far,eave,temple ? .19 : .13,1,.79,.55,temple ? .18 : .09,trim);
    b.box(0,eave,0,1.218,roofY-eave,.888,0x985238,wall);
    roof(b,far,roofY,temple ? .47 : .43,temple ? .858 : 1,temple ? .681 : .79,temple ? .389 : .66,temple ? .194 : .123,trim);
    if (temple) b.lathe(far ? 4 : 6, [[0,1.735,0,.121,.121,bronze],[0,1.931,0,.077,.077,gold],[0,2.195,0,0,0,gold]]);
    else b.face([-.713,.19,.947],[-.713,.26,.735],[-.713,1.14,.735],[-.713,1.14,.947],red,gold);
  }
  for (const s of signs) {
    const z = s*.598;
    b.box(0,eave-.102,z,1.60,.096,.108,shade,temple ? 0x29616a : wood);
    if (!far) {
      for (const k of signs) {
        b.box(k*.712,.14,s*.624,.068,eave-.14,.07,wood,manor ? wood : red);
        b.box(k*.487,.292,s*.601,.322,eave-.46,.032,wood,s > 0 ? 0xf1c488 : 0x8ba2a1);
        if (!manor) b.box(k*.38,eave+.182,s*.458,.273,temple ? .128 : .28,.05,wood,0xdfad75);
      }
    }
  }
  b.box(0,.14,.609,.55,eave-.26,.041,shade,wood);
  if (!far) {
    b.box(0,eave-.17,.682,.475,.119,.041,0x294749,bronze);
    b.box(0,0,.784,.686,.091,.211,rock,chalk);
  }
}

function tower(b, far) {
  b.lathe(6, [[0,0,0,.88,.88,rock],[0,.19,0,.89,.89,stone]],Math.PI/6);
  for (let level = 0; level < 3; level++) {
    const r = 1-level*.09, y = .19+level*.827;
    const wall = [[0,y,0,.601*r,.601*r,0x895136],[0,y+.62,0,.601*r,.601*r,0xc3875c]];
    b.lathe(6,wall,Math.PI/6);
    if (!far) {
      b.lathe(6,[[0,y+.014,0,.744*r,.744*r,wood],[0,y+.078,0,.708*r,.708*r,bronze]],Math.PI/6);
      b.lathe(6,[[0,y+.56,0,.73*r,.73*r,wood],[0,y+.637,0,.78*r,.78*r,0x33737a]],Math.PI/6);
    }
    const rim = [0,y+.695,0,r,r,0x627988], ridge = level === 2 ? [0,3.08,0,0,0,ink] : [0,y+.86,0,.4*r,.4*r,tile];
    b.lathe(6,far ? [rim,ridge] : [rim,[0,y+.755,0,.71*r,.71*r,celadon],ridge],Math.PI/6);
  }
  b.lathe(4,[[0,3,0,.119,.119,bronze],[0,3.43,0,0,0,gold]]);
}

function arch(b, far, bridge) {
  // The bridge's open span is along Z, the gate's through-door along X.
  const side = bridge ? .405 : .257;
  const p = (u,h,v) => bridge ? [v,h,-u] : [u,h,v];
  const n = far ? 5 : 10;
  const h = u => bridge ? .222+.343*(1-u*u) : 1.24;
  const w = bridge ? .61 : .42;
  for (let i = 0; i < n; i++) {
    const u = w*(i*2/n-1), v = w*((i+1)*2/n-1);
    const low = t => (bridge ? .059 : .596) + (bridge ? .31 : .393)*Math.sqrt(Math.max(0,1-(t/w)**2));
    for (const s of signs) {
      const a = s*u, c = s*v;
      b.face(p(a,low(a),s*side),p(c,low(c),s*side),p(c,h(c),s*side),p(a,h(a),s*side),rock,i%2 ? stone : chalk);
    }
    b.face(p(u,low(u),-side),p(v,low(v),-side),p(v,low(v),side),p(u,low(u),side),ink,rock);
    b.face(p(u,h(u),side),p(v,h(v),side),p(v,h(v),-side),p(u,h(u),-side),stone,chalk);
  }
  for (const s of signs) {
    if (bridge) b.box(0,0,s*(1+w)/2,.81,.287,1-w,rock,stone);
    else b.box(s*(1+w)/2,0,0,1-w,h(0),.515,rock,stone);
    if (!far && bridge) {
      for (const z of [-.88,0,.88]) b.box(s*.355,h(z)-.06,z,.092,.305,.092,stone,chalk);
      for (const q of signs) {
        b.face([s*.355,h(.9)+.13,q*.9],[s*.355,h(0)+.13,0],[s*.355,h(0)+.211,0],[s*.355,h(.9)+.211,q*.9],rock,chalk);
      }
    }
  }
  if (!bridge) {
    b.box(0,1.24,0,1.84,.107,.664,wood,red);
    roof(b,far,1.347,.277,1,.5,.673,.163,gold);
    b.face([-.867,.16,.44],[-.617,.14,.44],[-.617,.887,.44],[-.867,.887,.44],red,bronze);
  }
}

function boat(b, far) {
  const n = far ? 4 : 9;
  const beam = t => .18+.8*(1-Math.abs(t)**2.6);
  const rail = t => .67+.33*t*t;
  for (let i = 0; i < n; ++i) {
    const a = 2*i/n-1, c = 2*(i+1)/n-1;
    for (const s of signs) {
      const deck = t => [s*beam(t),rail(t),t];
      b.face([s*beam(a)*.68,0,a],[s*beam(c)*.68,0,c],deck(c),deck(a),shade,bronze);
      if (!far) b.face(deck(a),deck(c),[s*.83*beam(c),rail(c),c],[s*.83*beam(a),rail(a),a],bronze,gold);
    }
    b.face([-beam(a),.52,a],[-beam(c),.52,c],[beam(c),.52,c],[beam(a),.52,a],wood,bronze);
  }
}

export function buildDistantTown(b, name, far) {
  switch (name) {
    case 'house-white': case 'house-red': case 'pavilion': hall(b,name,far); break;
    case 'house': tower(b,far); break;
    case 'gate': case 'bridge': arch(b,far,name === 'bridge'); break;
    case 'boat': boat(b,far); break;
    case 'fence':
      b.box(0,0,0,2,.714,.154,rock,chalk);
      b.box(0,.714,0,2,.102,.226,ink,tile);
      if (!far) for (const s of signs) b.box(s*.947,0,0,.109,.84,.219,stone,chalk);
      break;
    case 'pond':
      b.lathe(far ? 8 : 14,[[0,0,0,1,.77,rock],[0,.11,0,.9,.71,stone],[0,.079,0,.796,.59,0x518085],[0,.079,0,0,0,0x377580]]);
      break;
    case 'terrace':
      if (far) b.box(0,0,0,2,1,2,rock,stone);
      else {
        b.box(0,0,0,1.94,.78,1.94,ink,rock);
        b.box(0,.78,0,2,.22,2,stone,0xb6b4a8);
      }
      break;
    default: return false;
  }
  return true;
}
