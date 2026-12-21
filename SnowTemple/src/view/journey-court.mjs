// The relay and dawn gate use the original terrain and obstacle coordinates.
import { Object3D, createCustomShader3D } from '@egret/engine/world3d';
import { ROUNDS, WALLS } from '../rules/arena.mjs';
import { createBuilder, rgb, shade } from './build.mjs';

const char = rgb(0x2d2020), vermilion = rgb(0xc12920), brass = rgb(0xe5a849),
  ink = rgb(0x1b2940), snow = rgb(0xebe6da), silk = rgb(0xeecf8a);

const WIND = `
vec3 customVertex(vec3 p, vec3 localPosition, vec3 normal, vec2 uv, vec4 color) {
    float t = uCustom[0].x;
    float wave = sin(t*3.0 - p.x*2.3 + p.z + p.y*1.3);
    float tip = 0.29 * sin(t*4.3 + p.y*3.8 + p.x*1.26);
    float freeEnd = smoothstep(0.0, 1.0, uv.y);
    return p + vec3(0.081 * tip, 0.052 * wave, (wave + tip) * 0.169) * freeEnd;
}`;

const BROCADE = `
vec4 customFragment(vec4 color, vec3 p, vec3 normal, vec2 uv) {
    vec2 loom = uv * vec2(51.0,104.0);
    float near = 1.0 - smoothstep(0.38,1.05,max(fwidth(loom.x),fwidth(loom.y)));
    float thread = sin(loom.x * 6.283) * 0.086 + sin(loom.y * 6.283) * 0.056;
    float hem = min(uv.x, 1.0-uv.x);
    float stitch = 1.0-smoothstep(0.0,0.012,abs(hem-0.087));
    float fold = sin(uv.x*22.6 + uv.y*6.1);
    float wear = 1.0 - 0.24*smoothstep(0.76,1.0,uv.y);
    vec3 c = color.rgb * (wear + near*thread + fold*0.073);
    return vec4(c + vec3(0.19,0.11,0.038)*stitch, color.a);
}`;

// Follow the same folded surface for both the pennants and their silk embroidery.
function standards(kit, mounts, dawn) {
  const frame = createBuilder(), cloth = createBuilder(), texcoords = [];
  const fine = kit.detail !== 'low';
  function panel(a,b,c,d,tones) {
    cloth.sheet(a,b,c,d,tones);
    for (const pt of [a,b,c,d]) texcoords.push(pt[3],pt[4]);
  }
  const face = dawn ? ink : vermilion, edge = dawn ? brass : char;
  for (const [x, z, base, size] of mounts) {
    const side = Math.sign(x);
    const top = base + size * 2.95;
    frame.limb([x, base - 0.28, z], [x, top + 0.24, z], 0.078, 0.042, { tint: char, sides: 7 });
    // Ribbed leaf finial and bound socket, with the crossbar lashed below.
    for (const s of [-1,1]) {
      const foot = [x,top+0.15,z], shoulder = [x+s*0.106,top+0.298,z];
      const blade = [x+s*0.047,top+0.416,z], peak = [x,top+0.61,z];
      const ridge = [x,top+0.329,z+0.064];
      frame.sheet(foot,shoulder,blade,ridge,{tint:brass,tintB:s===1?silk:shade(brass,0.64)});
      frame.sheet(ridge,blade,peak,[x,top+0.438,z+0.04],{tint:silk,tintB:brass});
    }
    frame.limb([x - side * 0.21, top, z], [x + side * size * 1.26, top, z], 0.051, 0.034,
      { tint: char, tintB: shade(brass,0.64), sides: 6 });
    for (const dy of [-0.113,0.109]) frame.limb([x,top+dy,z],[x,top+dy+0.054,z],0.077,0.084,
      {tint:brass,tintB:shade(brass,0.52),sides:6,caps:false});
    for (const knot of [0.14,0.57,1.02]) {
      const px = x + side * (0.09 + size * knot);
      frame.limb([px-0.036,top,z],[px+0.036,top,z],0.063,0.062,{tint:brass,sides:6,caps:false});
    }
    if (fine) for (const s of [-1,1]) {
      frame.limb([x+0.087*s,top-0.085,z+0.035],[x-0.087*s,top+0.097,z+0.042],
        0.021,0.023,{tint:silk,sides:5,caps:false});
      const tip = x + side*size*1.24;
      frame.limb([tip,top,z],[tip+0.05*s,top-0.338,z+0.048*s],
        0.017,0.034,{tint:vermilion,tintB:shade(vermilion,0.49),sides:4,caps:false});
    }
    const point = (i, j) => {
      const u = i / 12, v = j / 18;
      const tail = j === 18 ? 0.35 * Math.abs(u - 0.5) + 0.14 * (i % 3) : 0;
      return [x + side * (0.09 + u * size + v * v * 0.22),
        top - (v * 1.97 + tail) * size, z + Math.sin(u * 10.0 + v * 1.5) * 0.11 * v, u, v];
    };
    for (let i = 0; i < 12; i++) for (let j = 0; j < 18;) {
      const next = fine || !j || j >= 15 ? j+1 : j+2;
      if (!dawn && j > 14 && (i*7+j*3) % 4 === 1) {
        j = next;
        continue;
      }
      const hem = i === 0 || i === 11 || j === 0 || j === 15;
      const tint = hem ? edge : shade(face, 0.95 + 0.29 * Math.cos(i * 0.77 + j * 0.21));
      panel(point(i,j), point(i+1,j), point(i+1,next), point(i,next), { tint });
      j = next;
    }
    function thread(i, j) {
      const p = point(i, j);
      p[2] += 0.025;
      return p;
    }
    // A bronze roundel around sky (three whole bars) or fire (a split middle bar).
    const arc = (i, r) => thread(6 + r*Math.cos(i*Math.PI/16), 7.7 + r*0.76*Math.sin(i*Math.PI/16));
    for (let i = 0; i < 32; i++) {
      panel(arc(i,4.37), arc(i+1,4.37), arc(i+1,3.97), arc(i,3.97), { tint: brass });
    }
    for (let row = -1; row <= 1; row++) {
      const j = 7.36 + row * 1.38;
      for (let i = 0; i < 6; i++) {
        if (!dawn && !row && (i === 2 || i === 3)) continue;
        const a = 3.51 + i*0.83;
        panel(thread(a,j), thread(a+0.83,j), thread(a+0.83,j+0.71), thread(a,j+0.71), { tint: silk });
      }
    }
    for (const dx of [-1,1]) for (let i = 0; i < 6; i++) {
      const x0 = 6 + dx * i * 0.8, x1 = x0 + dx * 0.8, y = 11.96 - i * 0.33;
      panel(thread(x0, y), thread(x1, y-0.33), thread(x1, y+0.3), thread(x0, y+0.63), { tint: brass });
    }
  }
  kit.mesh('standard-poles', frame, kit.standard({ side: 'double', roughness: 0.53 }));
  const mat = kit.standard({ side: 'double', emissive: dawn ? [0.007, 0.014, 0.034] : [0.038, 0.005, 0.002] });
  mat.shader = createCustomShader3D({ key: 'journey-banner', glslVertex: WIND, glsl: BROCADE });
  const clothMesh = kit.mesh('silk-standards', cloth, mat, kit.root, false);
  // Supply the fabric coordinates across all panels and the applied emblem,
  // fixing the hoist to the pole even while the lower edge moves in the wind.
  const uv = clothMesh.geometry.getAttribute('uv');
  uv.data.set(texcoords);
  uv.touch();
  return mat.shader.uniforms;
}

const EMBERS = `
vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) {
    float t = uCustom[0].x;
    float seed = p.x * 4.1 + p.z * 3.6;
    float w = uv.y;
    float lick = sin(seed + t * 5.3 - w * 7.2);
    float width = 1.0 - abs(uv.x * 2.0 - 1.0 + w * lick * 0.32);
    float grain = sin(seed * 2.91 - w * 6.2 + t * 8.1) * 0.12;
    float f = max(0.0, width - w * (0.72 + grain));
    float a = smoothstep(0.0, 0.36, f) * (1.0 - w) * smoothstep(0.0, 0.12, w);
    return vec4(mix(vec3(1.8,0.093,0.011),vec3(3.6,1.19,0.12),f*f), a);
}`;

function postHouse(kit, stack, burning) {
  const { x, z, r } = stack;
  // Replace only the two sheaves; preserve the map's original wall and light positions.
  const original = kit.tall.findIndex(thing => thing.x === x && thing.z === z);
  kit.hide(kit.tall.splice(original, 1)[0].mesh);
  const b = createBuilder(), windows = createBuilder();
  const w = r * 0.72;
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) {
      b.limb([x + side*w, 0, z + front*w], [x + side*w, 2.33, z + front*w],
        0.13, 0.115, { tint: char });
      b.limb([x + side*w, 1.75, z + front*w], [x + side*w*1.37, 2.15, z + front*w],
        0.063, 0.079, { tint: brass });
    }
    // Charred shutters bracket a backlit paper lattice.
    b.box(x + side*w, 0.38, z, 0.13, 0.8, w * 2, { tint: char });
    b.box(x, 0.38, z + side*w, w*2, 0.8, 0.13, { tint: char });
    b.box(x + side*w, 2.04, z, 0.22, 0.18, w*2.4, { tint: char });
    b.box(x, 2.04, z + side*w, w*2.45, 0.18, 0.22, { tint: char });
    windows.box(x + side*(w-0.03), 1.34, z, 0.036, 1.23, w*2, { tint: [1, 0.31, 0.08] });
    windows.box(x, 1.34, z + side*(w-0.03), w*2, 1.23, 0.036, { tint: [1, 0.37, 0.06] });
    for (let i = -4; i <= 4; i++) {
      b.box(x + side*w, 1.34, z + i*w/5, 0.07, 1.25, 0.052, { tint: char });
      b.box(x + i*w/5, 1.34, z + side*w, 0.052, 1.25, 0.07, { tint: char });
    }
    for (const y of [0.83, 1.63, 1.82]) {
      b.box(x + side*w, y, z, 0.09, 0.06, w*2, { tint: char });
      b.box(x, y, z + side*w, w*2, 0.06, 0.09, { tint: char });
    }
    // A bowed ridge, with a gap in the burning half and exposed rafters under the tiles.
    for (let i = -7; i <= 7; i++) {
      const dx = i * w * 0.218, lift = Math.pow(Math.abs(i) / 7, 3) * 0.34;
      const snapped = burning && side === 1 && Math.abs(i) < 3;
      const tip = [x + dx, 2.13 + lift, z + side*w*1.49];
      b.limb([x + dx, 3.07 + lift * 0.3, z], tip, 0.06, 0.059, { tint: char, sides: 5 });
      if (!snapped) {
        b.box(x + dx, 2.65 + lift * 0.67, z + side*w*0.745, w*0.23, 0.095, Math.hypot(0.97, w*1.52),
          { tint: ink, top: burning ? shade(char, 0.89 + i*i*0.02) : shade(snow, 0.65 + (i%2)*0.08), rx: side*0.46 });
        b.ball(...tip, 0.087, 0.079, 0.09, { tint: brass, rings: 3, sides: 6 });
      }
    }
  }
  b.box(x, 3.17, z, w * 3.35, 0.19, 0.18, { tint: char, top: burning ? brass : snow });
  const mat = kit.standard(), building = kit.mesh(burning ? 'burning-post' : 'western-post', b, mat);
  const panes = kit.mesh('relay-windows', windows, kit.unlit({ vertexColors: true }), kit.root, false);
  const block = { x, z, r: r + 0.31, top: 3.4, material: mat, mesh: building };
  kit.tall.push(block);
  return (time) => {
    const heat = burning ? 1.17 + 0.18 * Math.sin(time * 11) : 0.49;
    panes.material.color.fill(heat * (block.opacity ?? 1));
    panes.visible = (block.opacity ?? 1) > 0.52;
    return panes.visible;
  };
}

export function buildRelay(kit) {
  const stacks = ROUNDS.filter(o => o.kind === 'stack');
  const western = postHouse(kit, stacks.find(o => o.x < 0), false);
  const ruins = stacks.find(o => o.x > 0);
  const burning = postHouse(kit, ruins, true);
  const flags = standards(kit, WALLS.slice(2).flatMap(w => [[w.ax, w.az, 0, 0.76], [w.bx, w.bz, 0, 0.76]]), false);
  const flame = createBuilder();
  const { x, z } = ruins;
  for (let i = 0; i < 26; i++) {
    const dx = kit.rand()*2.8 - 1.4, dz = kit.rand()*2.05 - 0.9, w = 0.42 + kit.rand()*0.33;
    const h = 1.42 + kit.rand()*1.86, y = 2.19 - Math.abs(dz)*0.18;
    flame.sheet([x+dx-w, y, z+dz], [x+dx+w, y, z+dz], [x+dx+w+0.72,y+h,z+dz-0.19], [x+dx-w+0.58,y+h,z+dz-0.26]);
  }
  const mat = kit.unlit({ blending: 'additive' });
  mat.shader = createCustomShader3D({ key: 'journey-relay-fire', glsl: EMBERS });
  const fire = kit.mesh('relay-flame', flame, mat, kit.root, false);
  const source = kit.lamp(4.99, 1.7, z, 17.6, 10, true);
  kit.lamp(-4.68, 1.28, 12.5, 8.72, 8);
  return {
    update(game, time) {
      flags[0] = mat.shader.uniforms[0] = time;
      western(time);
      fire.visible = burning(time);
      source.intensity = 16.8 + Math.sin(time*4.4) * 2.85;
    }
  };
}

// The captain borrows Lu's weapon skeleton. His crested helmet, half mask,
// fur collar and shoulder lames are local to the moving head and spine.
function captain(kit) {
  const helm = createBuilder(), mantle = createBuilder();
  const fine = kit.detail !== 'low';
  const steel = rgb(0x365471), fur = rgb(0xe7e1cb), jade = rgb(0x258898);
  const pewter = rgb(0xa8b8b8), braid = rgb(0xb58644);
  const rim = (a,r,y) => [Math.sin(a)*r,y,Math.cos(a)*r*1.06-0.015];
  // A domed, fluted iron cap. The front overhang leaves the eye slit open.
  const segments = fine ? 20 : 12;
  const profile = [[0.134,0.168], [0.158,0.176], [0.181,0.143], [0.262,0.127],
    [0.313,0.086], [0.334,0.051], [0.371,0.026]];
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i+1) * Math.PI * 2 / segments;
    for (let k = 1; k < profile.length; k++) {
      const [low,r] = profile[k-1], [high,s] = profile[k];
      const tint = k < 3 || k === profile.length-1 ? brass : i%2 ? steel : ink;
      helm.sheet(rim(a,r,low),rim(b,r,low),rim(b,s,high),rim(a,s,high),
        { tint: shade(tint,0.76), tintB: shade(tint,1.23) });
    }
    if (i%2 === 0) helm.limb(rim(a,0.142,0.174),rim(a,0.097,0.305),0.008,0.004,
      { tint: braid, tintB: silk, sides: 4, caps: false });
  }
  for (const side of [-1,1]) {
    // Ridged face guard, temple hinges and swept wings.
    const nose = [0,0.117,0.146], chin = [0,0.002,0.118];
    const cheek = [side*0.092,0.094,0.079], jaw = [side*0.081,0.021,0.045];
    helm.sheet(chin,jaw,cheek,nose,{tint:ink,tintB:steel});
    helm.limb(cheek,nose,0.01,0.007,{tint:brass,sides:5,caps:false});
    helm.limb(cheek,[side*0.145,0.146,0.032],0.026,0.033,{tint:steel,sides:5});
    helm.ball(side*0.137,0.142,0.057,0.025,0.024,0.018,{tint:brass,sides:6,rings:4});
    for (let k = 0; k < 3; k++) {
      const back = [side*0.132,0.18,-0.024-0.041*k];
      const spine = [side*(0.206-k*0.022),0.313,-0.208-0.051*k];
      const tip = [side*(0.31-k*0.04),0.45-k*0.03,-0.411-0.04*k];
      helm.sheet(back,spine,tip,[spine[0],spine[1]-0.058,spine[2]+0.035],
        {tint:k===1?jade:braid,tintB:k===1?steel:silk});
    }

    // Overlapping lamellar shoulder plates have a dark edge and a narrow
    // exposed bronze return. They wrap the moving shoulder front to back.
    const count = fine ? 10 : 7;
    const plate = (k,i,s) => {
      const a = -1.67 + 3.34*i/count, flute = s * (i%2 ? 0.009 : 0);
      const width = 0.147 + k*0.008 + s*0.024;
      return [side*(0.217 + Math.cos(a)*width),
        0.531 - 0.057*k - 0.074*s + 0.028*Math.cos(a) - flute, Math.sin(a)*width];
    };
    for (let k = 0; k < 3; k++) for (let i = 0; i < count; i++) {
      const tone = k === 1 ? steel : jade;
      mantle.sheet(plate(k,i,0),plate(k,i+1,0),plate(k,i+1,0.81),plate(k,i,0.81),
        { tint:shade(tone,0.39), tintB:shade(tone,i%2?1.05:0.81) });
      mantle.sheet(plate(k,i,0.81),plate(k,i+1,0.81),plate(k,i+1,1),plate(k,i,1),
        { tint:brass, tintB:braid });
      if (fine && k === 1 && i%2 === 1)
        mantle.ball(...plate(k,i,0.61),0.011,0.011,0.011,{tint:silk,sides:5,rings:3});
    }
    // A single curved collar with ivory guard hairs over the scale edges.
    mantle.ball(side*0.168,0.511,0,0.146,0.081,0.189,{tint:shade(fur,0.72),sides:10,rings:5});
    const tufts = fine ? 22 : 11;
    for (let i = 0; i < tufts; i++) {
      const a = 2*Math.PI*i/tufts;
      const p = [side*(0.172+0.079*Math.cos(a)),0.565,0.112*Math.sin(a)];
      const q = [side*(0.189+0.145*Math.cos(a)),0.474+Math.sin(7*a)*0.023,0.194*Math.sin(a)];
      mantle.limb(p,q,0.039,0.005,{tint:i%2?fur:pewter,tintB:shade(fur,0.89),sides:4,caps:false});
    }
    mantle.limb([side*0.16,0.47,0.13],[side*0.032,0.326,0.186],0.031,0.023,
      {tint:vermilion,tintB:braid,sides:6});
  }
  // Tapered plumes sweep backwards from a common bronze socket.
  for (let i = -2; i <= 2; i++) {
    const count = fine ? 6 : 4;
    const feather = t => [i*0.055*t,0.348+Math.sin(t*2.46)*(0.273-i*i*0.02),-0.032-0.477*t*t];
    for (let j = 0; j < count; j++) {
      const t = j/count, u = (j+1)/count;
      const radius = k => (0.021 + 0.018*Math.sin(k*2.6)) * (1-k*k);
      helm.limb(feather(t),feather(u),radius(t),radius(u),
        {tint:j?fur:jade,tintB:j%2?pewter:fur,sides:5,caps:false,flat:0.69});
    }
  }
  mantle.limb([0,0.308,0.138],[0,0.308,0.185],0.132,0.117,{tint:brass,tintB:steel,sides:14});
  mantle.limb([0,0.308,0.185],[0,0.308,0.201],0.097,0.078,{tint:braid,tintB:brass,sides:12});
  mantle.ball(0,0.308,0.205,0.039,0.039,0.021,{tint:jade,sides:8,rings:4});
  const mat = kit.standard({side:'double', metallic:0.37, roughness:0.42});
  const rack = new Object3D();
  const helmet = kit.mesh('han-shuo-crest', helm, mat, rack);
  const collar = kit.mesh('han-shuo-mantle', mantle, mat, rack);
  return figure => {
    figure.joints.head.addChild(helmet);
    figure.joints.spine.addChild(collar);
  };
}

export function buildDawn(kit) {
  const arch = createBuilder(), flags = [];
  const y = 4.36, z = -40.88;
  for (const side of [-1, 1]) {
    for (const x of [4.73, 7.18]) {
      arch.limb([side*x, -0.67, z], [side*x, y+0.53, z], 0.288, 0.23, { tint: vermilion, tintB: char });
      for (const h of [0.35, 3.63, 4.18]) {
        arch.limb([side*x, h, z], [side*x, h+0.17, z], 0.38, 0.31, { tint: brass });
      }
    }
    for (const [x, pz, base, scale] of [[9.6, -24, 1.43, 0.95], [13.75,-33,0,1.33], [4.73,z,0.25,1.33],
      [7.18,z,0.48,1.47], [5.2,-19.6,1.38,0.87]]) {
      flags.push([side*x, pz, base, scale]);
    }
  }
  for (const h of [3.77, 4.26, 4.93]) arch.box(0, h, z, 15.4, 0.25, 0.39, { tint: h > 4.9 ? brass : char });
  for (let i = -15; i <= 15; i++) {
    const h = y + 0.72 + Math.pow(Math.abs(i) / 15, 3) * 0.66;
    arch.box(i*0.55, h, z, 0.56, 0.19, 2.12, { tint: ink, top: shade(ink, 1.72) });
    arch.limb([i*0.55, h+0.11, z-1.1], [i*0.55, h+0.11, z+1.1], 0.095, 0.095, { tint: brass, sides: 6 });
  }
  arch.box(0, 4.34, z+0.26, 3.65, 1.12, 0.16, { tint: vermilion });
  arch.box(0, 4.34, z+0.36, 3.54, 0.97, 0.09, { tint: ink });
  for (const x of [-0.66, 0, 0.66]) arch.box(x, 4.34, z+0.41, 0.41, 0.41, 0.09, { tint: brass, rz: Math.PI/4 });
  kit.mesh('dawn-gate', arch, kit.standard());
  const wind = standards(kit, flags, true), dressCaptain = captain(kit);
  const sun = createBuilder();
  sun.ball(13.5, 14.9, -69, 5.8, 5.8, 1, { tint: [2.55, 1.07, 0.35], sides: 24, rings: 12 });
  const disc = kit.mesh('winter-sun', sun, kit.unlit({ vertexColors: true, fog: false }), kit.root, false);
  return {
    dressCaptain,
    update(game, time) {
      wind[0] = time;
      disc.setPosition(0, game.journey.progress * 4.7, 0);
    }
  };
}
