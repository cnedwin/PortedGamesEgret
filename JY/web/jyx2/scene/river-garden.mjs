import {
  InstancedMesh3D, Object3D, createCustomShader3D, createLambertMaterial3D, mat4Compose, quatFromEuler,
} from '@egret/engine/world3d';
import { gardenGeometry } from './river-garden-form.mjs';
import { growPatch, patchSize } from './river-garden-patches.mjs';

// Fixed pools, shared across all visible patches. No shadow-only draws.
const limits = { daisy:12, bell:11, silvergrass:15, sedge:25, fern:8, shale:7, maple:7 };
const wind = `vec3 customVertex(vec3 world, vec3 local, vec3 normal, vec2 uv, vec4 color) {
  if (uv.y < 0.0 || uCustom[0].y == 0.0) return world;
  float time = uCustom[0].x;
  float phase = dot(world.xz,vec2(.24,.16));
  float wave = .54*sin(.73*time+2.3*phase) + .46*sin(1.13*time-phase);
  float ripple = sin(3.8*time+dot(world,vec3(2.1,3.4,-2.8)));
  float bend = smoothstep(.025,1.05,local.y);
  world.xz += bend * (vec2(.056,.039)*wave + vec2(-.012,.017)*ripple*bend);
  return world;
}`;

// The engine supplies Lambert lighting, shadow reception and distance fog.
// Catch the backlight on the thin edges without brightening the root mass.
const glaze = `vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  float thin = max(0.0,uv.y);
  float rim = 1.0-abs(dot(normal,normalize(uCameraPosition.xyz-world)));
  float sun = abs(dot(normal,vec3(-.54,.75,-.36)));
  float vein = 1.0-smoothstep(.0,.18,abs(uv.x));
  lit.rgb *= mix(vec3(.84,.96,1.06),vec3(1.05,1.02,.92),sun);
  lit.rgb += thin*(.035*vein+.13*rim*rim*(.25+.75*sun))*vec3(1.0,.68,.22);
  return lit;
}`;

function batch(root,material,name) {
  const geometry = gardenGeometry(name);
  const mesh = new InstancedMesh3D(geometry,material,limits[name]);
  mesh.name = 'garden-'+name;
  mesh.castShadow = mesh.pickable = mesh.visible = false;
  mesh.count = 0;
  root.addChild(mesh);
  const p = geometry.getAttribute('position').data, leaf = name === 'maple';
  let radius = 0;
  for (let i=0; i<p.length; i+=3) {
    radius = Math.max(radius,Math.hypot(p[i],leaf ? p[i+1] : 0,p[i+2]));
  }
  // The two nearly perpendicular wind components displace by less than .072.
  // A falling leaf also swings through a small horizontal ellipse.
  const travel = leaf ? .214 : name === 'shale' ? 0 : .073;
  // Even at the smallest visible scale, pad the culling sphere by the
  // full wind travel. Falling leaves move via their instance transforms.
  if (!leaf) mesh.boundsScale += travel/(minSize*geometry.boundingSphere[3]);
  return { mesh, radius, travel, height:geometry.boundingBox[4], nearby:[] };
}

function smooth(t) {
  t = Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

const byDistance = (a,b) => a.distance-b.distance;
const right = .824, front = .566, minSize = .041;

export function createRiverGarden(scene,data,world) {
  const root = new Object3D(), forms = {}, batches = [], patches = new Map();
  root.name = 'river-garden';
  const material = createLambertMaterial3D({ name:'river-garden', vertexColors:true, side:'double' });
  material.shader = createCustomShader3D({ key:'river-garden', glslVertex:wind, glsl:glaze });
  material.touch();
  const uniforms = material.shader.uniforms;
  const matrix = new Float32Array(16), rotation = new Float32Array(4);
  const position = new Float32Array(3), scale = new Float32Array(3);
  let column, row, lastX, lastZ, lastRange, afloat, still, disposed = false;

  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    patches.clear();
    const failures = [];
    for (const resource of [material,...batches.map(b => b.mesh.geometry)]) {
      try { resource.dispose(); } catch (error) { failures.push(error); }
    }
    root.removeChildren();
    batches.length = 0;
    for (const name in forms) delete forms[name];
    if (failures.length) throw new AggregateError(failures,'Garden resource cleanup failed');
  }

  try {
    for (const name in limits) batches.push(forms[name] = batch(root,material,name));
    scene.addChild(root);
  } catch (error) {
    dispose();
    throw error;
  }

  // A satellite can lie up to 1.6 tiles beyond its anchor. Keep two
  // five-tile strips in each direction, even on a diagonal crossing.
  function track(x,z) {
    const cx = Math.floor((x+.5)/patchSize), cz = Math.floor((z+.5)/patchSize);
    if (column === cx && row === cz) return;
    column = cx;
    row = cz;
    for (const [key,patch] of patches) {
      if (Math.abs(patch.x-cx)>2 || Math.abs(patch.z-cz)>2) patches.delete(key);
    }
    for (let j=cz-2; j<=cz+2; j++) for (let i=cx-2; i<=cx+2; i++) {
      const key = i+','+j;
      if (!patches.has(key)) patches.set(key,{x:i,z:j,plants:growPatch(data,world.layers,forms,i,j)});
    }
  }

  // Reuse the previous slot while its transform is unchanged. The single
  // scratch matrix also serves the loose leaves when the camera is still.
  function place(mesh,index,plant,x,y,z,pitch,yaw,roll,size) {
    position[0] = x;
    position[1] = y;
    position[2] = z;
    const previous = mesh.instanceMatrices, offset = index*16;
    if (mesh !== forms.maple.mesh && previous[offset+5] === Math.fround(size)
      && previous[offset+12] === position[0] && previous[offset+13] === position[1]
      && previous[offset+14] === position[2]) return;
    quatFromEuler(rotation,pitch,yaw,roll);
    mat4Compose(matrix,position,rotation,scale.fill(size));
    mesh.setMatrixAt(index,matrix);
    const colors = mesh.instanceColors, rgb = plant.rgb;
    if (!colors || colors[index*3] !== Math.fround(rgb[0]) || colors[index*3+1] !== Math.fround(rgb[1])
        || colors[index*3+2] !== Math.fround(rgb[2])) mesh.setColorAt(index,rgb[0],rgb[1],rgb[2]);
  }

  function select(x,z,range,sailing) {
    const wide = smooth((range-1.02)/.38);
    const span = 1-.49*wide;
    const cx = x+front, cz = z+right;
    const feet = data.heightAt(x,z);
    const slope = .45+.23*(range-.67);
    const guard = sailing ? 1.66 : .57;
    track(cx,cz);
    for (const form of batches) form.nearby.length = 0;
    for (const patch of patches.values()) for (const plant of patch.plants) {
      const dx = plant.x-x, dz = plant.z-z;
      const side = right*dx-front*dz, depth = front*dx+right*dz;
      const distance = (side/(8.6*span))**2+((depth-1)/(6.85*span))**2;
      if (distance >= 1) continue;
      plant.distance = distance;
      // Protect both the boot circle and the sightline to the camera.
      // Taller stalks on rising ground need a longer clear corridor.
      const height = plant.form === forms.maple ? 2 : plant.form.height*plant.scale;
      const reach = Math.max(0,(plant.y+height-feet)/slope);
      const beyond = depth-Math.max(0,Math.min(depth,reach));
      const gap = Math.hypot(side,beyond)-plant.radius-guard;
      plant.size = plant.scale*smooth(gap/.72)*(1-wide);
      plant.form.nearby.push(plant);
    }
    for (const form of batches) {
      const { nearby, mesh } = form;
      // Let the first excluded distance contract the feathered rim. Two
      // plants trading their last slot both reach zero at the crossing.
      let edge = 1;
      if (nearby.length > mesh.capacity) {
        nearby.sort(byDistance);
        edge = nearby[mesh.capacity].distance;
        nearby.length = mesh.capacity;
      }
      let count = 0;
      for (const p of nearby) {
        p.size *= smooth((edge-p.distance)/(.40*edge));
        if (p.size < minSize || form === forms.maple) continue;
        place(mesh,count++,p,p.x,p.y,p.z,0,p.yaw,0,p.size);
      }
      mesh.count = count;
      mesh.visible = count > 0;
    }
  }

  function fall(time) {
    const {mesh,nearby} = forms.maple;
    let count = 0;
    for (const p of nearby) {
      const cycle = (time*(.158+.009*p.yaw)+p.yaw) % 1;
      const size = p.size*smooth(cycle*7)*smooth((1-cycle)*5);
      if (size < minSize) continue;
      const a = p.yaw+cycle*13;
      const x = p.x+.17*Math.sin(a), z = p.z+.12*Math.cos(a*.83);
      const y = data.heightAt(x,z)+.035+(1-cycle)*1.54;
      place(mesh,count++,p,x,y,z,.62*Math.sin(a*1.5),a*.64,.51*Math.cos(a),size);
    }
    mesh.count = count;
    mesh.visible = count > 0;
  }

  function update(x,z,range,time,sailing,reduced) {
    if (disposed) return;
    uniforms[0] = reduced ? 0 : time;
    uniforms[1] = reduced ? 0 : 1;
    const changed = x !== lastX || z !== lastZ || range !== lastRange || sailing !== afloat || reduced !== still;
    lastX = x;
    lastZ = z;
    lastRange = range;
    afloat = sailing;
    still = reduced;
    if (range >= 1.4) {
      if (root.visible) {
        root.visible = false;
        column = row = undefined;
        patches.clear();
        for (const { mesh,nearby } of batches) {
          nearby.length = mesh.count = 0;
          mesh.visible = false;
        }
      }
      return;
    }
    root.visible = true;
    if (changed) select(x,z,range,sailing);
    if (!reduced) fall(time);
  }
  return { update, dispose };
}
