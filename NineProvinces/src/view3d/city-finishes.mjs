// All pigments are applied to the engine's already lit material. Each equation
// is written once, using immutable locals common to GLSL and WGSL. No textures,
// auxiliary passes or per-frame uploads. Mask fine marks by their pixel footprint.
import { createCustomShader3D, createStandardMaterial3D } from '@egret/engine/world3d';

function finish(key, roughness, equations) {
  const material = createStandardMaterial3D({ vertexColors: true, roughness, metallic: 0 });
  const shared = /* glsl */ `
    float px = max(length(dFdx(p)),length(dFdy(p)));
    float closeUp = 1.0 - smoothstep(0.025,0.088,px);
    float detail = 1.0 - smoothstep(0.048,0.19,px);
    float faceU = mix(p.x,p.z,step(abs(n.z),abs(n.x)));
    vec2 plane = mix(vec2(faceU,p.y),p.xz,step(0.9,abs(n.y)));
    vec2 seed = fract(plane*vec2(83.75,113.63));
    float grit = fract((seed.x+seed.y)*17.29+seed.x*seed.y*7.0)-0.5;
    ${equations}
    return vec4(color.rgb * pigment, color.a);
  `;
  const glsl = `vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) { ${shared} }`;
  const wgsl = `fn customFragment(color:vec4f, p:vec3f, n:vec3f, uv:vec2f) -> vec4f {
    ${shared
      .replace(/\b(?:float|vec[234]) (\w+) =/g, 'let $1 =')
      .replace(/\bvec([234])\(/g, 'vec$1f(')
      .replaceAll('dFdx', 'dpdx')
      .replaceAll('dFdy', 'dpdy')}
  }`;
  material.shader = createCustomShader3D({ key, glsl, wgsl });
  return material;
}

// Broad pan tiles alternate with raised covers. Offset the overlapping lips of
// adjacent courses, so the highlight breaks and rolls around each curved tile.
export const roofFinish = () =>
  finish(
    'nine-roof',
    0.78,
    /* glsl */ `
  float tile = faceU*8.2;
  float column = floor(tile);
  float mottling = fract(column*0.618+floor(column*0.215)*0.427);
  float u = fract(tile);
  float v = fract(p.y*9.2+mottling*.34);
  float curved = smoothstep(0.0,0.22,u)-smoothstep(0.26,0.51,u);
  float groove = smoothstep(.35,.52,u)-smoothstep(.53,.72,u);
  float seam = smoothstep(.76,.94,v);
  float glint = smoothstep(.86,1.0,v);
  float depth = .93 + .49*curved - .42*groove - .34*seam + .19*glint;
  float slope = smoothstep(0.16,0.35,n.y)*(1.0-smoothstep(.944,.995,n.y));
  float patina = (mottling-.5)*.29 + .16*grit;
  float pigment = 1.0 + slope*((depth-1.0)*closeUp+patina*detail);
`
  );

// Irregular headers and stretchers in long courses. Light catches the upper
// arris. Darker lime joints and a wash of soil break up the pale rampart.
export const stoneFinish = () =>
  finish(
    'nine-masonry',
    0.96,
    /* glsl */ `
  float course = plane.y*5.9;
  float row = floor(course);
  float bond = plane.x*(2.1+floor(fract(row*.618)*3.0)*.26)+fract(row*.571);
  vec2 cell = fract(vec2(bond,course));
  vec2 brick = fract(vec2(floor(bond)*.3547,row*.8192));
  float shade = fract(dot(brick,vec2(7.7,8.7))+brick.x*brick.y*5.9);
  float grain = sin(plane.x*22.71+sin(plane.y*7.43))*sin(plane.y*13.5+plane.x*2.3);
  float worn = .013*grain+.022*grit;
  float u = abs(cell.x-.5)+worn;
  float v = abs(cell.y-.5)+worn;
  float gap = max(smoothstep(.47,.5,u),smoothstep(.43,.49,v));
  float bevel = smoothstep(.77,.86,cell.y)*(1.0-smoothstep(.86,.97,cell.y));
  float patina = .865+.24*(shade-.5)+.071*grain;
  float pigment = mix(.90,patina,detail)+(.14*grit+.19*bevel-.44*gap)*closeUp;
`
  );

// Negative U is reserved for recessed lattice screens. Other vertical woodwork
// carries grain and wear. Courtyard surfaces get longer staggered flagstones.
export const woodFinish = () =>
  finish(
    'nine-joinery',
    0.91,
    /* glsl */ `
  float screenMask = 1.0-step(-.5,uv.x);
  vec2 pane = abs(fract(plane*vec2(10.5,8.25))-.5);
  float lattice = max(smoothstep(.29,.45,pane.x),smoothstep(.35,.46,pane.y));
  float sill = smoothstep(.34,.45,abs(uv.y-.5));
  float ring = sin(faceU*78.0+sin(p.y*4.1+faceU*11.2));
  float fibre = .054*ring+.085*grit;
  vec2 course = plane*vec2(1.9,3.6);
  vec2 stone = abs(fract(course+vec2(floor(course.y)*.5,0.0))-.5);
  float groove = max(smoothstep(.476,.5,stone.x),smoothstep(.46,.5,stone.y));
  float horizontal = smoothstep(.92,.98,n.y);
  float surface = mix(.93+fibre*closeUp,.90+(.095*grit-.21*groove)*closeUp,horizontal);
  float pigment = mix(surface,.92-.66*max(lattice,sill)*closeUp-.18*sill*detail,screenMask);
`
  );
