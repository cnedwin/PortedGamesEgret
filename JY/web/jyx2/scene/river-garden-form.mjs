import { colorFromHex, createGeometry3D } from '@egret/engine/world3d';

const tau = 2 * Math.PI;
const { sin, cos } = Math;
const root = [0, -.054, 0];
function offset([x,y,z], a, length, rise, across = 0) {
  return [x + cos(a)*length - sin(a)*across, y + rise, z + sin(a)*length + cos(a)*across];
}

// Keep the two sides of a fold distinct, but let light run smoothly along
// the length of a blade. UVs carry the signed width and the translucency.
function sculpt(draw, wind) {
  const points = [], positions = [], colors = [], uvs = [], indices = [], normals = [];
  function point(p, hex, width = 1, light = 0) {
    return { p, rgb:colorFromHex([],hex), width, light, faces:[] };
  }
  function tri(a,b,c) {
    const x = b.p[0]-a.p[0], y = b.p[1]-a.p[1], z = b.p[2]-a.p[2];
    const u = c.p[0]-a.p[0], v = c.p[1]-a.p[1], w = c.p[2]-a.p[2];
    const nx = y*w-z*v, ny = z*u-x*w, nz = x*v-y*u;
    const len = Math.hypot(nx,ny,nz);
    for (const vertex of [a,b,c]) {
      let group = vertex.faces.find(g => g.x*nx+g.y*ny+g.z*nz > .78*len);
      if (!group) {
        group = { x:nx/len, y:ny/len, z:nz/len, index:points.length };
        vertex.faces.push(group);
        points.push([0,0,0]);
        positions.push(...vertex.p);
        colors.push(...vertex.rgb);
        uvs.push(vertex.width,wind ? vertex.light : -1);
      }
      const sum = points[group.index];
      sum[0] += nx/len;
      sum[1] += ny/len;
      sum[2] += nz/len;
      indices.push(group.index);
    }
  }
  draw({point,tri});
  for (const n of points) {
    const l = Math.hypot(...n);
    normals.push(n[0]/l,n[1]/l,n[2]/l);
  }
  return createGeometry3D({ positions, indices, normals, colors, uvs });
}

// The lower blades arch back down and twist into the light. Each has a
// cool underside at the sheath and a warmer edge on the raised shoulder.
function lance({point,tri}, foot, a, reach, h, width, curl, tip) {
  const v = (t,y,w,color) => point(offset(foot,a,t*reach,y,w*width),color,w,.72);
  // Pinch the buried ends towards the sampled pivot on steep banks.
  const base = [foot[0]*.11,-.096,foot[2]*.11];
  const l = point(offset(base,a,0,0,-.23*width),0x213f37,-.23,.72);
  const r = point(offset(base,a,0,0,.23*width),0x435732,.23,.72);
  const left = v(.36,h*.76,-1,0x447456), right = v(.44,h*.64,1,0x849646);
  const end = v(1,h-curl,.32,tip);
  tri(l,r,left);
  if (curl > 0) {
    const high = v(.73,h,-.67,0x9eb25b), low = v(.81,h-.048,.84,0x658848);
    tri(left,r,right);
    tri(left,right,high);
    tri(high,right,low);
    tri(high,low,end);
  } else {
    tri(left,r,right);
    tri(left,right,end);
  }
}

function rosette(b, count, spread, height) {
  for (let i=0; i<count; i++) {
    const outer = i%3 !== 1;
    const yaw = i*2.399 + .36*sin(1.7*i);
    const length = spread * ((outer ? .86 : .46) + .14*cos(i*3.7));
    lance(b,offset(root,yaw,.047,0),yaw,length,height*(.86+.19*sin(i*2.1)),
      spread*(.126+.043*cos(i)),outer ? height*(.29+.13*sin(i)) : 0,
      [0xbabc64,0xd0cd7d,0x93b477,0x9cb751][i%4]);
  }
}

function stalk({point,tri}, head, angle, width) {
  const foot = [head[0]*.037,-.102,head[2]*.037];
  const a = point(offset(foot,angle,-width,0),0x385338);
  const m = point(offset(foot,angle,0,0,width),0x536e40);
  const c = point(offset(foot,angle,width,0),0x84954d);
  const top = point(head,0xb8ad5b);
  tri(a,m,top);
  tri(m,c,top);
}

// A low ring is shared by the pollen dome and each cupped ray. Vary the
// length and pitch of the rays so the head reads in profile as well.
function flower(b, head, radius, yaw, blue, count) {
  const { point,tri } = b;
  const heart = offset(head,0,0,.29*radius);
  stalk(b,heart,yaw,.019);
  const center = point(heart,blue ? 0xffefad : 0xffcb4f,1,.62);
  const ring = [];
  for (let i=0; i<count; i++) {
    const a = yaw+i*tau/count;
    ring.push(point(offset(head,a,.30*radius,0),blue ? 0x45639a : 0xbd6d23,0,.42));
  }
  for (let i=0; i<count; i++) {
    const a = yaw+(i+.5)*tau/count;
    const length = radius*(.94+.09*cos(4*i+yaw));
    const y = radius*((blue ? .49 : .27)+.27*sin(a+yaw)+.12*cos(i*2.5));
    const edge = (s,h,color) => point(offset(head,a+s*tau/count,length,y+h*radius),color,Math.sign(s),1);
    const l = edge(-.33,.06,blue ? 0x88b8dc : 0xffdb79);
    const r = edge(.25,-.04,blue ? 0xc3dcf1 : 0xfff6cc);
    const start = ring[i], end = ring[(i+1)%count];
    tri(start,center,end);
    tri(l,start,r);
    tri(start,end,r);
  }
}

function bouquet(b, blue) {
  const heads = blue ? [[-.19,.37,.06,.112],[.058,.52,-.14,.132],[.16,.30,.15,.096]]
    : [[-.16,.55,-.09,.162],[.173,.405,.096,.135],[.016,.28,.19,.096]];
  for (const [i,head] of heads.entries()) {
    const [x,,z,r] = head, a = i*2.17+.48;
    const foot = [x*.31,-.062,z*.29];
    flower(b,head,r,a,blue,blue ? 5 : 8-i);
    lance(b,foot,a,.272,.251,.065,.062,0xa3b963);
    lance(b,foot,a+2.46,.174,.30,.047,0,0xc4c56a);
  }
}

// Alternating awns peel away from a bending rachis, with a pale silk
// crest and darker bronze hulls towards its base.
function plume(b, p, a, scale) {
  const { point,tri } = b;
  const v = (x,y,z,color) => point(offset(p,a,x*scale,y*scale,z*scale),color,1,.97);
  let last = v(0,0,0,0x97733c);
  for (let i=0; i<5; i++) {
    const t = (i+1)/5, x = .20*t*t, y = .33*t;
    const next = v(x,y,0,i<2 ? 0xeec06c : 0xffedbd);
    for (const side of [-1,1]) {
      const r = (.085-.031*t)*side;
      const barb = v(x+.016+r*.53,y+.028+.022*side,r,side<0 ? 0xdca652 : 0xffe9a9);
      tri(last,barb,next);
    }
    last = next;
  }
}

function silvergrass(b) {
  rosette(b,7,.411,.51);
  for (const [x,h,z,yaw,size] of [[-.17,.54,.071,.42,.86],[.012,.72,-.075,1.31,1],[.194,.44,.063,.76,.69]]) {
    const p = [x,h,z];
    stalk(b,p,yaw,.014);
    plume(b,p,yaw,size);
  }
}

// Paired leaflets follow the arched central vein. Shorter, closer
// pairs at the tip leave a saw-toothed outline against the soil.
function fern(b) {
  const { point,tri } = b;
  for (let i=0; i<5; i++) {
    const a = 2.4*i+.31, length = .45+.077*cos(i*2.15), h = .34+.087*sin(i*1.8);
    const v = (t,side,shade) => point(offset(root,a,t*length,
      h*sin(2.11*t) - Math.abs(side)*.49,side),shade,side*9,.68);
    let base = v(0,0,0x153e34);
    for (let j=0; j<4; j++) {
      const t = .27+j*.19;
      const joint = v(t,0,j<2 ? 0x679149 : 0xb3c26e);
      for (const sign of [-1,1]) {
        const edge = sign*(.117-.018*j);
        const l = v(t+.028,edge*.67,sign>0 ? 0x35745d : 0x47794b);
        const tip = v(t+.197+.022*sign,edge,sign>0 ? 0x85af76 : 0xb7c768);
        tri(base,l,joint);
        tri(l,tip,joint);
      }
      base = joint;
    }
    tri(base,v(.92,.035,0x82a460),v(1.077,0,0xcbd282));
  }
}

function shale({point,tri}) {
  for (const [x,z,r,h,angle] of [[-.088,-.055,.346,.221,-.33],[.181,.138,.237,.111,.27]]) {
    const ring = [], base = [];
    for (let i=0; i<7; i++) {
      const a = i*tau/7, width = r*(.93+.12*sin(i*4.1));
      const p = offset([x,0,z],angle,width*cos(a),0,width*.63*sin(a));
      // A tapered keel remains buried even when the outer ledge overhangs.
      base.push(point([p[0]*.46,-.69,p[2]*.46],0x293d3b));
      ring.push(point([p[0]-.027,h*(.72+.23*cos(a)+.08*sin(3*a)),p[2]],
        [0x768674,0x535f56,0x617474,0x87a182,0xaaa883,0x929786,0x798b7c][i]));
    }
    const lid = point([x-.019,h,z],0xbbbaa3);
    for (let i=0; i<7; i++) {
      const j = (i+1)%7;
      tri(base[i],ring[i],ring[j]);
      tri(base[i],ring[j],base[j]);
      tri(ring[i],lid,ring[j]);
    }
  }
}

function maple({point,tri}) {
  const joint = point([0,.014,-.035],0x872e21,0,.92);
  let last = point([-.008,0,-.116],0xa33e23);
  for (const [x,z] of [[-.011,-.03],[-.109,-.043],[-.061,.003],[-.128,.068],[-.046,.038],
    [0,.148],[.042,.043],[.112,.076],[.061,-.006],[.093,-.05],[.012,-.032],[.004,-.116]]) {
    const p = point([x,.017*sin(21*x+z*12),z],z>.05 ? 0xff983c : 0xc04927,1,.92);
    tri(last,p,joint);
    last = p;
  }
}

const gardenForms = {
  daisy:b => bouquet(b,false), bell:b => bouquet(b,true), silvergrass,
  sedge:b => rosette(b,9,.388,.364), fern, shale, maple,
};

export function gardenGeometry(name) {
  return sculpt(gardenForms[name],name !== 'shale' && name !== 'maple');
}
