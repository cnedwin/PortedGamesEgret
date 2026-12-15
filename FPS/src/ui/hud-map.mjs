// Keep the plan, moving dots and circular edge in a single native Mesh2D.
// A normal display-list mask composites two intermediate colour targets. For
// textured triangles with fractional corners those targets extend back to the
// stage origin, even when only the top right corner contains the drawing.
import { createSharedGeometry2D, Mesh2D } from '@egret/engine';
import { decodeSRGBByte } from '@egret/contracts';
import { BOUNDS, BOXES } from '../level.mjs';

export const MAP_SCALE = 2.6, MAP_EXTENT = 86;
const at = value => value * MAP_SCALE;
const left = at(BOUNDS.minX), top = at(BOUNDS.minZ);
const width = at(BOUNDS.maxX - BOUNDS.minX), height = at(BOUNDS.maxZ - BOUNDS.minZ);

const plan = [];
function block(x, y, w, h, colour, opacity) {
  plan.push({ x, y, right: x+w, bottom: y+h, colour, opacity });
}
block(at(BOUNDS.minX-4), at(BOUNDS.minZ-4), at(BOUNDS.maxX-BOUNDS.minX+8), at(BOUNDS.maxZ-BOUNDS.minZ+8), 0x141c1e, .96);
for (const b of BOXES) {
  if (!b.solid || b.kind === 'roof' || b.y-b.h/2 > 2.5 || b.w > 60 || b.d > 60) continue;
  block(at(b.x-b.w/2), at(b.z-b.d/2), Math.max(1.5, at(b.w)), Math.max(1.5, at(b.d)),
    b.h > 3 ? 0xaab6b0 : b.h > 1.6 ? 0x788480 : 0x56605e, .9);
}

// The regular Graphics plan stays available while a texture is pending or
// refused. Both paths use the same authored rectangles in the same order.
export function drawMapPlan(g) {
  for (const {x, y, right, bottom, colour, opacity} of plan)
    g.beginFill(colour, opacity).drawRect(x, y, right-x, bottom-y).endFill();
  g.lineStyle(2, 0xc8d2cc, .72).drawRect(left, top, width, height).lineStyle(0);
}

// A two-unit mitered border. No overlap between translucent strips.
const footprints = plan.slice();
for (const [x,y,w,h] of [[left-1,top-1,width+2,2],[left-1,top+height-1,width+2,2],
                         [left-1,top+1,2,height-2],[left+width-1,top+1,2,height-2]])
  footprints.push({ x, y, right:x+w, bottom:y+h, colour:0xc8d2cc, opacity:.72 });

// Match Egret's quarter-unit tolerance and cardinal vertices for circles.
const edges = radius => Math.max(8, 4*Math.ceil(Math.PI/Math.acos(1-.25/radius)/4));

// Two texels per logical unit, with 4x4 coverage samples on the edge.
// A transparent guard on every side keeps clamped UVs outside the disc clear.
export function mapCoverage(radius) {
  const size = 4*(radius-2), side = size+2, pixels = new Uint8Array(side*side*4);
  const step = 2*Math.PI/edges(radius-2), inset = Math.cos(step/2), guard = Math.SQRT2/size;
  const inner = (inset-guard)**2, outer = (1+guard)**2;
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x = (2*i+1)/size-1, y = (2*j+1)/size-1, rr = x*x+y*y;
    if (rr > outer) continue;
    let hit = 16;
    if (rr > inner) {
      hit = 0;
      for (let sy=0; sy<4; sy++) for (let sx=0; sx<4; sx++) {
        const dx = x+(sx-1.5)*.5/size, dy = y+(sy-1.5)*.5/size;
        const a = step*(Math.floor(Math.atan2(dy,dx)/step)+.5);
        if (dx*Math.cos(a)+dy*Math.sin(a) <= inset) hit++;
      }
    }
    const index = ((j+1)*side+i+1)*4;
    pixels[index] = pixels[index+1] = pixels[index+2] = 255;
    pixels[index+3] = Math.round(255*hit/16);
  }
  return {side, pixels};
}

function circle(radius) {
  const count = edges(radius), points = [];
  for (let i=0; i<count; i++) {
    const angle = 2*Math.PI*i/count;
    points.push(Math.cos(angle)*radius, Math.sin(angle)*radius);
  }
  return points;
}

function builder(styles, capacity) {
  const dots = Object.fromEntries(Object.entries(styles).map(([kind,[colour,r]])=>[kind,{colour,points:circle(r)}]));
  const maxDot = Math.max(...Object.values(dots).map(d => d.points.length/2));
  const limit = 4*footprints.length + capacity*maxDot;
  // createSharedGeometry2D admits a private copy, so the next map tick can
  // reuse this bounded scratch space even while the last frame is in flight.
  const xy = new Float32Array(limit*2), uv = new Float32Array(limit*2);
  const light = new Float32Array(limit*4), dark = new Float32Array(limit*3);
  const indices = new Uint16Array(limit*3);
  let vertices, used, x, y, cs, sn;
  function point(px, py) {
    const i = vertices++ * 2, dx = px-x, dy = py-y;
    xy[i] = px; xy[i+1] = py;
    uv[i] = .5 + cs*dx - sn*dy;
    uv[i+1] = .5 + cs*dy + sn*dx;
  }
  function paint(first, c, a) {
    const r = decodeSRGBByte(c>>16), g = decodeSRGBByte((c>>8)&255), b = decodeSRGBByte(c&255);
    for (let i=first; i<vertices; i++) {
      light[4*i] = r; light[4*i+1] = g; light[4*i+2] = b; light[4*i+3] = a;
      if (i<first+2) continue;
      indices[used++] = first; indices[used++] = i-1; indices[used++] = i;
    }
  }
  return (px, py, yaw, radius, visible) => {
    vertices = used = 0;
    x = px; y = py;
    const size = 4*(radius-2), scale = size/(size+2)*radius/(2*MAP_EXTENT*(radius-2));
    cs = scale*Math.cos(yaw); sn = scale*Math.sin(yaw);
    for (const b of footprints) {
      const dx = Math.max(0,b.x-x,x-b.right), dy = Math.max(0,b.y-y,y-b.bottom);
      if (dx*dx+dy*dy > MAP_EXTENT*MAP_EXTENT) continue;
      const first = vertices;
      point(b.x,b.y); point(b.right,b.y); point(b.right,b.bottom); point(b.x,b.bottom);
      paint(first,b.colour,b.opacity);
    }
    for (const dot of visible) {
      const {points,colour} = dots[dot.kind], first = vertices;
      for (let i=0; i<points.length; i+=2) point(dot.x+points[i],dot.y+points[i+1]);
      paint(first,colour,1);
    }
    return createSharedGeometry2D({
      positions:xy.subarray(0,vertices*2), uvs:uv.subarray(0,vertices*2),
      lightColors:light.subarray(0,vertices*4), darkColors:dark.subarray(0,vertices*3), indices:indices.subarray(0,used),
    });
  };
}

export function createMapMesh(play, parent, styles, capacity) {
  const resources = new Map(), dots = [];
  let build, mesh, closed = false, x, y, yaw, radius, changed = false, count = 0;
  async function prepare(r) {
    if (!play.browser.textureFromPixels || resources.has(r) || closed) return;
    resources.set(r, null);
    try {
      const {side,pixels} = mapCoverage(r);
      const lease = await play.browser.textureFromPixels(side,side,pixels);
      if (closed || play.scope.state !== 'open') lease.release();
      else resources.set(r,lease);
    } catch {
      // Leave the original Graphics path active when the device refuses a page.
    }
  }
  function dispose() {
    if (closed) return;
    closed = true;
    mesh?.dispose();
    for (const lease of resources.values()) lease?.release();
    resources.clear();
  }
  play.scope.use({dispose});
  return {
    prepare, dispose,
    ready(r) { return !!resources.get(r); },
    begin() { count = 0; },
    dot(kind, x, y) {
      const dot = dots[count++] ??= {};
      if (x===dot.x && y===dot.y && kind===dot.kind) return;
      dot.x=x; dot.y=y; dot.kind=kind; changed=true;
    },
    draw(px, py, heading, r) {
      const lease = resources.get(r);
      if (!lease) {
        if (mesh?.visible) mesh.visible=false;
        return false;
      }
      if (mesh?.visible && !changed && count===dots.length && x===px && y===py && yaw===heading && radius===r)
        return true;
      dots.length=count;
      build ??= builder(styles,capacity);
      const geometry = build(px,py,heading,r,dots);
      if (!mesh) {
        mesh = play.scope.use(new Mesh2D(lease,geometry));
        mesh.touchEnabled=false;
        parent.addChild(mesh);
      } else {
        mesh.setContent(lease,geometry);
        if (!mesh.visible) mesh.visible=true;
      }
      x=px; y=py; yaw=heading; radius=r; changed=false;
      return true;
    },
  };
}
