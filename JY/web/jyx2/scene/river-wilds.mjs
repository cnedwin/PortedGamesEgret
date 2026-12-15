import { along, form, turn } from './river-wild-form.mjs';
import { mountain, stone } from './river-wild-rock.mjs';
import { bare, broad, palm, pine, slim } from './river-wild-trees.mjs';

// A bent blade widens above the sheath and twists as the tip falls away.
function blade(b, foot, yaw, reach, h, w, tip) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  function point(t,r,y,shade) {
    return b.vertex([foot[0]+c*t*reach-s*r*w,foot[1]+y*h,foot[2]+s*t*reach+c*r*w],shade);
  }
  const a = point(0,-.39,0,0x3d5234), d = point(0,.39,0,0x516035);
  const l = point(.29,-.56,.69,0x789048), r = point(.4,.57,.62,0x8e9b55);
  const end = point(1,.43,1,tip);
  b.triangle(a,d,l);
  b.triangle(l,d,r);
  b.triangle(l,r,end);
}

// Two folded faces share the actual head vertex, including during wind bend.
function stem(b,p,top,angle,w) {
  const side = [Math.cos(angle),0,Math.sin(angle)];
  const l = b.vertex(along(p,side,-1.43*w),0x41522f);
  const r = b.vertex(along(p,side,1.43*w),0x5d7338);
  const m = b.vertex(along(p,[-side[2],0,side[0]],w),0x859646);
  b.triangle(l,m,top);
  b.triangle(m,r,top);
}

function plume(b,base,yaw,size) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (r,y,v,tone) => b.vertex([base[0]+size*(c*r-s*v),base[1]+size*y,
    base[2]+size*(s*r+c*v)],tone);
  const a = point(0,0,0,0xa5925f), l = point(.09,.54,-.225,0xe2c494);
  const r = point(.39,.36,.18,0xddcd9f), m = point(.16,.5,.057,0xffefd1);
  const t = point(.69,1,-.02,0xfff2d5);
  b.triangle(a,l,m);
  b.triangle(a,m,r);
  b.triangle(m,l,t);
  b.triangle(r,m,t);
  return a;
}

function brush(b) {
  for (let i=0; i<8; i++) {
    const a = 2.4*i+.26;
    const foot = [.044*Math.cos(a),0,.039*Math.sin(a)];
    blade(b,foot,a,.062+.013*i,.119+.116*Math.cos(1.57*i)**2,.033+.004*(i%3),
      i%3 ? 0xb9b860 : 0xcab977);
  }
  const husk = [.086,.236,.028];
  stem(b,[.018,0,.009],plume(b,husk,.17,.069),1.18,.0065);
}

function reeds(b) {
  // The library reed bed spans several cells. Keep air and water between
  // distinct rooted fans instead of scaling one grass blade across the bed.
  for (const [x,z,yaw,h] of [[-2.36,-.507,.82,.81],[-.71,2.399,.21,1],
    [.327,-2.529,.62,.88],[2.153,.616,-.3,.97]]) {
    const foot = [x,0,z];
    const p = [x+.166,h*.325,z+.093];
    blade(b,foot,yaw+.48,.776,h*.287,.164,0xb0b466);
    blade(b,foot,yaw+3.03,.599,h*.219,.143,0xc2ba64);
    stem(b,foot,plume(b,p,yaw,.155*h),yaw+1.47,.023);
  }
}

function flowers(b,yellow) {
  const petals = yellow ? [0xc68937,0xf5c441,0xffe585] : [0xa53732,0xdb483e,0xfa8061];
  const clump = yellow ? [[-.154,-.293,.264,.082],[.144,-.02,.272,.093],[-.047,.274,.18,.079]]
    : [[-.117,.018,.24,.073],[.037,-.083,.286,.069],[.099,.084,.185,.062]];
  for (const [i,[x,z,h,r]] of clump.entries()) {
    const angle = i*2.4 + (yellow ? 1 : .34);
    const foot = [x*.69,0,z*.72], heart = [x,h,z];
    const center = b.vertex(heart,yellow ? 0xb05b1d : 0xffbd52);
    stem(b,foot,center,angle+.7,.009);
    blade(b,foot,angle,.119,.109,.061,0xacb960);
    blade(b,foot,angle+2.8,.099,.148,.044,0x97ab5d);
    // Tip each cup sideways. The short notches between petals curl down
    // towards the stem while the high lip picks up the sky.
    const ring = [];
    for (let j=0; j<8; j++) {
      const t = j*turn/8+angle;
      const dist = r*(j%2 ? .603 : 1.07+.1*Math.cos(j));
      const y = h+r*((j%2 ? .155 : .469)+.21*Math.sin(t+angle));
      ring.push(b.vertex([x+dist*Math.cos(t),y,z+dist*Math.sin(t)],petals[j%2 ? 0 : j%4 ? 1 : 2]));
    }
    b.cap(ring,center);
  }
}

// Foot fractions are measured on the original XZ ground rings. Geometry
// lives entirely in source coordinates; the caller owns both resources
// and can share the same buffers across all instances of a species.
const species = new Map([
  ['mountain',[mountain,undefined,.69]],
  ['stone',[stone,undefined,.61]],
  ['tree-broad',[broad,[.504,.51]]],
  ['tree-tall',[b => pine(b,false),[.388,.394]]],
  ['tree-slim',[slim,[.509,.539]]],
  ['palm',[palm,[.494,.471]]],
  ['snow-pine',[b => pine(b,true),[.388,.394]]],
  ['bare',[bare,[.517,.647]]],
  ['brush',[brush]],
  ['reeds',[reeds]],
  ['flowers-red',[b => flowers(b,false)]],
  ['flowers-yellow',[b => flowers(b,true)]],
]);

export function createWildMesh(name,bounds) {
  const model = species.get(name);
  if (!model) return undefined;
  const [build,foot,crease] = model;
  const b = form();
  build(b);
  return b.finish(name,bounds,foot,crease);
}
