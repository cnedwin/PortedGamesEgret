import { Attribute3D, createGeometry3D } from '@egret/engine/world3d';
import { build, mix, rgb, shade } from './shapes.mjs';
import { dressDetails, headDetails, limbDetails, weaponDetails } from './figure-details.mjs';

import { brocade } from './figure-silk.mjs';

const weight = (bone) => [[bone, 1]];

/** Assemble flexible surfaces and rigid accessories into the same skinned draw. */
function skinWriter() {
  const positions = [], uvs = [], normals = [], colors = [], indices = [], joints = [], weights = [];
  const putWeights = (shares) => {
    for (let j = 0; j < 4; j++) {
      joints.push(shares[j]?.[0].index ?? 0);
      weights.push(shares[j]?.[1] ?? 0);
    }
  };
  const vertex = (at, normal, color, shares, uv) => {
    positions.push(...at);
    normals.push(...normal);
    colors.push(...rgb(color));
    if (uv) uvs.push(...uv);
    else uvs.push(.75 + .42 * at[0] + .16 * at[2], .518 + .049 * at[1]);
    putWeights(shares);
  };
  // Rings are ordered from the hem upwards. Color can follow the angle round the body.
  function tube(rings, segments = 12, cap = true) {
    const start = positions.length / 3;
    for (let r = 0; r < rings.length; r++) {
      const [x, y, z, rx, rz, color, share] = rings[r];
      const before = rings[Math.max(0, r - 1)];
      const after = rings[Math.min(rings.length - 1, r + 1)];
      const dy = after[1] - before[1] || .001;
      for (let k = 0; k < segments; k++) {
        const angle = k * Math.PI * 2 / segments;
        const side = Math.sin(angle), front = Math.cos(angle);
        const px = x + side * rx, pz = z + front * rz;
        const nx = side / rx, nz = front / rz;
        const ny = -(nx * (after[0] - before[0] + side * (after[3] - before[3])) + nz * (after[2] - before[2] + front * (after[4] - before[4]))) / dy;
        const length = Math.hypot(nx, ny, nz);
        const tone = typeof color === 'function' ? color(angle, side, front) : color;
        vertex([px, y, pz], [nx / length, ny / length, nz / length], tone, typeof share === 'function' ? share(side, front) : share);
        if (r) {
          const a = start + (r - 1) * segments + k;
          const b = start + (r - 1) * segments + (k + 1) % segments;
          indices.push(a, b, a + segments, b, b + segments, a + segments);
        }
      }
    }
    if (!cap) return;
    for (const row of [0, rings.length - 1]) {
      const [x, y, z, , , color, share] = rings[row];
      const center = positions.length / 3;
      const top = row !== 0;
      vertex([x, y, z], [0, top ? 1 : -1, 0], typeof color === 'function' ? color(0, 0, 1) : color, typeof share === 'function' ? share(0, 1) : share);
      for (let k = 0; k < segments; k++) {
        const a = start + row * segments + k;
        const b = start + row * segments + (k + 1) % segments;
        if (top) indices.push(center, a, b);
        else indices.push(center, b, a);
      }
    }
  }
  // Sewn cloth panels have a separate reverse face so hems and lining are visible.
  function panel(rows, sides = [1, -1]) {
    const width = rows[0].length;
    for (const face of sides) {
      const start = positions.length / 3;
      for (let r = 0; r < rows.length; r++) {
        for (let k = 0; k < width; k++) {
          const [at, tone, shares, lining, uv] = rows[r][k];
          const before = rows[r][Math.max(0, k - 1)][0], after = rows[r][Math.min(width - 1, k + 1)][0];
          const low = rows[Math.max(0, r - 1)][k][0], high = rows[Math.min(rows.length - 1, r + 1)][k][0];
          const dx = after[0] - before[0], dy = after[1] - before[1], dz = after[2] - before[2];
          const vx = high[0] - low[0], vy = high[1] - low[1], vz = high[2] - low[2];
          const normal = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx];
          const scale = face / (Math.hypot(...normal) || 1);
          vertex(at, normal.map(value => value * scale), face === 1 ? tone : lining ?? shade(tone, .66), shares, uv);
          if (r && k) {
            const d = start + r * width + k, c = d - 1, b = d - width, a = b - 1;
            if (face === 1) indices.push(a, b, c, b, d, c);
            else indices.push(a, c, b, b, c, d);
          }
        }
      }
    }
  }
  // Bind each group to its bone in the rest pose. One rigid part is one weight.
  function rigid(bone, parts) {
    if (!parts.length) return;
    const geometry = build(parts);
    const at = bone.matrixWorld;
    const p = geometry.getAttribute('position').data;
    const start = positions.length / 3;
    for (let i = 0; i < p.length; i += 3) {
      positions.push(p[i] + at[12], p[i + 1] + at[13], p[i + 2] + at[14]);
      uvs.push(.75, .55);
      putWeights([[bone, 1]]);
    }
    for (const value of geometry.getAttribute('normal').data) normals.push(value);
    for (const value of geometry.getAttribute('color').data) colors.push(value);
    for (const index of geometry.index.data) indices.push(start + index);
  }
  return {
    tube, panel, rigid,
    // Scale the complete portrait around the chin, preserving the neckline
    // and the relative positions of headwear, brows and facial hair.
    portrait(scale, build) {
      const first = positions.length;
      build();
      for (let i = first; i < positions.length; i += 3) {
        positions[i] *= scale;
        positions[i+1] = 1.541 + (positions[i+1] - 1.541) * scale;
        positions[i+2] *= scale;
      }
    },
    geometry() {
      const geometry = createGeometry3D({ positions, normals, colors, uvs, indices });
      geometry.setAttribute('joints', new Attribute3D(new Uint16Array(joints), 4));
      geometry.setAttribute('weights', new Attribute3D(new Float32Array(weights), 4));
      return geometry;
    },
  };
}

/** Layered robe surfaces sit on the same joint positions as the motion clips. */
export function createFigureGeometry(style, rig, weapon, quality) {
  const { body, chest, head, armL, armR, legL, legR, grip, clothFront, clothBack } = rig;
  const { outer, inner, belt, trim, ink, skin, sleeve, hem, w, cut, rank, seed } = style;
  const cloth = skinWriter();
  const low=quality==='low';
  const around = low ? 10 : 14;
  const silk = brocade(style.school);
  const folds = (color, count = 4) => (a, side, front) => shade(color, .95 + .13 * Math.cos(a * count + seed) + .08 * front);
  const coat = folds(outer);
  const lapels = (spread, offset) => (a, side, front) => {
    if (front < .47) return coat(a, side, front);
    const edge = Math.abs(side - offset);
    if (edge < spread) return mix(inner, outer, .28);
    if (edge < spread + .23) return mix(trim, outer, .48);
    return coat(a, side, front);
  };
  cloth.tube([
    [0, .92, 0, .162 * w, .117 * w, ink, weight(body)],
    [0, .97, 0, .154 * w, .119 * w, outer, [[body, .8], [chest, .2]]],
    [0, 1.06, 0, .151 * w, .119 * w, coat, [[body, .4], [chest, .6]]],
    [0, 1.17, .006, .168 * w, .13 * w, lapels(.06, -.31), weight(chest)],
    [0, 1.30, .002, .194 * w, .141 * w, lapels(.2, -.17), weight(chest)],
    [0, 1.42, -.005, .202 * w, .121 * w, lapels(.40, .04), weight(chest)],
    [0, 1.474, 0, .100 * w, .086 * w, lapels(.61, .1), weight(chest)],
    [0, 1.505, .001, .057, .055, inner, weight(chest)],
  ], around,false);
  // Raised stand collar and crossed lapels. The inner edge follows the
  // breast contour, keeping a visible cloth boundary around the neck.
  const collar = mix(outer, ink, .43);
  cloth.tube([
    [0,1.451,0,.131*w,.096*w,collar,weight(chest)],
    [0,1.475,0,.097,.082,shade(outer,.9),weight(chest)],
    [0,1.507,0,.071,.063,trim,weight(chest)],
    [0,1.518,0,.057,.054,inner,weight(chest)],
  ],around,false);
  const lapelSides = cut === 'kasaya' || cut === 'lotus' ? [] : [-1,1];
  for (const sign of lapelSides) {
    const near = sign>0;
    const edge = [
      [near ? .955 : 1.283,near ? -.108 : 0,near ? .090 : .131],
      [near ? 1.186 : 1.334,near ? -.052 : .019,.139],
      [1.348,.026,.141],[1.423,.06,.113],[1.466,.064,.072],[1.487,.047,.056],[1.502,.038,.043],
    ];
    cloth.panel(edge.map(([y,x,z],i)=>[-1,-.72,.32,.77,1].map((t,k)=>{
      const dye=[ink,mix(trim,ink,.19),near?collar:inner,near?shade(outer,.92):shade(inner,.84),trim][k];
      const point=[(x*sign+.036*t)*w,y-t*sign*.008,z*w+.004*(near ? 2 : 0)+.002*(1-t*t)-t*x*.26*sign];
      return [point,dye,i===0&&near?[[body,.35],[chest,.65]]:weight(chest)];
    })),[1]);
  }
  // Inner robe: let the skirt part toward the stepping leg rather than rotate as a solid cone.
  const skirt = (amount) => (side, front) => {
    const left = Math.max(0, Math.min(1, .5 + side * 1.35));
    const swing = amount * (Math.abs(front) > .5 ? .10 : .07);
    return [[body, 1 - amount], [legL.hip, (amount - swing) * left], [legR.hip, (amount - swing) * (1 - left)], [front > 0 ? clothFront : clothBack, swing]];
  };
  const under = cut === 'hidden' || cut === 'flame' ? shade(outer, .60) : mix(inner, outer, .4);
  cloth.tube([
    [0, hem + .02, 0, .211 * w, .15 * w, shade(under, .68), skirt(.95)],
    [0, hem + .064, 0, .216 * w, .155 * w, folds(under, 6), skirt(.95)],
    [0, hem + .19, 0, .202 * w, .146 * w, folds(under, 6), skirt(.91)],
    [0, .79, 0, .182 * w, .138 * w, folds(under, 6), skirt(.69)],
    [0, .93, 0, .161 * w, .118 * w, under, weight(body)],
  ], around, false);

  // A double front overlap and a divided back. Separate lower panels swing with the knees and sash.
  for (const sign of [-1, 1]) {
    for (const facing of [-1, 1]) {
      const drapeBone = facing > 0 ? clothFront : clothBack;
      const leg = sign > 0 ? legL.hip : legR.hip;
      const rows = [
        [hem + .012, .255, .201, .80, .18],
        [hem + .048, .265, .208, .80, .18],
        [hem + .18, .229, .202, .74, .21],
        [.82, .196, .163, .54, .20],
        [.951, .153, .124, 0, 0],
      ];
      const columns = [0, .08, .42, .77, .91, 1];
      if (sign * facing < 0) columns.reverse();
      cloth.panel(rows.map(([y, width, depth, followLeg, followCloth], row) => columns.map((t) => {
        const tail = row < 3 ? (.046 * Math.cos(t * 8 + seed) + sign * .016 + (facing < 0 ? -.025 : 0)) * (1 - row * .19) : 0;
        const x = sign * w * (t * width - .021 * (1 - t));
        const z = facing * (depth * (1 - t * t * .80) + (t===.42 ? .013 : 0) + .004*sign*(1-t))*w;
        const border = row === 1 || t === .08 || t === .91;
        const color = border ? mix(trim,outer,.41) : row === 0 ? shade(outer,.62) : shade(outer, t === .42 ? 1.27 : .97 + .16 * t);
        return [[x, y + tail, z], color, [[body, 1 - followLeg - followCloth], [leg, followLeg], [drapeBone, followCloth]], inner,silk(t,[0,.076,.40,.83,1][row])];
      })), facing > 0 ? [1, -1] : [-1, 1]);
    }
  }

  // Folds at elbows, a lined cuff, then wrapped forearms.
  for (const arm of [armL, armR]) {
    const { shoulder, elbow } = arm;
    const x = shoulder.position[0];
    const fitted = sleeve < .9;
    const cuff = fitted ? .955 : .869;
    const wrap = cut === 'kasaya' || cut === 'lotus' ? inner : shade(ink, 1.12);
    cloth.tube([
      [x, .809, .005, .033, .034, wrap, weight(elbow)],
      [x, .829, .003, .038, .039, trim, weight(elbow)],
      [x, cuff - .02, 0, .041, .041, wrap, weight(elbow)],
      [x, cuff, 0, .051 * sleeve, .054 * sleeve, shade(inner, .87), weight(elbow)],
      [x, cuff + .014, 0, .069 * sleeve, .072 * sleeve, trim, weight(elbow)],
      [x, cuff + .04, -.005, .073 * sleeve, .075 * sleeve, coat, weight(elbow)],
      [x, 1.084, 0, .067 * sleeve, .071 * sleeve, coat, [[shoulder, .22], [elbow, .78]]],
      [x, 1.145, -.004, .065, .070, folds(shade(outer,.85)), [[shoulder, .55], [elbow, .45]]],
      [x, 1.19, 0, .070, .073, folds(shade(outer,.88)), [[shoulder, .92], [elbow, .08]]],
      [x, 1.323, -.004, .075, .082, coat, weight(shoulder)],
      [x*.95, 1.404, -.005, .074, .076, coat, [[shoulder, .74], [chest, .26]]],
      [x*.81, 1.454, -.005, .047, .046, shade(outer,1.07), [[shoulder, .43], [chest, .57]]],
    ], low?9:11,false);
  }
  for (const { hip, knee } of [legL, legR]) {
    const x = hip.position[0];
    const shoe = cut === 'kasaya' || cut === 'lotus' ? shade(inner, .72) : ink;
    const trousers = mix(ink, outer, .40);
    cloth.tube([
      [x, .061, 0, .047, .051, shoe, weight(knee)],
      [x, .113, 0, .053, .054, shoe, weight(knee)],
      [x, .22, 0, .056, .055, shoe, weight(knee)],
      [x, .251, 0, .061, .061, trim, weight(knee)],
      [x, .271, 0, .066, .061, trousers, weight(knee)],
      [x, .408, -.011, .060, .060, mix(trousers,under,.38), [[hip, .19], [knee, .81]]],
      [x, .478, 0, .060, .062, mix(trousers,under,.48), [[hip, .58], [knee, .42]]],
      [x, .555, 0, .066, .063, shade(under,.84), [[hip, .95], [knee, .05]]],
      [x, .90, 0, .069, .066, shade(under,.80), weight(hip)],
    ], low?8:9,false);
  }

  // Bind the collar end to the chest. Nodding or turning the head no
  // longer separates a rigid tube from the robe.
  cloth.tube([
    [0, 1.455, 0, .061, .061, shade(skin,.67), weight(chest)],
    [0, 1.503, .002, .045, .048, shade(skin,.75), [[chest,.65],[head,.35]]],
    [0, 1.549, .002, .042, .049, shade(skin,.78), weight(head)],
    [0, 1.59, .008, .053, .061, shade(skin,.75), weight(head)],
  ], 10, false);
  dressDetails(cloth, rig, style);
  cloth.portrait(style.shaved ? 1.17 : 1.13, () => headDetails(cloth, head, style, quality));
  const held = weaponDetails(weapon, style, quality === 'low');
  limbDetails(cloth, rig, style, held.length > 0);
  cloth.rigid(grip, held);
  return cloth.geometry();
}
