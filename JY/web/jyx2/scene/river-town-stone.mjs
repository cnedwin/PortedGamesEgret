import { signs, ink, tile, celadon, frost, shade, wood, red, bronze, gold,
  rock, stone, chalk, facade, lamp } from './river-town-craft.mjs';
import { roof } from './river-town-roofs.mjs';

const shale = [0x707d84,0x899194,0x757f82,0x9da19a,0x65747d];
const jadeBeam = 0x285560;

// Two dressed faces around a continuous through-vault. The outer curve
// divides the spandrels from the radial stones. No wall spans the opening.
function arch(b, { radius, spring, rise, band, depth, crown, side, count }) {
  const frames = signs.map(s => facade(b,0,0,side ? s*Math.PI/2 : s>0 ? 0 : Math.PI));
  const point = (i, outer) => {
    const a = (i/count-.5)*Math.PI, r = outer ? band : 0;
    return [Math.sin(a)*(radius+r),spring+Math.cos(a)*(rise+r)];
  };
  for (let i=0; i<count; i++) {
    const a = point(i,false), c = point(i+1,false);
    const u = point(i,true), v = point(i+1,true);
    const key = i===(count-1)/2;
    const d = depth + (key ? .028 : .014);
    for (const { at } of frames) {
      b.face(at(...u,depth),at(...v,depth),at(v[0],crown(v[0]),depth),at(u[0],crown(u[0]),depth),rock,stone);
      b.face(at(...a,d),at(...c,d),at(...v,d),at(...u,d),key ? bronze : shale[i%5],key ? gold : i%2 ? frost : chalk);
      b.face(at(...u,d),at(...v,d),at(...v,depth),at(...u,depth),stone);
    }
    const { at } = frames[1];
    b.face(at(...a,-d),at(...c,-d),at(...c,d),at(...a,d),ink,rock);
  }
  for (const s of signs) {
    const { at } = frames[1];
    b.face(at(s*radius,0,-depth),at(s*radius,0,depth),at(s*radius,spring,depth),at(s*radius,spring,-depth),rock,ink);
    for (const f of frames) {
      const x = s*(radius+band/2);
      f.panel(x,0,depth+.014,band,spring,rock,stone);
      f.panel(x,spring*.76,depth+.02,band*1.24,spring*.24,stone,chalk);
    }
  }
}

// Staggered ashlar, with a fine joint left between courses.
function courses(f, left, right, y, h, d, rows, cols) {
  const w = (right-left)/cols;
  for (let j=0; j<rows; j++) for (let i=0; i<cols+j%2; i++) {
    const a = Math.max(left,left+(i-.5*(j%2))*w);
    const c = Math.min(right,left+(i+1-.5*(j%2))*w);
    f.panel((a+c)/2,y+j*h/rows,d,c-a-.006,h*.93/rows,shale[(i+3*j)%5]);
  }
}

export function gate(b) {
  arch(b,{ radius:.464,spring:.443,rise:.331,band:.107,depth:.219,crown:()=>.941,side:false,count:13 });
  for (const s of signs) {
    b.box(s*.721,0,0,.3,.941,.438,rock,ink);
    b.box(s*.713,0,0,.346,.106,.515,stone,rock);
    const front = facade(b,0,s*.219,s>0 ? 0 : Math.PI);
    for (const dir of signs) {
      courses(front,dir*.72-.15,dir*.72+.15,.112,.802,.004,5,2);
      front.panel(dir*.311,.86,.005,.301,.035,tile);
    }
    const end = facade(b,s*.871,0,s*Math.PI/2);
    courses(end,-.216,.216,.12,.801,.006,5,2);
    b.turn(s*.716,.096,.297,8,[[0,.092,rock],[.095,.085,chalk],[.115,.053,wood],
      [.676,.056,red],[.713,.067,gold],[.814,.067,red]]);
    b.box(s*.719,.819,.292,.216,.102,.203,bronze,wood,true);
  }
  b.box(0,.907,0,1.848,.081,.611,stone,ink,true);
  b.box(0,.978,0,1.789,.062,.584,bronze,red,true);
  b.box(0,1.04,0,1.253,.329,.407,wood,shade);
  for (const s of signs) {
    const f = facade(b,0,s*.204,s>0 ? 0 : Math.PI);
    for (const dir of signs) {
      const x = dir*.417;
      f.panel(x,1.069,.007,.297,.185,s>0 ? 0xd18649 : 0x827766,gold);
      for (let j=-1; j<=1; j++) f.panel(x+j*.073,1.066,.012,.021,.19,shade);
      b.box(s*.692,1.04,dir*.225,.083,.256,.083,red,wood);
      b.box(s*.692,1.228,dir*.225,.177,.075,.182,jadeBeam,bronze,true);
    }
    b.box(0,1.035,s*.24,.523,.232,.08,gold,bronze,true);
    f.panel(0,1.053,.084,.485,.192,ink,jadeBeam);
    for (const i of [-1,0,1]) f.lozenge(i*.143,1.149,.093,.044,i ? .051 : .077,gold);
    b.box(s*.786,1.24,.311,.087,.059,.236,bronze,jadeBeam,true);
    lamp(b,s*.786,1.101,.378,.091);
  }
  b.box(0,1.287,0,1.698,.076,.664,red,shade,true);
  roof(b,{ y:1.347,rise:.277,lift:.163,d:.5,ridge:.673,pans:12,rows:3,trim:gold,size:.84 });
  // Wind-folded silk banner pinned to the left lintel.
  b.box(-.724,.869,.399,.354,.031,.035,bronze,wood,true);
  const at = (u,h) => [u-.724,h,.411+Math.abs(u)*.317];
  for (const s of signs) {
    b.face(at(0,.221),at(.107*s,.15),at(.107*s,.877),at(0,.877),0x83262a,red);
    b.face(at(.107*s,.15),at(.131*s,.134),at(.131*s,.877),at(.107*s,.877),bronze,gold);
    b.face([-.724,.352,.421],[-.724+.092*s,.542,.45],[-.724,.727,.421],null,gold);
    b.face([-.724,.434,.427],[-.724+.055*s,.542,.444],[-.724,.655,.427],null,red);
  }
}

export function bridge(b) {
  const deck = z => .222+.343*(1-z*z);
  const crown = z => deck(z)-.049;
  const depth = .402;
  arch(b,{ radius:.614,spring:.059,rise:.31,band:.092,depth,crown,side:true,count:11 });
  for (const s of signs) {
    const f = facade(b,0,0,s*Math.PI/2);
    for (const dir of signs) {
      const a = dir*.706, c = dir;
      b.face(f.at(a,0,depth),f.at(c,0,depth),f.at(c,crown(c),depth),f.at(a,crown(a),depth),rock,stone);
      courses(f,Math.min(a,c),Math.max(a,c),0,.166,depth+.004,2,2);
    }
    b.face([-depth,0,s],[depth,0,s],[depth,crown(s),s],[-depth,crown(s),s],rock,stone);
  }
  for (let i=0; i<10; i++) {
    const a = i/5-1, c = (i+1)/5-1;
    const at = (x,z,h=0) => [x,deck(z)+h,z];
    b.face(at(-.439,c),at(.439,c),at(.439,a),at(-.439,a),i%2 ? frost : stone,chalk);
    for (const s of signs) {
      const x = s*.439;
      b.face(at(x,c,-.054),at(x,a,-.054),at(x,a),at(x,c),rock,stone);
      b.beam(at(s*.371,a,.186),at(s*.371,c,.186),.063,.048,chalk,rock);
    }
  }
  for (const s of signs) for (let i=-2; i<=2; i++) {
    const z = .456*i, x = s*.371, y = deck(z)-.035;
    b.box(x,y,z,.081,.296,.083,stone,rock);
    b.turn(x,y+.296,z,4,[[0,.076,chalk],[.046,.041,stone],[.083,0,i ? frost : gold]],Math.PI/4);
  }
}

export function fence(b) {
  b.box(0,0,0,2,.205,.145,rock,ink);
  b.box(0,.205,0,1.992,.491,.128,0xdedbca,stone);
  b.box(0,.664,0,2,.055,.172,wood,shade);
  for (const s of signs) {
    const f = facade(b,0,0,s>0 ? 0 : Math.PI);
    for (const x of [-.538,0,.538]) {
      f.lozenge(x,.431,.067,.133,.177,tile);
      f.lozenge(x,.431,.072,.102,.132,ink);
      f.panel(x,.307,.076,.014,.249,stone);
      f.panel(x,.422,.079,.198,.016,stone);
    }
    b.box(s*.951,.2,0,.098,.579,.192,chalk,stone);
    b.box(s*.949,.767,0,.102,.068,.233,tile,ink);
    for (let i=0; i<16; i++) {
      const x = i/8-1, r = x+.125, z = s*.124;
      b.face([x,.702,z],[r,.702,z],[r,.791,0],[x,.791,0],i%2 ? tile : ink,i%3 ? celadon : stone);
    }
  }
  b.box(0,.784,0,2,.041,.051,celadon,ink);
}

export function terrace(b) {
  b.box(0,0,0,1.982,.71,1.982,rock,ink);
  b.box(0,.71,0,2,.22,2,stone,rock);
  for (let i=0; i<4; i++) {
    const f = facade(b,0,0,i*Math.PI/2);
    courses(f,-.991,.991,.036,.645,.994,2,6);
    // Border strips stop short of the next corner, with no overlapping faces.
    b.face(f.at(-1,1,1),f.at(1,1,1),f.at(.913,1,.913),f.at(-.913,1,.913),chalk,stone);
    b.face(f.at(-1,.93,1),f.at(1,.93,1),f.at(1,1,1),f.at(-1,1,1),rock,chalk);
  }
  const tones = [0xbcb5a2,0xb4ae9e,0xb6b4a8,0xacaa9e,0xc2bcac];
  for (let j=0; j<7; j++) for (let i=0; i<5+j%2; i++) {
    const a = Math.max(-.913,(i-.5*(j%2))*.3652-.913);
    const c = Math.min(.913,(i+1-.5*(j%2))*.3652-.913);
    const z = .913*(j*2/7-1);
    b.face([a,1,z+.913*2/7],[c,1,z+.913*2/7],[c,1,z],[a,1,z],
      tones[(i+2*j)%5],tones[(i+3*j+1)%5]);
  }
}

// A shallow shelf of wet stones recedes into the pool. The shallow and
// deep water share a level plane, with colour carried by the inner ring.
export function pond(b) {
  const n = 24;
  const ring = (i,r,y) => {
    const t = i*2*Math.PI/n, bend = .063*Math.sin(3*t+.37)+.039*Math.cos(5*t);
    return [Math.sin(t)*r*(1+bend),y,Math.cos(t)*r*(.77+bend)];
  };
  const center = b.vertex([-.117,.087,.044],0x377580);
  const water = [], shore = [];
  for (let i=0; i<n; i++) {
    const j = (i+1)%n;
    const bank = k => ring(k,.917,.113+.013*Math.cos(5*k));
    b.face(ring(i,1,0),ring(j,1,0),bank(j),bank(i),rock,i%3 ? 0x929684 : stone);
    b.face(bank(i),bank(j),ring(j,.824,.087),ring(i,.824,.087),i%2 ? 0x687766 : rock,0x374e51);
    shore.push(b.vertex(ring(i,.824,.087),i%4 ? 0x507e77 : 0x405f66));
    water.push(b.vertex(ring(i,.594,.087),i%3 ? 0x689d9a : 0x81aaa3));
  }
  for (let i=0; i<n; i++) {
    const j = (i+1)%n;
    b.join(shore[i],shore[j],water[j],water[i]);
    b.join(water[i],water[j],center);
  }
  for (const [x,z,r] of [[-.4,.16,.131],[-.291,.322,.092],[-.588,.091,.079],[.54,-.213,.111],[.38,-.296,.075]]) {
    const pad = (i,y) => [x+r*Math.sin(i*.72),y,z+r*Math.cos(i*.72)];
    for (let i=0; i<8; i++) {
      b.face(pad(i,.099),pad(i+1,.099),[x,.092,z],null,i%2 ? 0x81a668 : 0xa0b578,0x456d56);
    }
  }
  for (const [x,z] of [[-.396,.159],[.522,-.19]]) for (let i=0; i<6; i++) {
    const a = i*Math.PI/3;
    const tip = (t,r,y) => [x+r*Math.sin(t),y,z+r*Math.cos(t)];
    b.face([x,.105,z],tip(a-.5,.052,.139),tip(a,.079,.182),tip(a+.5,.052,.139),0xbd5851,0xffd0ac);
  }
  for (const [x,z,r] of [[.18,.187,.189],[.18,.187,.129],[-.235,-.197,.128]]) {
    for (let j=0; j<7; j++) {
      const at = (i,d) => [x+Math.sin(i*.48)*d,.092,z+Math.cos(i*.48)*d];
      b.face(at(j,r),at(j+1,r),at(j+1,r-.013),at(j,r-.013),0xb3cebf,0x7fb7ac);
    }
  }
  for (const i of [1,2,9,10,11,17,21]) {
    const [x,,z] = ring(i,.877,0);
    const r = .077+.023*(i%3);
    b.turn(x,.081,z,5,[[0,r,rock],[r*.62,r*.8,i%2 ? stone : 0x7d886f],[r*.78,0,chalk]],i);
  }
}
