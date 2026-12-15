import { boatBuilder, buildHull } from './river-boat-geometry.mjs';

const cedar = 0x884929, lacquer = 0xa33f27, dark = 0x492c23, cord = 0x9f8256;
const gold = 0xe8b968, bronze = 0xb0783d, ink = 0x233338;
export const mastZ = .668;

function lantern(b,x,z) {
  // Spun brass end caps, ribbed warm paper and a short silk pendant.
  const profile = [
    [.426,.021,lacquer], [.49,.009,0xc34726], [.504,.045,bronze],
    [.523,.049,gold], [.557,.083,0xde5126], [.623,.088,0xffab46],
    [.68,.071,0xff8030], [.705,.05,0xe9652c], [.719,.066,bronze],
    [.746,.024,gold], [.785,.01,dark],
  ];
  b.patch(10,profile.length-1,(i,j) => {
    const [y,r,tone] = profile[j], angle = i*Math.PI/5;
    const radius = i%2 ? r : r*.96;
    return [[x+radius*Math.sin(angle),y,z+radius*Math.cos(angle)],tone,
      j >= 4 && j <= 7 ? -2 : -1];
  },false,true);
}

function cabin(b) {
  // Curved bamboo canopy with raised ends, stitched cloth and bent hoops.
  const start = -.37, end = .501;
  const arch = (u,v) => {
    const angle = 2.86*(u-.5), flare = (2*v-1)**4;
    return [(.525+.035*flare)*Math.sin(angle),
      .717+.30*Math.cos(angle)+.045*flare, start+(end-start)*v];
  };
  const tones = [0x293c41,0x385057,0x496464,0x375458,0x2b4145];
  b.patch(12,10,(i,j) => {
    const shade = Math.min(i,12-i);
    return [arch(i/12,j/10),shade <= 1 ? ink : tones[(j+(shade%2))%5]];
  },true);
  for (const v of [0,.2,.5,.8,1]) {
    const hoop = Array.from({length:13},(_,i) => arch(i/12,v));
    const rim = v === 0 || v === 1;
    b.spar(hoop,rim ? .023 : .014,rim ? bronze : 0x61716a,5);
    if (rim) {
      const z = hoop[0][2];
      b.beam([-.62,.785,z],[.62,.785,z],.032,lacquer,6,.032,true);
      for (let i=0;i<12;i++) {
        const a = hoop[i], c = hoop[i+1];
        b.face([a[0],.77,z],[c[0],.77,z],c,a,dark,i%2 ? cedar : bronze);
      }
      for (const side of [-1,1]) {
        const x = side*.43;
        b.face([0,.32,z],[x*.57,.32,z],[x*.57,.77,z],[0,.77,z],0x221d1a,0x503126);
        b.face([x*.57,.32,z],[x,.32,z],[x,.77,z],[x*.57,.77,z],cedar,dark);
        b.beam([x*.57,.32,z],[x*.57,.764,z],.018,bronze);
        if (!v) lantern(b,.605*side,z);
      }
    }
  }
  for (const side of [-1,1]) {
    const x = .43*side;
    const panel = (y,h,tone,top) => b.face([x,y,start],[x,y,end],[x,h,end],[x,h,start],tone,top);
    panel(.32,.48,dark,lacquer);
    panel(.48,.744,0xb57844,0xffda89);
    panel(.744,.79,cedar,dark);
    for (let k = 0; k <= 8; k++) {
      const z = start+(end-start)*k/8;
      const post = k%4 === 0;
      b.beam([x,post ? .32 : .48,z],[x,.782,z],post ? .034 : .013,post ? lacquer : dark);
    }
    for (const y of [.48,.674,.744]) b.beam([x,y,start],[x,y,end],y === .674 ? .011 : .022,cedar);
  }
}

export function hullGeometry() {
  const b = boatBuilder();
  const anchors = buildHull(b);
  cabin(b);
  b.beam([0,.32,mastZ],[0,2.987,mastZ],.058,cedar,9,.028);
  for (const [y,h,r,tone] of [[.32,.105,.095,dark],[.424,.043,.073,gold],
    [1.06,.083,.054,cord],[2.693,.063,.039,bronze],[2.98,.051,.046,gold]]) {
    b.beam([0,y,mastZ],[0,y+h,mastZ],r,tone,8,r*.92,true);
  }
  // Stays run to the chainplates, clear of the rider's deck.
  b.spar([[0,2.723,mastZ],[-.217,1.54,1.035],anchors.fore],.012,cord,4);
  b.spar([[0,2.69,mastZ],[-.392,1.49,.093],anchors.aft],.012,cord,4);
  return b.geometry();
}

// The yard fans upward towards the leech. Give each panel its own belly,
// returning exactly to the batten curve along every horizontal seam.
function cloth(u,v) {
  const arch = Math.sin(v*Math.PI), fullness = Math.sin(u*Math.PI);
  const aft = -.126-.044*arch, fore = 1.36+.092*arch-.465*v*v;
  const z = aft+(fore-aft)*u;
  const y = 1.244-.084*u + v*(1.518-.313*u)-.046*fullness;
  const x = .053+fullness*(.128+.041*arch+.036*Math.sin(v*6*Math.PI)**2);
  return [x,y,z];
}

export function rigGeometry() {
  const b = boatBuilder();
  const linen = [0xc59359,0xedc285,0xffe1aa,0xf4d096,0xd5a769];
  b.patch(10,24,(i,j) => {
    const u = i/10, v = j/24;
    const tone = i === 0 || i === 10 ? 0xca9456 : linen[j === 24 ? 4 : j%4];
    return [cloth(u,v),tone,u,v];
  });
  for (let j = 0; j <= 6; j++) {
    const v = j/6;
    const edge = j === 0 || j === 6;
    const batten = Array.from({length:11},(_,i) => {
      const [x,y,z] = cloth(i/10,v);
      return [x+.009,y,z];
    });
    b.spar(batten,edge ? .024 : .014,edge ? dark : 0x865430,edge ? 6 : 4);
    // Lash the bent spar to the mast where it actually crosses the centreline.
    const root = -batten[0][2]/(batten[10][2]-batten[0][2]);
    const [x,y] = cloth(root,v);
    b.beam([-.03,y+.02,0],[x+.019,y,0],.014,cord,4);
  }
  for (const u of [0,1]) {
    b.spar(Array.from({length:7},(_,i) => cloth(u,i/6)),.014,bronze,4);
  }
  b.beam([0,2.82,0],cloth(0,1),.011,cord,4);
  b.beam([0,2.82,0],cloth(1,1),.011,cord,4);
  // A forked pennon, fixed at the luff and free to twist at the tips.
  b.patch(12,2,(i,j) => {
    const t = i/12, tail = t**4;
    return [[.048*Math.sin(t*8),2.81+.074*j+.058*Math.sin(t*4.2)+tail*.055,
      -t*.865+(j === 1 ? .207*tail : 0)],i < 2 ? gold : [0x14323b,0x277078,0x62c3b5][j],-3,t];
  });
  return b.geometry();
}
