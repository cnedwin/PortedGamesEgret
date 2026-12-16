// The three opaque city batches share one periodic, mip-filtered 64 KiB data tile.
// R is neutral occlusion. G is the stain, B the grain, A a signed chisel relief.
// Neither the simulation RNG nor a fetched image is involved.
import { createCustomShader3D, createStandardMaterial3D, Texture3D } from '@egret/engine/world3d';

export function weathering() {
  const n = 128,
    data = new Uint8ClampedArray(n * n * 4);
  const values = new Float32Array(n * n);
  const at = (x, y) => (x & 127) + ((y & 127) << 7);
  let seed = 1823;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    values[i] = seed / 4294967296 - 0.5;
  }
  function field(x, y, period) {
    const a = x - (x % period),
      b = y - (y % period);
    const u = (x - a) / period,
      v = (y - b) / period;
    return (
      (values[at(a, b)] * (1 - u) + values[at(a + period, b)] * u) * (1 - v) +
      (values[at(a, b + period)] * (1 - u) + values[at(a + period, b + period)] * u) * v
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = at(x, y),
        small = field(x, y, 2),
        grain = values[i];
      data[i * 4] = 255;
      data[i * 4 + 1] = 127 + field(x, y, 32) * 182 + field(x, y, 8) * 117 + small * 71 + grain * 42;
      data[i * 4 + 2] = 127 + small * 106 + grain * 198;
      data[i * 4 + 3] = 127 + (grain - values[at(x + 1, y - 1)]) * 129;
    }
  return new Texture3D(
    { width: n, height: n, data: new Uint8Array(data.buffer) },
    { colorSpace: 'linear', mipmaps: true, wrapS: 'repeat', wrapT: 'repeat' }
  );
}

// Keep one set of immutable surface equations in both native shader languages.
// Fine details disappear according to the world-space footprint of a pixel.
function finish(tile, key, roughness, equations) {
  const material = createStandardMaterial3D({ vertexColors: true, roughness, metallic: 0 });
  material.occlusionMap = tile;
  const shared = /* glsl */ `
    float px = max(length(dFdx(p)),length(dFdy(p)));
    float closeUp = 1.0 - smoothstep(0.021,0.079,px);
    float detail = 1.0 - smoothstep(0.048,0.19,px);
    float faceU = mix(p.x,p.z,step(abs(n.z),abs(n.x)));
    vec2 plane = mix(vec2(faceU,p.y),p.xz,step(0.9,abs(n.y)));
    vec3 tooth = texture(uOcclusionMap,plane*0.75).gba - vec3(0.5);
    ${equations}
    return vec4(surface, color.a);
  `;
  const glsl = `vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) { ${shared} }`;
  const wgsl = `fn customFragment(color:vec4f, p:vec3f, n:vec3f, uv:vec2f) -> vec4f {
    ${shared
      .replace(/\b(?:float|vec[234]) (\w+) =/g, 'let $1 =')
      .replace(/\bvec([234])\(/g, 'vec$1f(')
      .replaceAll('texture(uOcclusionMap,', 'textureSample(occlusionTexture,occlusionSampler,')
      .replaceAll('uCustom', 'material.custom')
      .replaceAll('dFdx', 'dpdx')
      .replaceAll('dFdy', 'dpdy')}
  }`;
  material.shader = createCustomShader3D({ key, glsl, wgsl });
  return material;
}

export const roofFinish = (tile) =>
  finish(
    tile,
    'nine-roof',
    0.83,
    /* glsl */ `
  float tileX = faceU*8.2;
  float column = floor(tileX);
  float mottling = fract(column*0.618+floor(column*0.215)*0.427);
  float u = fract(tileX);
  float row = p.y*10.9+mottling*.34+tooth.y*.073;
  float v = fract(row);
  float curved = smoothstep(.0,.21,u)-smoothstep(.24,.53,u);
  float groove = smoothstep(.34,.51,u)-smoothstep(.54,.75,u);
  float edge = smoothstep(.56,.89,v)-smoothstep(.89,.999,v);
  float depth = .963 + .81*curved - .51*groove - .48*edge + .39*smoothstep(.89,1.0,v);
  float slope = smoothstep(.16,.35,n.y)*(1.0-smoothstep(.95,.999,n.y));
  float patina = (mottling-.5)*.27 + .46*tooth.x + .27*tooth.z + (fract(floor(row)*.307+mottling)-.5)*.21;
  float pigment = 1.0 + slope*((depth-1.0)*closeUp+patina*detail);
  vec3 glint = vec3(.025,.022,.016)*curved*closeUp*(.61+tooth.x)*slope;
  vec3 surface = color.rgb * max(.23,pigment) + glint;
`
  );

// Chipped bed joints and a narrow light-catching bevel border each brick.
// Long, vertically stretched water stains pick up the hue of moss and soot.
export const stoneFinish = (tile) =>
  finish(
    tile,
    'nine-masonry',
    0.96,
    /* glsl */ `
  vec3 runoff = texture(uOcclusionMap,plane*vec2(.27,.084)).gba-vec3(.5);
  float course = plane.y*7.3;
  float row = floor(course);
  float bond = plane.x*(2.47+floor(fract(row*.618)*3.0)*.36)+fract(row*.571);
  vec2 cell = fract(vec2(bond,course));
  vec2 brick = fract(vec2(floor(bond)*.3547,row*.8192));
  float shade = fract(dot(brick,vec2(7.7,8.7))+brick.x*brick.y*5.9);
  float worn = .079*tooth.y+.061*tooth.x;
  float u = abs(cell.x-.5)+worn*.44;
  float v = abs(cell.y-.5)+worn;
  float gap = max(smoothstep(.454,.49,u),smoothstep(.407,.49,v));
  float bevel = smoothstep(.72,.86,cell.y+worn)*(1.0-smoothstep(.86,.958,cell.y+worn));
  float patina = .924+.41*(shade-.5)+.56*tooth.x+.76*runoff.x+.24*runoff.y;
  float pigment = mix(.90,patina,detail)+(.54*tooth.z+.31*bevel-.50*gap)*closeUp;
  vec3 stain = vec3(.15,-.02,-.23)*(shade-.5)+vec3(.18,.07,-.39)*runoff.x;
  vec3 surface = color.rgb * (vec3(max(.23,pigment))+stain*detail);
`
  );

// Negative U marks recessed screens. Keep the paper warm after sunset while
// leaving the actual lattice bars, shadow of the sill and outer frame dark.
export const woodFinish = (tile) =>
  finish(
    tile,
    'nine-joinery',
    0.9,
    /* glsl */ `
  float screenMask = 1.0-step(-.5,uv.x);
  vec2 pane = abs(fract(plane*vec2(10.5,8.25))-.5);
  float lattice = max(smoothstep(.29,.45,pane.x),smoothstep(.35,.46,pane.y));
  float sill = smoothstep(.31,.435,abs(uv.y-.5));
  float border = max(lattice,sill);
  vec3 grain = texture(uOcclusionMap,plane*vec2(1.6,.154)).gba-vec3(.5);
  float ring = sin(faceU*99.0+sin(p.y*4.1+faceU*11.2)+grain.x*4.0);
  float fibre = .096*ring+.53*grain.x+.39*grain.y+.19*tooth.z;
  vec2 course = plane*vec2(1.9,3.6);
  vec2 stone = abs(fract(course+vec2(floor(course.y)*.5,0.0))-.5);
  float groove = max(smoothstep(.461,.5,stone.x),smoothstep(.43,.5,stone.y));
  float horizontal = smoothstep(.92,.98,n.y);
  float finish = mix(.96+fibre*closeUp,.87+(.39*tooth.z-.31*groove)*closeUp,horizontal);
  float pigment = mix(finish+.36*tooth.x*detail,.89-.67*border*closeUp-.14*sill*detail,screenMask);
  float lamp = screenMask*mix(.40,1.0-border,closeUp)*(1.0-sill)*uCustom[0].x;
  vec3 surface = color.rgb*max(.20,pigment)+vec3(1.0,.317,.069)*lamp*(.67+.58*tooth.x);
`
  );

// One shared surface for the dyed market canopies and their forecourt.
// Gate-relative coordinates keep the ruts aligned on either side of the
// sill even as each settlement gets its own world-space weathering.
export const marketFinish = (tile) =>
  finish(
    tile,
    'nine-forecourt',
    0.9,
    /* glsl */ `
  vec2 here = p.xz-uCustom[0].xy;
  vec2 grain = texture(uOcclusionMap,p.xz*vec2(.28,.31)).gb-vec2(.5);
  float offset = abs(here.x);
  float path = 1.0-smoothstep(.81,1.1,offset+grain.y*.15);
  float crossway = 1.0-smoothstep(3.23,3.51,here.y);
  float stone = max(path,crossway);
  float course = here.y*3.43 + .046*tooth.y+.071*grain.x;
  float row = floor(course);
  float bond = here.x*(1.67+fract(row*.821)*.84)+fract(row*.62);
  float block = fract(floor(bond)*.437+row*.797+fract(floor(bond)*.167)*row);
  vec2 joint = abs(fract(vec2(bond,course))-.5) + vec2(.057,.094)*tooth.x;
  float seam = max(smoothstep(.462,.502,joint.x),smoothstep(.417,.501,joint.y));
  float glint = smoothstep(.79,.89,fract(course))*(1.0-smoothstep(.88,.964,fract(course)));
  float rim = smoothstep(.685,.742,offset)*(1.0-smoothstep(.879,.935,offset));
  float ruts = abs(offset-.325+grain.x*.074+.02*tooth.y);
  float cart = smoothstep(.014,.05,ruts)-smoothstep(.051,.096,ruts);
  float polish = .29*cart-.55*(1.0-smoothstep(.021,.079,ruts));
  float trail = abs(abs(here.y-2.504)-.29+grain.x*.09);
  float worn = (1.0-smoothstep(.0,.182,trail))*crossway;
  float scuff = .91+.48*tooth.z+.76*grain.x+.61*tooth.x+.26*grain.y;
  float paving = (.55*(block-.5)+.27*glint-.52*seam)*(1.0-.64*worn)+.13*worn;
  float awning = smoothstep(1.16,1.65,offset)*(1.0-smoothstep(1.55,2.42,here.y+grain.x*.23));
  float wear = scuff + stone*paving + path*polish - .42*rim - .4*awning;
  vec3 dust = mix(vec3(1.03,.81,.61),vec3(.82,.95,1.1),stone);
  vec3 slabs = dust * max(.18,wear) * (1.0+path*.295);
  float lane = step(1.662,here.y)*step(.73,n.y)*step(p.y-uCustom[0].z,.48+max(0.0,here.y-3.3));
  vec3 weave = vec3(.94+.25*tooth.x+.32*tooth.y+.13*tooth.z);
  float below = p.y-uCustom[0].z;
  float retaining = step(3.26,here.y)*step(abs(n.y),.32)*step(below,.091);
  float tier = below*5.6+.028*tooth.x;
  vec2 cut = abs(fract(vec2(faceU*1.87+.53*floor(tier),tier))-.5);
  float edge = max(smoothstep(.466,.498,cut.x),smoothstep(.384,.499,cut.y));
  float brick = fract(floor(tier)*.774 + floor(faceU*1.87+.53*floor(tier))*.649);
  vec3 wall = vec3(max(.18,1.05+.6*tooth.x+.53*tooth.y+.48*brick-.74*edge));
  vec3 finish = mix(mix(weave,slabs,lane),wall,retaining);
  vec3 surface = color.rgb * mix(vec3(.96),finish,detail);
`
  );
