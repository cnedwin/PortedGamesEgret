import { along, crown, limb, turn } from './river-wild-form.mjs';

const root = 0x463c37, bark = 0x74503d, knot = 0x946844, twig = 0xab8258;
const laurel = [0x203e39,0x395e47,0x708657,0xaaa968];
const rain = [0x1f3836,0x315b51,0x54816e,0x869b73];
const willow = [0x35483a,0x566d40,0x8e9c58,0xc7ba71];
const copper = [0x593a33,0x954834,0xc87942,0xe6a859];
const maple = [0x522e31,0x933632,0xc34c35,0xe18247];
const russet = [0x443534,0x7e4032,0xaf5438,0xd58046];
const needles = [0x1c3534,0x254942,0x486b57,0x81936a];
const frost = [0x273f46,0x47615e,0xa8c1c8,0xf1f1e4];
const powder = [0x2b4847,0x52736e,0xc5d5d6,0xfff6e6];

// The last node grows into the belly of the leaf mass. Leave a window of
// light between adjacent limbs, especially on the lower side of the trunk.
function spray(b, base, elbow, tip, width, depth, height, yaw, lobes, colors, seed, snow) {
  if (base) limb(b,[[...base,.041,bark],[...elbow,.028,knot],[...tip,0,twig]]);
  crown(b,tip,width,depth,height,yaw,lobes,colors,seed,snow);
}

export function broad(b) {
  const fork = [.055,.52,.045], crook = [-.045,.86,.056], leader = [.08,1.42,.015];
  limb(b,[[0,0,0,.115,root],[-.052,.17,.021,.078,bark],[...fork,.072,knot],
    [...crook,.059,bark],[.093,1.13,-.06,.04,knot],[...leader,0,twig]],4);
  spray(b,fork,[-.26,.78,.15],[-.61,.98,.26],.52,.41,.266,2.91,5,rain,3);
  spray(b,fork,[.36,.83,.22],[.55,.97,.38],.56,.37,.25,.54,5,laurel,4);
  spray(b,crook,[-.285,.92,-.31],[-.36,1.09,-.53],.57,.41,.32,-2.87,4,rain,6);
  spray(b,crook,[.014,1.06,.39],[-.05,1.23,.624],.47,.39,.251,2.63,4,willow,9);
  spray(b,crook,[.28,1.14,-.36],[.422,1.26,-.46],.54,.43,.26,-.83,5,laurel,7);
  crown(b,leader,.673,.608,.307,-.41,6,laurel,2);
}

export function slim(b) {
  const heel = [-.12,.47,-.04], fork = [-.03,.81,-.1];
  const crook = [.154,1.18,-.16], leader = [-.132,1.846,.1];
  limb(b,[[0,0,0,.106,root],[-.03,.19,.03,.073,knot],[...heel,.066,bark],
    [...fork,.053,knot],[...crook,.045,bark],[.048,1.54,-.062,.032,knot],[...leader,0,twig]],4);
  spray(b,heel,[-.49,.72,-.24],[-.664,.968,-.37],.43,.26,.225,-2.62,4,rain,11);
  spray(b,fork,[.27,.994,.24],[.556,1.06,.408],.49,.286,.24,.39,4,russet,2);
  spray(b,fork,[-.24,1.217,.352],[-.405,1.29,.57],.53,.32,.28,2.36,4,copper,4);
  spray(b,crook,[.386,1.29,-.45],[.527,1.479,-.56],.5,.38,.256,-.56,5,maple,5);
  spray(b,crook,[-.234,1.43,-.297],[-.397,1.56,-.43],.427,.34,.234,-2.46,4,russet,8);
  crown(b,leader,.53,.48,.288,.85,6,maple,7);
}

export function pine(b, snow) {
  const bend = [.22,.64,.095], fork = [.135,1.043,.26];
  const crook = [.388,1.483,.138], knee = [.311,1.936,-.058];
  const leader = snow ? [.312,2.4,-.286] : [.524,2.476,-.23];
  limb(b,[[0,0,0,.128,root],[.12,.24,.039,.094,bark],[...bend,.084,knot],
    [...fork,.073,bark],[...crook,.058,knot],[...knee,.048,bark],
    [.45,2.229,-.102,.029,knot],[...leader,0,twig]],4);
  // Alternate the direction and reach of the boughs. Loaded limbs sag
  // below the fork before their ends turn up through the snow.
  function bough(base, elbow, tip, w,d,h,angle,lobes,color,seed) {
    if (snow) {
      elbow[1] -= .18;
      tip[1] -= .104;
      tip[2] += .067*Math.sin(seed);
    }
    spray(b,base,elbow,tip,w,d,h,angle,lobes,snow ? (seed%2 ? frost : powder) : color,seed,snow);
  }
  bough(bend,[.025,.879,.63],[-.123,.936,.917],.562,.376,.203,2.06,4,needles,5);
  bough(fork,[.601,1.125,.361],[.807,1.294,.502],.565,.41,.207,.21,4,rain,4);
  bough(fork,[-.283,1.29,-.115],[-.374,1.513,-.346],.593,.366,.233,-2.58,4,needles,3);
  bough(crook,[.231,1.692,.597],[.066,1.805,.654],.585,.37,.186,2.86,4,rain,7);
  bough(knee,[.559,1.958,-.488],[.67,2.076,-.587],.514,.388,.23,-.724,4,needles,8);
  crown(b,leader,.742,.613,.267,snow ? -2.7 : -.09,6,snow ? powder : rain,6,snow);
}

export function bare(b) {
  const a = [-.062,.41,-.052], c = [.112,.773,-.099], e = [.033,1.021,.002];
  const f = [.23,1.304,.064], g = [.292,1.59,-.017];
  limb(b,[[0,0,0,.097,root],[.044,.186,.017,.069,bark],[...a,.063,knot],
    [...c,.048,bark],[...e,.042,knot],[...f,.029,bark],[...g,.016,twig],
    [.456,1.74,-.041,0,twig]],5);
  function fork(radius,...path) {
    limb(b,path.map((p,i) => [...p,radius*(1-i/(path.length-1)),i ? i === 1 ? knot : twig : bark]));
  }
  const west = [-.29,.772,.042], spur = [-.471,.895,.092], end = [-.494,1.18,.149];
  fork(.048,a,west,spur,end,[-.602,1.41,.202]);
  fork(.024,spur,[-.603,.948,.023],[-.721,1.104,.009]);
  fork(.016,end,[-.416,1.323,.141],[-.438,1.488,.171]);
  fork(.029,west,[-.251,1.043,-.119],[-.303,1.18,-.148],[-.262,1.312,-.231]);
  const east = [.38,.894,-.242], branch = [.563,1.113,-.292];
  fork(.036,c,east,branch,[.582,1.328,-.278],[.662,1.387,-.24]);
  fork(.019,east,[.474,.961,-.125],[.581,1.014,.06]);
  fork(.017,branch,[.661,1.14,-.372],[.749,1.222,-.342]);
  const hook = [-.123,1.286,.078], endHook = [-.067,1.489,.106];
  fork(.033,e,hook,endHook,[-.179,1.627,.091],[-.206,1.751,.14]);
  fork(.021,hook,[-.282,1.377,.133],[-.361,1.495,.131]);
  fork(.014,endHook,[.012,1.624,.161],[.007,1.697,.142]);
  fork(.024,f,[.428,1.39,.168],[.512,1.565,.204],[.61,1.602,.195]);
  fork(.016,g,[.241,1.687,-.136],[.278,1.845,-.254]);
}

// The frond has a continuous arched keel. Each leaflet shares the keel but
// peels independently at its outer edge, leaving tapered slits against sky.
function frond(b, base, angle, reach, arc, fall, young) {
  const dir = [Math.cos(angle),0,Math.sin(angle)], side = [-dir[2],0,dir[0]];
  const curve = t => along(along(base,dir,t*reach),[0,1,0],arc*t*(2-t)-fall*t*t);
  const mid = [], steps = [0,.21,.43,.655,.847,1];
  const rib = young ? 0xabb562 : 0x879655, tip = young ? 0xc5b565 : 0x758249;
  const edge = young ? 0x639048 : 0x35644c;
  for (const t of steps) mid.push(b.vertex(curve(t),t === 0 ? 0x536235 : t === 1 ? tip : rib));
  for (const sign of [-1,1]) {
    function face(a,c,d) {
      if (sign > 0) b.triangle(a,c,d);
      else b.triangle(a,d,c);
    }
    function feather(t,w,lag) {
      const p = along(curve(t),side,sign*w*reach);
      p[1] -= w*(.32+.11*sign);
      return b.vertex(along(p,dir,lag*reach),edge,.78+.39*t);
    }
    let prev = feather(.21,.094,.087);
    face(mid[0],prev,mid[1]);
    for (let i=1; i<4; i++) {
      const next = feather(steps[i+1],[0,.167,.142,.077][i],.09);
      face(mid[i],prev,next);
      face(mid[i],next,mid[i+1]);
      prev = feather(steps[i+1],.094-.012*i,.123);
    }
    face(mid[4],prev,mid[5]);
  }
}

export function palm(b) {
  const head = [.078,1.709,-.032];
  limb(b,[[0,0,0,.109,root],[-.057,.234,.027,.077,knot],[-.122,.68,.073,.06,bark],
    [-.118,1.023,.065,.058,0xa67a52],[-.052,1.366,.031,.051,bark],
    [.024,1.567,-.013,.062,knot],[...head,.095,0x5a6635],
    [.086,1.812,-.024,0,0xb19a4d]],6);
  for (let i=0; i<10; i++) {
    const high = i >= 6;
    const reach = (high ? .496 : .758)+.071*Math.sin(2*i);
    const arc = (high ? .576 : .313)+.075*Math.sin(3*i);
    const fall = (high ? .223 : .628)+.103*Math.cos(4*i);
    const angle = (high ? .37+i*turn/4 : i*turn/6)+.094*Math.sin(4.3*i);
    frond(b,head,angle,reach,arc,fall,high);
  }
}
