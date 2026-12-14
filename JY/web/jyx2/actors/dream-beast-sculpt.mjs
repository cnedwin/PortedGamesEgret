import { Attribute3D, Mesh3D, Skeleton3D, createGeometry3D, createStandardMaterial3D, setColor3D } from '@egret/engine/world3d';
import { TAU, add, cross, dot, mix, mul, rig, rotate, sub, turn, unit } from './dream-beast-rig.mjs';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
export const ink = 0x10131e, ivory = 0xffedc8, gold = 0xe4ae56, wine = 0x551b30;
export const blend = (a, b, t) => [a, b, t];
const swatches = new Map();
function linear(color) {
  if (typeof color !== 'number') return color;
  if (!swatches.has(color)) swatches.set(color, setColor3D([], color));
  return swatches.get(color);
}
export const tint = (a, t) => mul(linear(a), t);
export const row = (...colors) => i => colors[i];
const signed = (x, power) => Math.sign(x) * Math.abs(x) ** power;
const at = (p, a, x, b, y) => add(p, add(mul(a, x), mul(b, y)));

// A live skin only needs the packed geometry and material. Build its disposer
// outside sculpt() so it cannot keep the temporary vertex arrays alive.
function skinAsset(scene, animations, geometry, material) {
  return { scene, animations, dispose() {
    try { geometry.dispose(); }
    finally { material.dispose(); }
  } };
}

// One indexed, opaque skin per animal. Sections are [x,y,z,width,depth]
// in bind space. Transport the width axis to keep the paint continuous
// around the tight bends in tails, tendrils and the python's coils.
export function sculpt(name) {
  const { scene, bones, bone, bake } = rig(name);
  const positions = [], colors = [], joints = [], weights = [], indices = [];
  function vertex(p, color, skin) {
    const index = positions.length / 3;
    positions.push(...p);
    colors.push(...linear(color));
    if (Array.isArray(skin)) {
      const [a, b, t] = skin;
      joints.push(a.i, b.i, 0, 0);
      weights.push(1 - t, t, 0, 0);
    } else {
      joints.push(skin.i, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    return index;
  }

  function sweep(skin, paint, sections, n, width, fixed, power) {
    const frames = [];
    let u = width, last;
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i], p = section.slice(0, 3), a = section[3], b = section[4] ?? a;
      const t = fixed ?? unit(sub(sections[i + 1] ?? section, sections[i - 1] ?? section));
      if (typeof width === 'function') u = unit(width(i, t));
      if (Math.abs(dot(t, u)) > .999) u = Math.abs(t[1]) > .9 ? Z : Y;
      const v = unit(cross(t, u));
      u = cross(v, t);
      const w = typeof skin === 'function' ? skin(i) : skin;
      const point = a === 0;
      const first = positions.length / 3;
      const frame = { p, u, v, t, a, b, w, first, point };
      frames.push(frame);
      for (let j = 0; j < (point ? 1 : n); j++) {
        const x = Math.cos(j * TAU / n), y = Math.sin(j * TAU / n);
        const color = typeof paint === 'function' ? paint(i, x, y, j) : paint;
        vertex(at(p, u, a * signed(x, power), v, b * signed(y, power)), color, w);
      }
      if (last) {
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          if (!last.point) indices.push(last.first + j, last.first + k, point ? first : first + j);
          if (!point) indices.push(first + k, first + j, last.point ? last.first : last.first + k);
        }
      }
      last = frame;
    }
    return frames;
  }

  const tube = (skin, color, sections, n = 8, axis = X) => sweep(skin, color, sections, n, axis, null, 1);
  const loft = (skin, color, sections, n = 12, power = 1) => sweep(skin, color, sections, n, X, Z, power);

  function oval(skin, color, center, [a, b, c], n = 10, angles = []) {
    const q = turn(...angles), axis = rotate(Z, q);
    const rings = Math.max(4, Math.round(n / 4) * 2), sections = [];
    for (let i = 0; i <= rings; i++) {
      const theta = i * Math.PI / rings, r = i === rings ? 0 : Math.sin(theta);
      sections.push([...add(center, mul(axis, -c * Math.cos(theta))), a * r, b * r]);
    }
    sweep(skin, color, sections, n, rotate(X, q), axis, 1);
  }

  // A lock has a broad root, a lighter folded face and a swept, pointed end.
  function lock(skin, color, root, bend, tip, width, depth = width * .53, axis = X) {
    tube(skin, (i, x) => tint(color, [.54, .78, 1.03, 1.14][i] * (1 - .22 * Math.abs(x))),
      [[...root, width * .52, depth * .7], [...mix(root, bend, .69), width, depth],
        [...bend, width * .83, depth * .82], [...tip, 0]], 6, axis);
  }

  // Convex kite with a raised keel and a darker trailing lip. The base is
  // buried in the skin. The two tangent vectors include their half lengths.
  function plate(skin, color, center, across, along, height, lip = tint(color, .53)) {
    const normal = unit(cross(across, along));
    const pt = (x, y, z, c) => vertex(add(at(center, across, x, along, y), mul(normal, z * height)), c, skin);
    const a = pt(0, -.97, .04, lip), b = pt(.97, -.16, 0, lip), c = pt(.77, .42, .12, color);
    const d = pt(0, 1, .26, tint(color, 1.2)), e = pt(-.77, .42, .12, color), f = pt(-.97, -.16, 0, lip);
    const ridge = pt(0, -.12, 1, tint(color, 1.32));
    indices.push(a,b,ridge, b,c,ridge, c,d,ridge, d,e,ridge, e,f,ridge, f,a,ridge);
  }

  function scales(frame, theta, width, length, height, color, lip) {
    const { p, u, v, t, a, b, w } = frame, x = Math.cos(theta), y = Math.sin(theta);
    const surface = at(p, u, a * x, v, b * y);
    const lateral = unit(add(mul(u, -a * y), mul(v, b * x)));
    const inset = Math.min(height * .62, width * width / (2 * Math.min(a, b)));
    plate(w, color, add(surface, mul(cross(lateral, t), -inset)), mul(lateral, width), mul(t, length), height + inset, lip);
  }

  // Recessed socket, enamel iris, pupil and two highlights, all turned
  // toward the eye's own optical axis. Positive pitch looks down.
  function eye(skin, center, radius, yaw, pitch, iris, pupil = .23) {
    const q = turn(pitch, yaw);
    function layer(x, y, z, a, b, c, color, n) {
      oval(skin, color, add(center, rotate(mul([x, y, z], radius), q)),
        mul([a, b, c], radius), n, [pitch, yaw]);
    }
    layer(0, 0, -.16, 1.26, 1.12, .78, ink, 12);
    layer(0, 0, .14, 1, .91, .7, iris, 12);
    layer(0, 0, .66, pupil, .75, .26, ink, 10);
    layer(-.25, .39, .81, .18, .17, .13, 0xfffdf2, 6);
    layer(.36, -.28, .79, .088, .088, .06, ivory, 6);
  }

  function finish(lengths, animate, roughness) {
    const animations = bake(lengths, animate);
    const geometry = createGeometry3D({ positions, colors, indices });
    geometry.setAttribute('joints', new Attribute3D(Uint16Array.from(joints), 4));
    geometry.setAttribute('weights', new Attribute3D(Float32Array.from(weights), 4));
    const normals = geometry.getAttribute('normal').data, paint = geometry.getAttribute('color').data;
    // A cool reflected band above the contact shadow keeps the underside
    // readable even under the warm directional light of indoor arenas.
    for (let i = 0; i < paint.length; i += 3) {
      const up = normals[i + 1], ground = Math.min(1, positions[i + 1] * 14);
      const k = (.92 + .15 * up) * (.64 + .36 * ground);
      paint[i] *= k;
      paint[i + 1] *= k - .04 * up;
      paint[i + 2] *= k - .11 * up;
    }
    const material = createStandardMaterial3D({ vertexColors: true, roughness, metallic: .055 });
    const mesh = scene.addChild(new Mesh3D(geometry, material));
    mesh.name = name + '.skin';
    scene.updateWorldMatrices(true);
    mesh.bind(new Skeleton3D(bones.map(b => b.node)));
    return skinAsset(scene, animations, geometry, material);
  }

  return { bone, tube, loft, oval, lock, plate, scales, eye, finish };
}
