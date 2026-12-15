import { Attribute3D, Geometry3D, Mesh3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { riverBird, swallowtail } from './river-life-forms.mjs';

// Each pool has a single material group. Its active prefix can shrink
// without replacing the index buffer or submitting dormant triangles.
function pool(name, capacity, stride, indices, depthWrite) {
  const position = new Attribute3D(new Float32Array(capacity * stride * 3), 3);
  const color = new Attribute3D(new Float32Array(capacity * stride * 4), 4);
  position.dynamic = color.dynamic = true;
  const index = new Uint16Array(capacity * indices.length);
  for (let i = 0; i < capacity; i++) {
    for (let j = 0; j < indices.length; j++) index[i*indices.length+j] = i*stride+indices[j];
  }
  const geometry = new Geometry3D().setAttribute('position', position).setAttribute('color', color).setIndex(index);
  const material = createUnlitMaterial3D({
    vertexColors: true, side: 'double', alphaMode: 'blend', depthTest: true, depthWrite,
  });
  const mesh = new Mesh3D(geometry, [material]);
  mesh.name = name;
  mesh.visible = mesh.pickable = mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = depthWrite ? 2 : 1;
  let last = 0;
  return {
    mesh, stride, xyz: position.data, rgba: color.data, count: 0,
    finish() {
      const n = this.count;
      this.count = 0;
      mesh.visible = n > 0;
      if (!n) return;
      // Unused vertices also contribute to Egret's cached bounding box.
      const first = n * stride * 3;
      for (let i = first; i < this.xyz.length; i += 3) {
        this.xyz[i] = this.xyz[0];
        this.xyz[i+1] = this.xyz[1];
        this.xyz[i+2] = this.xyz[2];
      }
      if (last !== n) {
        geometry.clearGroups().addGroup(0, n * indices.length);
        last = n;
      }
      position.touch();
      color.touch();
      geometry.invalidateBounds();
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

function flight(name, capacity, shapes) {
  const { points, indices } = shapes[0];
  const batch = pool(name, capacity, points.length, indices, true);
  batch.shapes = shapes;
  return batch;
}

const bones = [.08,.30,.57,.789,.91,1];
const cos = Math.cos, sin = Math.sin;

// Preserve bone length through the upstroke. The hand lags the elbow,
// sweeps aft on recovery and fans out again before the power stroke.
function articulate(p, reach, lift, sweep) {
  for (let j = 1; j < bones.length; j++) {
    const phase = p.beat + .63 - .35*j;
    const angle = .34 - .116*j + p.effort*(.56+.11*j)*sin(phase);
    const tuck = p.effort*(.5+.5*cos(phase))*Math.max(0,j-1)*.27;
    const length = bones[j] - bones[j-1], span = length*cos(angle);
    reach[j] = reach[j-1] + span*cos(tuck) - length;
    lift[j] = lift[j-1] + length*sin(angle);
    sweep[j] = sweep[j-1] - span*sin(tuck);
  }
}

function paint(batch, p, reach, lift, sweep) {
  const points = batch.shapes[p.palette].points;
  const { xyz, rgba } = batch;
  let a = batch.count * batch.stride * 3, b = batch.count++ * batch.stride * 4;
  const cy = cos(p.yaw), sy = sin(p.yaw), cb = cos(p.bank), sb = sin(p.bank);
  const cp = cos(p.pitch), sp = sin(p.pitch);
  const light = .91 + .08*cos(p.yaw+.97), rim = .14*sin(p.yaw+.97) - .18*sb;
  if (p.bird) articulate(p, reach, lift, sweep);
  else {
    for (let i = 1; i <= 2; i++) {
      const angle = p.fold + p.effort*sin(p.beat - (i-1)*.32);
      reach[i] = cos(angle);
      lift[i] = sin(angle);
    }
  }
  for (let k = 0; k < points.length; k++) {
    const v = points[k], side = v.x < 0 ? -1 : 1;
    let x = v.x, y = v.y, z = v.z, glow = light;
    if (v.joint) {
      if (p.bird) {
        const j = Math.floor(v.joint), next = Math.ceil(v.joint), t = v.joint-j;
        x += side*(reach[j]+t*(reach[next]-reach[j]));
        y += lift[j]+t*(lift[next]-lift[j]);
        z += sweep[j]+t*(sweep[next]-sweep[j]);
        glow += side*rim - .22*lift[j];
      } else {
        const c = reach[v.joint], s = lift[v.joint], d = Math.abs(v.x)-.034;
        x = side*(.034 + d*c - y*s);
        y = d*s + y*c;
        glow += side*rim*s + .2*c;
      }
    }
    const u = cb*x-sb*y, up = sb*x+cb*y, w = cp*z-sp*up;
    xyz[a++] = p.x+p.size*(cy*u+sy*w);
    xyz[a++] = p.y+p.size*(sp*z+cp*up);
    xyz[a++] = p.z+p.size*(cy*w-sy*u);
    rgba[b++] = Math.min(1, v.r*glow);
    rgba[b++] = Math.min(1, v.g*glow);
    rgba[b++] = Math.min(1, v.b*(.33+.67*glow));
    rgba[b++] = v.alpha*p.alpha;
  }
}

// Project along the map's key light. A diffuse penumbra surrounds two
// tapered wings. Sample the same triangulated floor as the walking actor.
const contour = [[0,.55],[.32,.4],[.78,.31],[1,.02],[.78,-.29],[.26,-.37],[0,-.66],
  [-.26,-.37],[-.78,-.29],[-1,.02],[-.78,.31],[-.32,.4]];
function makeShadows() {
  const indices = [];
  for (let i = 1; i <= 12; i++) {
    const j = i%12+1;
    indices.push(0,i,j,i,i+12,j+12,i,j+12,j);
  }
  return pool('Wing shadows', 12, 25, indices, false);
}

function shadow(batch, p, data, shade) {
  const h = p.y - data.heightAt(p.x,p.z);
  if (h > 5.4) return;
  const x = p.x+.72*h, z = p.z+.48*h;
  const radius = p.size*(p.bird ? 1.04 : .83) + h*.05;
  if (x < radius || z < radius || x+radius > data.width-1 || z+radius > data.height-1) return;
  const { xyz, rgba } = batch;
  let a = batch.count*75, b = batch.count++*100;
  const c = cos(p.yaw), s = sin(p.yaw);
  const alpha = p.alpha * shade * (p.bird ? .29 : .245) * Math.max(0,1-h/5.4);
  for (let j = 0; j < 25; j++) {
    const scale = j === 0 ? 0 : j <= 12 ? .48 : 1;
    const v = contour[(j+11)%12];
    const u = radius*scale*v[0]*(p.bird ? 1-.21*p.effort : 1-.36*p.fold);
    const f = radius*scale*v[1];
    const px = x+c*u+s*f, pz = z+c*f-s*u;
    xyz[a++] = px;
    xyz[a++] = data.heightAt(px,pz)+.017;
    xyz[a++] = pz;
    rgba[b++] = .009;
    rgba[b++] = .019;
    rgba[b++] = .024;
    rgba[b++] = j === 0 ? alpha : j <= 12 ? alpha*.65 : 0;
  }
}

export function createLifeBatches(scene, data) {
  const near = flight('Silk swallowtails', 7, [0,1,2].map(i => swallowtail(i,true)));
  const far = flight('Meadow swallowtails', 7, [0,1,2].map(i => swallowtail(i,false)));
  const swallows = flight('Chestnut swallows', 3, [riverBird(false)]);
  const egrets = flight('White egrets', 2, [riverBird(true)]);
  const shadows = makeShadows();
  const batches = [near,far,swallows,egrets,shadows];
  const reach = new Float32Array(6), lift = new Float32Array(6), sweep = new Float32Array(6);
  for (const batch of batches) scene.addChild(batch.mesh);
  return {
    emit(p, detail, shade) {
      const batch = p.bird ? (p.egret ? egrets : swallows) : (detail ? near : far);
      paint(batch,p,reach,lift,sweep);
      if (shade > .02) shadow(shadows,p,data,shade);
    },
    finish() {
      for (const batch of batches) batch.finish();
    },
    dispose() {
      for (const batch of batches) batch.dispose();
    },
  };
}
