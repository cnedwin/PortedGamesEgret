import { Texture3D, createCustomShader3D } from '@egret/engine/world3d';
import { submapEarthKind } from './submap-layout.mjs';

// A small, repeating height field shared by every dry surface in the battle.
// R holds ambient occlusion, GB a signed slope in XZ, A the silhouette of
// fallen leaves and chips. Filter the four together as the lens moves.
// Only the immutable 64 KiB source survives between battles.
let source;
function reliefSource() {
  if (source) return source;
  const n = 128, count = n * n, data = new Uint8Array(count * 4);
  const heights = new Float32Array(count);
  const at = (x, z) => (x & 127) + (z & 127) * n;
  let seed = 45911;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const smooth = x => x * x * (3 - 2 * x);
  const byte = x => Math.max(0, Math.min(255, Math.round(x)));
  const lattice = new Float32Array(count);
  for (const [step, amplitude] of [[16,.46], [8,.25], [4,.18], [2,.13], [1,.14]]) {
    for (let z = 0; z < n; z += step) for (let x = 0; x < n; x += step) {
      lattice[at(x, z)] = random() - .5;
    }
    for (let z = 0; z < n; z++) {
      const v = z - z % step, f = smooth((z - v) / step);
      for (let x = 0; x < n; x++) {
        const u = x - x % step, t = smooth((x - u) / step);
        const a = lattice[at(u,v)] * (1 - t) + lattice[at(u+step,v)] * t;
        const b = lattice[at(u,v+step)] * (1 - t) + lattice[at(u+step,v+step)] * t;
        heights[at(x,z)] += (a + (b-a) * f) * amplitude;
      }
    }
  }
  // Scatter in little windrows rather than a uniform confetti pattern.
  for (let i = 0; i < 84; i++) {
    const x = random() * n, z = random() * n, angle = random() * Math.PI;
    for (let j = 0; j < 5; j++) {
      const dir = angle + random(), a = Math.cos(dir), b = Math.sin(dir);
      const u = Math.floor(x + random() * 12), v = Math.floor(z + random() * 7);
      const length = 1. + random() * 1.45, width = .57 + random() * .59;
      for (let y = -3; y <= 3; y++) for (let k = -3; k <= 3; k++) {
        const l = (k*a + y*b) / length, w = (y*a - k*b) / width;
        const mask = Math.max(0, Math.min(1, 1.25 - l*l - w*w));
        if (mask <= 0) continue;
        const index = at(u+k,v+y);
        data[index*4+3] = Math.max(data[index*4+3], byte(mask*255));
        heights[index] += .105 * mask;
      }
    }
  }
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const i = at(x,z) * 4;
    data[i] = byte(160 + heights[i/4] * 237);
    data[i+1] = byte(128 + (heights[at(x-1,z)] - heights[at(x+1,z)]) * 370);
    data[i+2] = byte(128 + (heights[at(x,z-1)] - heights[at(x,z+1)]) * 370);
  }
  source = { width: n, height: n, data };
  return source;
}

export function battleRelief(own) {
  return own(new Texture3D(reliefSource(), { name: 'Battlefield relief', colorSpace: 'linear',
    wrapS: 'repeat', wrapT: 'repeat', mipmaps: true, anisotropy: 2 }));
}

const normal = `
vec3 customNormal(vec3 n, vec3 p, vec2 uv) {
  vec2 slope = texture(uOcclusionMap,uv).gb * 2.0 - 1.0;
  return n + vec3(slope.x,0.,slope.y) * uCustom[0].x;
}`;

// Rotate and scale a second reading of the relief so the broad patches are
// not aligned with either the ground tiles or the small grains.
const fragments = {
  pass: `
    // The compacted pass runs from the west gate to the eastern approach.
    // Blue compressed ice shows only where the powder has worn through.
    float offset = p.y - 21.65 + (p.x - 26.) * .26 + .61*sin(p.x*.42);
    float path = 1. - smoothstep(.48,2.36,abs(offset) + 1.6*bank + .47*grain);
    float entry = (1.-smoothstep(.41,1.51,abs(p.x - 27. + .24*sin(p.y)) + 1.24*bank + .61*grain))
      * (1.-smoothstep(21.,22.3,p.y));
    path = max(path,entry);
    float powder = smoothstep(-.27,.12,bank + .52*grain - .29*path);
    float ice = path * smoothstep(.15,.46,-grain - .66*bank);
    // Faint old wheel ruts disappear under fresh drifts. The actual
    // combatants have their own independently timed contact effects.
    float rut = abs(abs(offset + .09*bank) - .71);
    float pressed = (1.-smoothstep(.014,.126,rut)) * smoothstep(-.16,.18,-bank-.64*grain);
    float fleck = smoothstep(.23,.39,grain);
    vec3 tint = mix(vec3(.54,.69,.81),vec3(1.,.99,.97),powder);
    tint *= mix(vec3(1.),vec3(.48,.68,.80),ice);
    vec3 lit = c.rgb*tint*(.96 + .46*grain + .14*bank + .086*fleck - .27*pressed);
    vec3 high = max(lit - .56, vec3(0.));
    c.rgb = lit - high + high/(1. + high*2.36);
  `,
  garden: `
    // Light breaks through the canopy in irregular patches. The broken
    // border of the trail reads as earth rather than a row of grid cells.
    float light = smoothstep(-.24,.12,bank + .23*grain + .11*sin(p.x*.92-p.y*.64));
    float track = p.y - uCustom[0].y + .66*sin((p.x-22.)*.51) + (p.x-26.)*uCustom[0].z;
    float path = 1. - smoothstep(.31,1.63,abs(track)*uCustom[1].w + 1.76*bank + .82*grain);
    float clump = smoothstep(-.21,.27,grain + .33*bank);
    vec3 turf = mix(vec3(.49,.78,.88), vec3(1.06,1.09,.92), clump);
    vec3 soil = dot(c.rgb,vec3(.28,.58,.14))*vec3(1.47,1.03,.57);
    vec3 earth = mix(c.rgb*turf, soil, path*.88);
    earth *= mix(vec3(.55,.73,.89),vec3(1.41,1.17,.94),light) * (1. + .55*grain);
    float chips = relief.a * smoothstep(-.075,.23,bank+grain*.47)*(1.-path*.75);
    // Sage and sandstone on the high slope, dry straw by the stockade,
    // cool jade beneath bamboo. Fallen petals collect off the trail.
    earth *= uCustom[1].rgb;
    vec3 leaf = mix(earth*vec3(1.38,1.36,.76),uCustom[2].rgb*(.47+.53*light),uCustom[0].w);
    c.rgb = mix(earth,leaf,chips*.94);
  `,
  paving: `
    // A cool, broken tide mark at the base of the stone. Preserve
    // the actual joints of the original paving, never draw a second grid.
    float damp = 1.-smoothstep(-.28,.07,bank + .39*grain);
    float seam = 1.-smoothstep(.10,.21,texture(uMap,uv).g);
    vec3 slate = mix(vec3(1.12,1.10,1.03), vec3(.57,.75,.74), damp);
    slate = mix(slate,vec3(.45,.69,.41),seam*damp*.61);
    c.rgb *= slate * uCustom[1].rgb * (1. + .57*grain);
  `,
  hall: `
    // Inset runner, two brass threads and a lozenge brocade. Shape the
    // carpet by the room's actual bounds rather than each tile's local UV.
    vec2 d = uCustom[1].zw - abs(p - uCustom[1].xy);
    float border = min(d.x,d.y);
    float line = min(abs(border-.16),abs(border-.49));
    float aa = min(.048, fwidth(border)*.6);
    float brass = 1. - smoothstep(.014,.029 + aa,line);
    vec2 weave = abs(fract(mat2(1.,1.,-1.,1.)*p*1.5)-.5);
    float knot = smoothstep(.295,.42,weave.x)*smoothstep(.295,.42,weave.y);
    float stepAlong = d.x < d.y ? p.y : p.x;
    float stitch = abs(fract(stepAlong*2.32)-.5) + abs(border-.325)*2.7;
    float braid = 1. - smoothstep(.04,.165,abs(stitch-.38));
    float band = smoothstep(.16,.24,border)*(1.-smoothstep(.39,.47,border));
    float rays = p.x - p.y*.57 + .055*bank;
    float shaft = smoothstep(-.22,.61,cos(rays*2.17));
    float slat = smoothstep(-.49,.14,cos(rays*16.));
    float sun = shaft * (.53+.47*slat) * smoothstep(-.95,1.4,d.y);
    float worn = smoothstep(-.21,.24,bank + .57*grain);
    vec3 lit = c.rgb * uCustom[2].rgb * (.84+.31*worn+.14*knot-.34*band);
    lit += vec3(.31,.182,.058) * (brass+.71*band*braid) * (.72+.28*worn);
    c.rgb = lit * mix(vec3(.78,.81,.91), vec3(1.75,1.31,.92),sun);
  `,
  cavern: `
    float wet = 1.-smoothstep(-.22,.09,bank+.29*grain);
    float fleck = smoothstep(.21,.43,grain);
    c.rgb *= mix(vec3(1.11,1.02,.89),vec3(.48,.77,.88),wet) * (.94+.79*grain);
    c.rgb += vec3(.018,.036,.052) * wet * (.58+fleck);
  `,
};

// Cross-track centre / pitch / width, then the local light filter and
// strength of the leaf stain. All variations share one garden program.
const paths = {
   1: [24, .23, 1.54, .59, 1.04, 1.52, .27], // bamboo
   2: [25,-.18,  .93,1.09, 1.02, 1.02, .13], // apothecary
   4: [27, .06,  .68, .95,  .81,  .86, .25],
   5: [26, .19, 1.19, .92,  .97, 1.12, .09],
   6: [23, .07,  .83, .66,  .95, 1.52, .08],
   7: [24,-.20, 1.39,1.12,  .83, 1.12, .58],
   8: [31,-.42,  .79,1.09,  .98,  .84, .36],
   9: [28, .17, 1.41, .68,  .99, 1.32, .09],
  10: [28,-.19,  .55, .78,  .86, 1.44, .21],
  11: [24, .12, 1.03,1.00, 1.00, 1.00, .95],
  12: [27, .32, 1.40, .91, 1.03, 1.28, .10],
  13: [30, .07,  .79, .87,  .94,  .84, .10],
  22: [23, .13,  .48,1.13,  .96,  .93, .23],
  24: [29,-.09,  .56, .94,  .69,  .69, .31],
};

const runners = {
  14: [20.,28.5,5.5,3., .66,1.54,1.82],
  19: [29.,18.,5.85,6.95, 1.62,1.04,.81],
  20: [31.5,27.,4.,4.5, 1.37,1.22,1.48],
  23: [19.,27.5,6.95,4.15, 1.26,.59,.68],
};

// World3D owns the material, texture filtering, PBR lighting and shadow
// receiver. These hooks only perturb the lit surface. Moving water uses its own
// surface below.
export function finishBattleSurface(material, field, kind, texture) {
  let finish, uniforms;
  if (kind === 'grass' || kind === 'dirt' || kind === 'sand') {
    finish = 'garden';
    const [z, slope, width, r, g, b, stain] = paths[field] ?? [-60,0,1,1,1,1,0];
    const leaf = field === 7 || field === 11 ? [.94,.41,.48] :
      field === 10 ? [.73,.82,.89] : field === 1 ? [.33,.59,.26] : [.86,.39,.085];
    uniforms = [.30,z,slope,stain,r,g,b,width,...leaf];
  } else if (kind === 'snow') {
    finish = 'pass';
    uniforms = [.18];
  } else if (kind === 'carpet' && runners[field]) {
    finish = 'hall';
    uniforms = [.072,0,0,0,...runners[field]];
  } else if (kind === 'cave') {
    finish = 'cavern';
    uniforms = [.32];
  } else if (kind === 'stone') {
    finish = 'paving';
    const tint = ({14:[.87,1.,1.16],19:[1.2,1.06,.98],20:[1.18,1.12,1.23],
      21:[.83,1.,1.23],23:[.65,.61,.72]})[field] ?? [1.,1.,1.];
    uniforms = [.12,0,0,0,...tint];
  } else return;
  material.roughness = finish === 'cavern' ? .59 : finish === 'paving' ? .71 : .87;
  material.occlusionMap = texture;
  material.occlusionStrength = .28;
  material.shader = createCustomShader3D({ key: 'jianghu-relief-' + finish, uniforms, glslNormal: normal, glsl: `
    vec4 customFragment(vec4 c, vec3 worldPosition, vec3 n, vec2 uv) {
      vec2 p = worldPosition.xz;
      vec4 relief = texture(uOcclusionMap,uv);
      float grain = relief.r-.625;
      float bank = texture(uOcclusionMap,mat2(.032,.025,-.025,.032)*p).r-.625;
      ${fragments[finish]}
      return c;
    }` });
  material.touch();
}

// The active lanes stay clear. Sparse short blades break up the silhouette
// at the edge of the worn ground. Reuse the existing seasonal detail batch.
export function insertGroundTufts(batch, spec) {
  const { battlefieldId: id, layers, width, height } = spec;
  if (id !== 1 && id !== 2 && id !== 11) return;
  const [center, slope] = paths[id];
  let seed = 301 + id;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 430; i++) {
    const x = 16 + random() * 21, z = 15 + random() * 21;
    const cell = Math.round(x) + Math.round(z) * width;
    if (x >= width-.5 || z >= height-.5 || !layers.earth[cell] || layers.building[cell]) continue;
    if (Math.abs(z - center + (x-26)*slope) < 1.55) continue;
    const tip = random() < .53 ? 0x809447 : id === 11 ? 0xabc15d : 0xb4a455;
    for (let j = 0; j < 6; j++) {
      const a = random() * 6.28, c = Math.cos(a), s = Math.sin(a);
      const u = x + c*random()*.19, v = z + s*random()*.19;
      batch.triangle(0x2e4827, [u-.018,.003,v+.011], [u+.018,.003,v-.011],
        [u+c*.065,.052+random()*.047,v+s*.06], tip);
    }
  }
}

// Set the same shore weight at every copy of a corner, including adjoining
// KYS water picture IDs. Only the private battle mesh changes. The original
// water update still supplies elapsed seconds and handles reduced motion.
export function finishBattleWater(mesh, spec, texture) {
  const { material, geometry } = mesh;
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  const stride = spec.width + 1, neighbours = new Uint8Array(stride * (spec.height + 1));
  for (let i = 0; i < pos.count; i++) {
    neighbours[Math.round(pos.data[3*i] + .5) + Math.round(pos.data[3*i+2] + .5)*stride]++;
  }
  for (let i = 0; i < pos.count; i++) {
    const n = neighbours[Math.round(pos.data[3*i] + .5) + Math.round(pos.data[3*i+2] + .5)*stride];
    uv.data[i*2] = n >= 4 ? 0 : 1;
  }
  uv.touch();
  // The exploration renderer also uses a road texture on this batch.
  // Drop its rectangular markings. Feed the packed noise to the lit
  // shader and let actual moving shadows modulate the river colours.
  material.map = undefined;
  material.emissiveMap = texture;
  material.roughness = .61;
  material.shader = createCustomShader3D({key:'jianghu-battle-current',
    uniforms:[0, Number(spec.battlefieldId === 13)], glsl:`
    vec4 customFragment(vec4 c, vec3 world, vec3 n, vec2 uv) {
      float t = uCustom[0].x;
      vec2 p = mat2(.71,.71,-.71,.71) * world.xz;
      vec3 pool = texture(uEmissiveMap,p*vec2(.028,.042)+vec2(t*.003,0.)).rgb;
      vec3 spray = texture(uEmissiveMap,p*vec2(.074,.241)+.078*pool.rr-vec2(.012,.041)*t).rgb;
      float ripple = pool.r*.42 + spray.r*.58;
      float reed = uCustom[0].y;
      float bank = smoothstep(.05,.97,uv.x+.57*(ripple-.6));
      vec3 deep = mix(vec3(.018,.098,.136),vec3(.029,.113,.105),reed);
      vec3 shallow = mix(vec3(.052,.199,.212),vec3(.098,.192,.096),reed);
      vec3 river = mix(deep,shallow,bank) * (.22 + 1.2*ripple);
      float sheen = smoothstep(.69,.93,ripple + .244*(spray.g-.5));
      float foam = smoothstep(.69,.96,bank) * smoothstep(.45,.9,spray.b) * (.19+sheen);
      float shimmer = smoothstep(.73,.98, spray.b+.41*(pool.r-.65));
      float shade = clamp(.29 + 1.87*c.g,.33,1.);
      c.rgb = shade*(river + vec3(.35,.48,.54)*(sheen*.43+foam*.4) + vec3(.23,.217,.138)*shimmer) + c.rgb*.12;
      return c;
    }
  ` });
  material.touch();
}

// Resolve each corner from all four neighbouring KYS cells. Every copy
// receives the same < 1/4 cell offset. Paved bridges and tactical hit
// testing stay on the original lattice.
export function roundBattleShore(meshes, {width, height, layers}) {
  const kinds = Uint8Array.from(layers.earth, tile => {
    const kind = submapEarthKind(Math.trunc(tile / 2));
    return kind === 'water' ? 1 : kind === 'grass' || kind === 'dirt' ? 0 : 2;
  });
  for (const mesh of meshes) {
    if (!['submap-floor-water', 'submap-floor-grass', 'submap-floor-dirt'].includes(mesh.name)) continue;
    const pos = mesh.geometry.getAttribute('position');
    let changed = false;
    for (let i=0; i<pos.data.length; i+=3) {
      const x=pos.data[i]+.5, z=pos.data[i+2]+.5;
      if (x<=0 || z<=0 || x>=width || z>=height) continue;
      const k=x+z*width, a=kinds[k-width-1], b=kinds[k-width], c=kinds[k-1], d=kinds[k];
      if ((a|b|c|d) !== 1 || (a&b&c&d) === 1) continue;
      const count = a+b+c+d;
      const bend = count === 1 ? .22 : count === 3 ? -.22 : Math.sin(x*15 + z*42.6)*.055;
      pos.data[i] += (b+d-a-c)*bend;
      pos.data[i+2] += (c+d-a-b)*bend;
      changed = true;
    }
    if (changed) {
      pos.touch();
      mesh.geometry.invalidateBounds();
    }
  }
}
