import { signs, mix, ink, tile, celadon, frost, shade, bronze, gold, polar } from './river-town-craft.mjs';

// Each pan has a raised roll and a channel. The rows share normals along
// the fall of the roof, with a sharp break at the drip edge and at each hip.
function slope(b, point, pans, rows, apex, scale, trim) {
  const n = pans*2, ridge = [0x667e85, 0x586e79, 0x546f7b, 0x6c8085, 0x5a7079];
  const lip = [], underside = [];
  let prev;
  for (let j=0; j<=rows; j++) {
    if (apex && j===rows) {
      const tip = b.vertex(point(0,1), ink);
      for (let i=0; i<n; i++) b.join(prev+i,prev+i+1,tip);
      break;
    }
    const t = j/rows;
    let row;
    for (let i=0; i<=n; i++) {
      const u = i/pans-1, p = point(u,t), channel = i%2;
      if (!channel) p[1] += scale*.012*(apex ? 1-t : 1);
      const tone = channel ? (j ? 0x293946 : tile) : (j ? ridge[i%5] : celadon);
      const k = b.vertex(p,tone);
      if (!i) row = k;
      if (!j) {
        lip.push(p);
        if (!channel) {
          const inner = point(u,.32);
          inner[1] = p[1] - scale*.088;
          underside.push(inner);
        }
      }
      if (i && prev !== undefined) b.join(prev+i-1,prev+i,k,k-1);
    }
    prev = row;
  }
  const foot = ([x,y,z]) => [x,y-.044*scale,z];
  for (let i=0; i<n; i++) {
    const a = lip[i], c = lip[i+1];
    b.face(foot(a),foot(c),c,a,ink,i%2 ? trim : tile);
    if (!(i%2)) b.face(foot(lip[i+2]),foot(a),underside[i/2],underside[i/2+1],shade,bronze);
  }
}

// A folded cap follows the full curve of the arris, then kicks up beyond
// the final rafter. It catches a narrow line of light on both slopes.
function arris(b, line, size, rows, trim, flush = false) {
  const a = line(0), c = line(1);
  const dx = c[0]-a[0], dz = c[2]-a[2], k = size*.025/Math.hypot(dx,dz);
  let last;
  for (let i=-1; i<=rows; i++) {
    const [px,y,pz] = line(Math.max(0,i/rows));
    const x = i<0 ? px+k*dx : px, z = i<0 ? pz+k*dz : pz;
    const r = i<0 ? .37 : 1, lift = i<0 ? size*.099 : 0;
    const offset = flush && i<=0 ? 0 : k*dx*r;
    const l = [x-k*dz*r,y+lift,z+offset], h = [x,y+lift+.041*size,z], right = [x+k*dz*r,y+lift,z-offset];
    if (i<0) b.face(l,right,h,null,bronze,trim);
    if (last) {
      b.face(last[0],l,h,last[1],tile,trim);
      b.face(right,last[2],last[1],h,ink,trim);
      if (!i) b.face(last[2],right,l,last[0],bronze,gold);
    }
    last = [l,h,right];
  }
}

// Broad jaw, hooked back and a forked tail above each end of the ridge.
function swallow(b, x, y, z, s, r) {
  const at = (u,v,d) => [x+s*u*r,y+v*r,z+d*r];
  const path = [[-.119,.012],[-.088,.085],[-.018,.105],[.043,.203],[.049,.103],[.02,.013]];
  for (const side of signs) {
    const pts = path.map(([u,v]) => at(u,v,side*.032));
    const eye = at(-.032,.061,side*.052);
    for (let i=0; i<pts.length; i++) {
      const j = (i+1)%pts.length;
      b.face(pts[i],pts[j],eye,null,i===2 ? gold : tile,bronze);
      if (side===1) b.face(pts[j],pts[i],at(...path[i],-.032),at(...path[j],-.032),i===1 ? gold : celadon);
    }
    b.face(at(-.046,.061,side*.056),at(-.031,.046,side*.056),at(-.016,.061,side*.056),
      at(-.031,.076,side*.056),gold);
  }
}

// A nonzero curb leaves an opening for a clerestory or a second storey.
// The rear pitch can extend as far as the front stair without moving the
// ridge or the foundation off the source node's centre.
export function roof(b, { y, rise, lift, w = 1, d = .79, back = d, z = 0, ridge = .58, curb = 0,
  pans = 12, rows = 4, trim = frost, beasts = true, size = 1 }) {
  const width = t => mix(w,ridge,t);
  const depth = (u,t) => mix(u*(u<0 ? back : d),u*curb,t);
  const height = (u,t) => y + rise*t*(.27+.73*t) + lift*u**4*((1-t)**2 + (curb ? 0 : .22*t*t));
  for (const s of signs) {
    const front = (u,t) => [s*u*width(t),height(u,t),z+depth(s,t)];
    slope(b,front,pans,rows,false,size,trim);
    if (ridge < w) {
      const side = (u,t) => [s*width(t),height(1,t)-lift*(1-u**4)*(1-t)**2,z+depth(-s*u,t)];
      slope(b,side,Math.ceil(pans*.52),rows,!curb,size,trim);
    }
    for (const end of signs) arris(b,t=>front(end,t),size,rows,trim,true);
  }
  if (curb) return;
  const at = (u,h,v) => [ridge*u,height(u,1)+size*h,z+size*v];
  for (const s of signs) {
    for (const [l,r] of [[-1,-.68],[-.68,.68],[.68,1]]) {
      const a = l*s, c = r*s;
      b.face(at(a,-.014,.037*s),at(c,-.014,.037*s),at(c,.061,.037*s),at(a,.061,.037*s),ink,trim);
      b.face(at(a,.061,.037*s),at(c,.061,.037*s),at(c,.08,0),at(a,.08,0),celadon,trim);
    }
    if (beasts) swallow(b,ridge*s,height(1,1)+.033*size,z,s,size);
    else b.face(at(s,0,-.037*s),at(s,0,.037*s),at(s,.062,.037*s),at(s,.062,-.037*s),tile,trim);
  }
}

// The hexagonal tower is aligned with a corner on each end of the Z axis.
export function spireRoof(b, y, radius, inner, rise, lift) {
  for (let i=0; i<6; i++) {
    const a = polar(i*Math.PI/3,1,0), c = polar((i+1)*Math.PI/3,1,0);
    function point(u,t) {
      const r = mix(radius,inner,t);
      return [mix(a[0],c[0],(u+1)/2)*r, y+rise*t*(.26+.74*t)+lift*u**4*(1-t)**2, mix(a[2],c[2],(u+1)/2)*r];
    }
    slope(b,point,4,inner ? 2 : 3,!inner,.82,celadon);
    arris(b,t=>point(-1,t),.83,3,gold);
  }
}
