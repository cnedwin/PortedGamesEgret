import { createDetailBatch, wallFrame, screenWindow, tileEaves } from './dream-craft.mjs';

const timber = 0x8b4c31, foot = 0x352426, bronze = 0xc3924b;
const slate = 0x415959, rim = 0x99a99b;

// Eaves are one repeated geometry. Both the submap fitter and the battle
// stage reuse this strip at their own elevations and wall thicknesses.
export function makeRoofStrip(snow) {
  const b = createDetailBatch();
  tileEaves(b,wallFrame(b,0,0,0),1,0,.331,0,snow);
  return b.finish('Glazed ridge');
}

export function panelBay(b, frame, h, side, front, style) {
  const { at, beam, panel } = frame;
  const e = front + .016;
  panel(0,.095,e,1,.128,0x585e56,0x827f6a);
  panel(0,h-.21,e,1,.10,foot,timber);
  if (style === 'window') {
    screenWindow(frame,0,h*.354,e+.006,.784,h*.443);
    beam(0,h*.354-.044,e,.87,.052,.121,0x885531,foot);
  }
  if (style === 'plain') return;
  beam(.426*side,.06,0,.112,h-.087,2*front+.073,timber,foot);
  beam(.426*side,.045,0,.168,.24,2*front+.126,slate,0x232a28);
  beam(.426*side,h-.276,0,.151,.073,2*front+.107,bronze);
  if (style === 'lantern') {
    beam(.426*side,h-.138,e+.205,.108,.092,.541,timber,foot);
    b.lantern(...at(.426*side,h-.419,e+.399));
  }
}

function greenTuft(b,x,y,z,phase,bloom=false) {
  for (let i=0;i<7;i++) {
    const angle = phase+i*2.39996;
    const c = Math.cos(angle), s = Math.sin(angle), d = .103 + (i%3)*.043;
    const h = .104 + .17*(.5+.5*Math.sin(i+phase));
    const p = (dist,lift,spread=0) => [x+c*dist-s*spread,y+lift,z+s*dist+c*spread];
    const tip = p(d*1.9,h);
    b.triangle(0x385931,p(d,0,-.046),p(d,0,.046),tip,i%2?0x8fb453:0xcaba68);
    if (bloom && !(i%3)) {
      const tone = phase>3 ? 0xc44125 : 0xe8a448;
      b.triangle(tone,tip,p(d*1.78,h+.074,-.077),p(d*1.86,h+.07,.074),0xffdfa0);
    }
  }
}

function pennant(b,frame,h) {
  const { at,beam,panel } = frame;
  beam(-.38,h-.04,.19,.068,1.13,.064,timber,foot);
  beam(-.05,h+.932,.19,.84,.06,.074,bronze,foot);
  beam(-.38,h+1.031,.19,.10,.111,.10,bronze);
  panel(0,h+.108,.19,.558,.815,0x8c241b,0xcb4d2e);
  for (const s of [-1,1]) {
    panel(s*.225,h+.11,.198,.026,.81,0xd3a466);
    b.triangle(0x8c241b,at(0,h+.109,.19),at(s*.279,h+.109,.19),at(s*.232,h-.067,.211));
  }
  for (const [r,c,z] of [[.19,0xe8be78,.208],[.125,0x833324,.216],[.067,0xe8be78,.223]]) {
    const v = h+.52;
    b.face(c,at(-r,v,z),at(0,v-r*1.3,z),at(r,v,z),at(0,v+r*1.3,z));
  }
}

export function courtyardTrim(grid, cells, practice) {
  const b = createDetailBatch();
  for (const [x,,z,,,,yaw] of cells) {
    const frame = wallFrame(b,x,0,z,yaw!==0);
    const index = yaw ? z : x;
    const style = index%6===0 ? 'lantern' : index%3===0 ? 'window' : 'plain';
    panelBay(b,frame,1.437,1,.132,style);
    if (practice && !yaw && z===15 && (x===24 || x===34)) pennant(b,frame,1.64);
  }
  for (let z=0;z<grid.height;z++) for (let x=0;x<grid.width;x++) {
    const id=grid.propAt(x,z);
    if (id<1143 || id>1194 || grid.groundAt(x,z)<=0) continue;
    const phase = (x*37+z*71)%63/10;
    greenTuft(b,x,.005,z,phase,id>1153);
    if (id>1153) greenTuft(b,x+.21,.005,z-.27,phase+1,true);
  }
  return b.empty ? undefined : b.finish('Garden walls and planting');
}

// Field 5 has a clear practice yard between its west trees and east
// rockery. Refuse the inlay on a custom board with any gap or obstruction
// under it. This is a decorative floor, below contacts and targeting.
export function makePracticeCourt(grid, stone) {
  const cx=26.5, cz=28, radius=7.28;
  for (let z=20;z<=36;z++) for (let x=18;x<=35;x++) {
    if (Math.hypot(x-cx,z-cz)>radius+Math.SQRT1_2) continue;
    if (!grid.valid(x,z) || grid.groundAt(x,z)<=0 || grid.propAt(x,z)>0) return;
  }
  const b = createDetailBatch();
  const count = 48, da = Math.PI*2/count, sector = count/8;
  const point = (r,a,h=.009) => [cx+r*Math.cos(a),h,cz+r*Math.sin(a)];
  const edge = (radius,i) => radius*Math.cos(Math.PI/8)/Math.cos(da*(i%sector - sector/2));
  const shades = [0xb6b399,0xbdba9e,0xb9b8a0,0xbebba3];
  for (let i=0;i<count;i++) {
    const a=da*i, c=a+da;
    const ring = (inner,outer,tone) => {
      const r = (d,index) => d>5.7 ? edge(d,index) : d;
      b.face(tone,point(r(inner,i),a),point(r(inner,i+1),c),point(r(outer,i+1),c),point(r(outer,i),a));
    };
    ring(1.68,1.76,slate);
    ring(1.76,1.89,0xc9ad74);
    ring(1.89,1.96,slate);
    ring(1.96,3.49,0x858d7c);
    ring(3.49,3.56,slate);
    ring(3.56,3.64,0xc4ae84);
    ring(3.64,5.84,shades[Math.floor(i/3)%4]);
    ring(5.84,6.16,slate);
    ring(6.16,6.24,0xd4b77f);
    ring(6.24,6.60,slate);
    ring(6.60,7.10,shades[Math.floor(i/2)%4]);
    ring(7.10,radius,rim);
    if (!(i%3)) {
      b.face(0x746f60,point(3.65,a,.012),point(3.65,a+.009,.012),
        point(edge(5.84,i),a+.005,.012),point(edge(5.84,i),a,.012));
    }
  }
  // The two lobes are semicircles inside opposite halves of the centre.
  function disc(x,z,r,tone,start,end,y) {
    const at = t => [cx+x+r*Math.cos(t),y,cz+z+r*Math.sin(t)];
    for (let i=0;i<count/2;i++) {
      b.triangle(tone,[cx+x,y,cz+z],at(start+(i+1)*(end-start)*2/count),at(start+i*(end-start)*2/count));
    }
  }
  const light=0xc1c0a5,ink=0x576966;
  disc(0,0,1.68,ink,0,Math.PI,.011);
  disc(0,0,1.68,light,Math.PI,Math.PI*2,.011);
  for (const side of [-1,1]) {
    disc(.84*side,0,.84,side===1?light:ink,0,2*Math.PI,.014);
    disc(.84*side,0,.211,side===1?ink:light,0,2*Math.PI,.017);
  }
  // Eight trigrams, read outwards. Broken bars remain visibly separated
  // at a phone's board resolution.
  for (const [i,bits] of [7,6,5,4,0,1,2,3].entries()) {
    const a=i*Math.PI/4;
    const at = (u,v) => [cx+v*Math.cos(a)-u*Math.sin(a),.014,cz+v*Math.sin(a)+u*Math.cos(a)];
    for (let row=0;row<3;row++) {
      const r=2.26+row*.367;
      const bar = (u,v) => b.face(0xd4c392,at(u,r),at(v,r),at(v,r+.171),at(u,r+.171));
      if ((bits>>row)&1) bar(-.574,.574);
      else { bar(-.574,-.109); bar(.109,.574); }
    }
  }
  return b.finish('Eight trigrams court', false, stone);
}
