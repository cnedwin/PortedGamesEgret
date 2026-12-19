import {
  Attribute3D,
  Geometry3D,
  Mesh3D,
  Object3D,
  createStandardMaterial3D,
  createCustomShader3D,
  linearColor3D
} from '@egret/engine/world3d';
import { Cast, gold, gild, iron, enamel } from './atelier3d.mjs';
import { MATERIAL_KIND, sampleNormal } from '../sim/terrain-sdf.mjs';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hash2(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

const TERRAIN_GLSL = `
float tHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float tNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
    mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 customFragment(vec4 lit, vec3 p, vec3 n, vec2 uv) {
  float time = uCustom[0].x;
  float rockMask = uv.x;   // 1.0 = 下层玄武岩/黑曜石岩壁, 0.0 = 草皮/黄铜甲板
  float scorchHeat = uv.y; // 实时爆炸弹坑余烬热度
  vec3 c = lit.rgb;

  if (rockMask > 0.15) {
    float v = p.y + 0.24 * sin(p.x*1.36) + 0.25*tNoise(p.xy*2.1);
    float bands = fract(v * 0.95);
    float g = tHash(floor(vec2(p.x+0.27*v,v)*vec2(1.36,0.95)));
    c *= mix(1.0, 0.67 + 0.37*g + 0.23*bands, rockMask);
    c += vec3(0.015,0.006,0.01) * rockMask * (1.0-bands);
  }
  if (scorchHeat > 0.01) {
    float nA = tNoise(p.xy * 3.8 + vec2(p.z * 1.9, -p.z * 1.4));
    float nB = tNoise(p.xy * 8.4 - vec2(p.z * 2.6, time * 0.15));
    float fissure = pow(clamp(1.0 - abs(nA * 0.7 + nB * 0.3 - 0.5) * 3.8, 0.0, 1.0), 2.3);
    float charMask = clamp(scorchHeat * 1.3, 0.0, 0.9);
    c = mix(c, c * vec3(0.14, 0.11, 0.12), charMask);
    float ember = scorchHeat * (0.32 + 1.45 * fissure) * (0.86 + 0.14 * sin(time * 6.5 + p.x * 3.1));
    vec3 emberColor = mix(vec3(2.3, 0.44, 0.05), vec3(3.9, 1.72, 0.34), clamp(fissure * scorchHeat, 0.0, 1.0));
    c += emberColor * ember;
  }
  return vec4(c, lit.a);
}
`;

const TERRAIN_WGSL = `
fn tHash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn tNoise(p: vec2f) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(tHash(i), tHash(i + vec2f(1.0, 0.0)), f.x),
    mix(tHash(i + vec2f(0.0, 1.0)), tHash(i + vec2f(1.0, 1.0)), f.x),
    f.y
  );
}
fn customFragment(lit: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let time = material.custom[0].x;
  let rockMask = uv.x;
  let scorchHeat = uv.y;
  var c = lit.rgb;

  if (rockMask > 0.15) {
    let v = p.y + 0.24 * sin(p.x*1.36) + 0.25*tNoise(p.xy*2.1);
    let bands = fract(v * 0.95);
    let g = tHash(floor(vec2f(p.x+0.27*v,v)*vec2f(1.36,0.95)));
    c *= mix(1.0, 0.67 + 0.37*g + 0.23*bands, rockMask);
    c += vec3f(0.015,0.006,0.01) * rockMask * (1.0-bands);
  }
  if (scorchHeat > 0.01) {
    let nA = tNoise(p.xy * 3.8 + vec2f(p.z * 1.9, -p.z * 1.4));
    let nB = tNoise(p.xy * 8.4 - vec2f(p.z * 2.6, time * 0.15));
    let fissure = pow(clamp(1.0 - abs(nA * 0.7 + nB * 0.3 - 0.5) * 3.8, 0.0, 1.0), 2.3);
    let charMask = clamp(scorchHeat * 1.3, 0.0, 0.9);
    c = mix(c, c * vec3f(0.14, 0.11, 0.12), charMask);
    let ember = scorchHeat * (0.32 + 1.45 * fissure) * (0.86 + 0.14 * sin(time * 6.5 + p.x * 3.1));
    let emberColor = mix(vec3f(2.3, 0.44, 0.05), vec3f(3.9, 1.72, 0.34), clamp(fissure * scorchHeat, 0.0, 1.0));
    c += emberColor * ember;
  }
  return vec4f(c, lit.a);
}
`;

// Decorations are owned by a dirty SDF chunk. A crater rebuild removes
// attached plates, pebbles and tufts along with their supporting rock.
function turbine(b,x,y,r,hot,ice) {
  const z = 2.68;
  for (const [size,depth,c] of [[1.1,0,iron],[0.914,0.092,0x52242e],[0.761,0.131,0xb9612a],[0.698,0.199,iron]]) {
    b.rod(c,[x,y,z-0.894],[x,y,z+depth],size*r,size*r,32);
  }
  for (let i=0; i<12; i++) {
    const a = i*Math.PI/6, u=Math.cos(a), v=Math.sin(a);
    b.box(0x935229,x+u*r*1.061,y+v*r*1.061,z-0.052,r*0.329,r*0.312,0.175,a);
    b.orb(gold,x+u*r*0.972,y+v*r*0.972,z+0.081,r*0.061);
    b.box(0x935229,x+u*r*0.442,y+v*r*0.442,z+0.233,r*0.474,r*0.138,0.117,a+0.518);
  }
  b.rod(gold,[x,y,z+0.207],[x,y,z+0.352],0.3*r,0.272*r,12);
  b.rod(hot?0xff4c10:ice?0x44beef:0x733528,[x,y,z+0.34],[x,y,z+0.386],r*0.167,r*0.166,10);
}

function outcrop(b,x,y,z,r,seed,color) {
  // A chipped lip, shear face and two lighter sloping planes. Paint each
  // facet separately so the rocks retain their shape at phone resolution.
  const rim = [
    [-0.687,-0.199],[-0.46,-0.702],[0.371,-0.561],[0.681,0.12],
    [0.364,0.457],[-0.42,0.502]
  ];
  const n=rim.length;
  for (let j=0;j<n;j++) {
    const k=b.p.length/3, [u,v]=rim[j], [a,c]=rim[(j+1)%n];
    const normal = [0,0.071,0.9975];
    const intensity = [0.57,0.476,0.684,0.93,1.191,0.917][j];
    b.vertex(x+u*r,y+(v*1.54+seed*u*0.39)*r,z-0.126,...normal,color,intensity);
    b.vertex(x+a*r,y+(c*1.54+seed*a*0.39)*r,z-0.126,...normal,color,intensity);
    b.vertex(x+(seed-0.42)*r*0.49,y+0.271*r,z+0.32*r,...normal,color,intensity);
    b.idx.push(k,k+1,k+2);
  }
}

function decorateChunk(terrain,theme,start,end,root,material) {
  const {minX,minY,cell,cols,rows,sdf} = terrain;
  const hot = theme.liquidKind==='lava', ice = theme.biome==='crystal';
  const cast = new Cast(0.57);
  for(let ix=start;ix<end;ix++) {
    const x = minX+cell*(ix+0.5);
    for(let iy=1;iy<rows-1;iy++) {
      const i=iy*cols+ix, y=minY+cell*iy, a=sdf[i], b=sdf[i+cols];
      if (a>0 || craterScarAt(terrain.craters,x,y)) continue;
      const seed = hash2(ix,iy);
      if (a<-0.61 && seed>0.951) {
        const r = Math.min(-a*0.721,0.587+hash2(iy,ix)*1.585);
        const c=hot ? 0x391f34 : ice ? 0x364879 : 0x5f4151;
        outcrop(cast,x,y,frontReliefZ(x,y,a),r,hash2(x,y),c);
      }
      if (a<-1.38 && ix%24===11 && iy===31) {
        const r = Math.min(1.168,-a*0.598);
        const z = 2.617;
        const radius = Math.min(-a*0.785,2.111);
        for(const h of [-0.149,0.147]) {
          cast.rod(0x965029,[x-radius,y+h,z-0.065],[x+radius,y+h,z-0.065],0.119);
          for (const u of [-1,1]) {
            const X = x+u*radius;
            cast.rod(iron,[X-u*0.201,y+h,z-0.065],[X,y+h,z-0.065],0.144);
            cast.rod(gold,[X-u*0.223,y+h,z-0.065],[X-u*0.162,y+h,z-0.065],0.151);
            cast.rod(0x965029,[X,y+h,z-0.065],[X,y+h,z-1.091],0.111);
          }
        }
        turbine(cast,x,y,r,hot,ice);
      }
      if (b<=0) continue;
      const h = y+cell*a/(a-b);
      if (sampleNormal(terrain,x,h).y<0.57) continue;
      const deck = terrain.mat[i]===MATERIAL_KIND.BRASS_DECK || hot;
      if (deck) {
        if(ix%2)continue;
        cast.box(0x673123,x,h-0.291,1.589,0.486,0.51,0.195);
        cast.box(gold,x,h-0.203,1.717,0.46,0.286,0.119);
        cast.box(gild,x,h-0.044,1.737,0.5,0.092,0.136);
        cast.orb(iron,x,h-0.231,1.787,0.081,0.081,0.052);
        cast.orb(gild,x,h-0.21,1.822,0.041);
      } else {
        const foliage = seed>0.573 ? (ice?0x438b90:0x38693a) : (ice?0x58bbb7:0x799028);
        cast.orb(foliage,x,h-0.225,1.462,0.283,0.081+0.169*seed,0.099,seed*0.482);
        if(seed>0.77) {
          const length = 0.437+hash2(x,h)*0.893;
          cast.rod(foliage,[x,h-0.054,1.51],[x-0.082,h-length,1.97],0.121,0.019);
          for (let j=1;j<=4;j++) {
            const side = j%2===0 ? -1 : 1;
            cast.orb(foliage,x+0.097*side,h-length*0.228*j,1.47+j*0.143,0.086,0.181,0.062,side*0.547,9);
          }
        }
        if(seed>0.384) for (const u of [-1,0,1]) {
          cast.rod(u===0?0xd7c348:0x809928,[x,h-0.028,1.147],[x+u*0.138,h+0.295*seed-0.102*Math.abs(u),1.144],0.065,0.004,5);
        }
        if (seed>0.902) cast.orb(0xff9534,x,h+0.179,1.26,0.089);
      }
    }
  }
  return cast.idx.length ? cast.mesh(root,material) : null;
}

export function createTerrainView3D(terrain, theme, { prepareOnly = false } = {}) {
  const root = new Object3D();
  root.name = 'SkyforgeIslands3D';
  const isVolcano = theme.biome === 'volcano' || theme.biome === 'boss_volcano';
  const isCrystal = theme.biome === 'crystal';

  const material = createStandardMaterial3D({
    roughness: 0.76,
    metallic: 0.08,
    vertexColors: true
  });

  const shader = createCustomShader3D({
    key: 'skyforge-strata-v3',
    glsl: TERRAIN_GLSL,
    wgsl: TERRAIN_WGSL,
    uniforms: [0, isVolcano ? 1 : 0, isCrystal ? 1 : 0, 0]
  });
  material.shader = shader;

  const chunkMeshes = [];
  const count = prepareOnly ? 1 : terrain.chunks;
  for (let c = 0; c < count; c++) {
    const geom = new Geometry3D();
    geom.setAttribute('position', new Attribute3D(new Float32Array(9), 3));
    geom.setAttribute('normal', new Attribute3D(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    geom.setAttribute('uv', new Attribute3D(new Float32Array(6), 2));
    geom.setAttribute('color', new Attribute3D(new Float32Array(9), 3));
    const mesh = new Mesh3D(geom, material);
    mesh.name = `IslandChunk-${c}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    root.addChild(mesh);
    chunkMeshes.push(mesh);
  }

  const trim = enamel();
  const decoration = [];

  let syncedVersion = -1;

  function rebuildDirtyChunks(forceAll = false) {
    if (!forceAll && syncedVersion === terrain.version) return;
    const colsPerChunk = Math.ceil((terrain.cols - 1) / terrain.chunks);
    for (let c = 0; c < terrain.chunks; c++) {
      if (!forceAll && !terrain.dirtyChunks[c]) continue;
      terrain.dirtyChunks[c] = 0;
      const ixStart = c * colsPerChunk;
      const ixEnd = Math.min(terrain.cols - 1, (c + 1) * colsPerChunk);
      buildChunkGeometry(terrain, theme, ixStart, ixEnd, chunkMeshes[c]);
      if (decoration[c]) {
        root.removeChild(decoration[c]);
        decoration[c].geometry.dispose();
      }
      decoration[c] = decorateChunk(terrain,theme,ixStart,ixEnd,root,trim);
    }
    syncedVersion = terrain.version;
  }

  if (!prepareOnly) rebuildDirtyChunks(true);

  return {
    root,
    material,
    chunkMeshes,
    sync(timeSeconds, forceAll = false) {
      shader.uniforms[0] = timeSeconds;
      shader.uniforms[1] = isVolcano ? 1 : 0;
      rebuildDirtyChunks(forceAll);
    },
    dispose() {
      for (const m of chunkMeshes) m.geometry?.dispose();
      material.dispose();
      for (const item of decoration) item?.geometry.dispose();
      trim.dispose();
    }
  };
}

function craterHeatAt(craters, x, y) {
  let maxHeat = 0;
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    if (c.ice || c.heat <= 0.01) continue;
    const nx = (x - c.x) / Math.max(0.25, c.rx);
    const ny = (y - c.y) / Math.max(0.25, c.ry);
    const ell = Math.hypot(nx, ny);
    if (ell >= 0.7 && ell <= 1.52) {
      const band = 1 - Math.abs(ell - 1.04) / 0.48;
      if (band > 0) {
        const h = band * c.heat;
        if (h > maxHeat) maxHeat = h;
      }
    }
  }
  return clamp(maxHeat, 0, 1.45);
}

function craterScarAt(craters, x, y) {
  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const nx = (x - c.x) / Math.max(0.25, c.rx + 0.45);
    const ny = (y - c.y) / Math.max(0.25, c.ry + 0.45);
    if (nx * nx + ny * ny <= 1.08) return true;
  }
  return false;
}

function vertexShadeColor(terrain, theme, x, y, sdfVal, matKind, normalY) {
  const isVolcano = theme.biome === 'volcano' || theme.biome === 'boss_volcano';
  const isCrystal = theme.biome === 'crystal';
  const tone = valueNoise2(x * 0.65, y * 0.65);
  const scarred = craterScarAt(terrain.craters, x, y);

  let hex = 0x455064;
  let rockMask = 1.0;

  if (matKind === MATERIAL_KIND.ICE_GLAZE) {
    hex = normalY > 0.35 ? 0x8cf4ff : 0x4cb8e8;
    rockMask = 0.2;
  } else if (matKind === MATERIAL_KIND.BRASS_DECK && !scarred) {
    hex = normalY > 0.35 ? 0xad541f : 0x6c341d;
    rockMask = 0.0;
  } else if (matKind === MATERIAL_KIND.BEDROCK_CORE) {
    hex = 0x2f2a32;
    rockMask = 0.85;
  } else if (matKind === MATERIAL_KIND.OBSIDIAN_FORGE || isVolcano) {
    if (normalY > 0.48 && !scarred && sdfVal > -0.55) {
      hex = 0xb15629; // 黑曜石平台顶层铆钉黄铜包边
      rockMask = 0.0;
    } else {
      hex = tone > 0.5 ? 0x261929 : 0x372031;
      rockMask = 1.0;
    }
  } else {
    const rockHex = isCrystal
      ? (tone > 0.5 ? 0x334463 : 0x26334d)
      : (tone > 0.5 ? 0x533846 : 0x433041);
    if (!scarred && normalY > 0.08 && sdfVal > -1.05) {
      const grassHex = isCrystal ? 0x548891 : tone > 0.45 ? 0x889c2e : 0x48803b;
      const soilHex = isCrystal ? 0x3f5b74 : 0x754633;
      const grassT = clamp((normalY - 0.34) * 3.2, 0, 1) * clamp((sdfVal + 0.78) * 1.9, 0, 1);
      const soilT = clamp((normalY - 0.1) * 2.6, 0, 1) * clamp((sdfVal + 1.02) * 1.8, 0, 1);
      const rLin = linearColor3D(rockHex);
      const sLin = linearColor3D(soilHex);
      const gLin = linearColor3D(grassHex);
      const m0 = [
        rLin[0] + (sLin[0] - rLin[0]) * soilT,
        rLin[1] + (sLin[1] - rLin[1]) * soilT,
        rLin[2] + (sLin[2] - rLin[2]) * soilT
      ];
      const depthDarken = clamp(1.04 + sdfVal * 0.06, 0.72, 1.06);
      return {
        r: (m0[0] + (gLin[0] - m0[0]) * grassT) * depthDarken,
        g: (m0[1] + (gLin[1] - m0[1]) * grassT) * depthDarken,
        b: (m0[2] + (gLin[2] - m0[2]) * grassT) * depthDarken,
        rockMask: clamp(1 - Math.max(grassT, soilT * 0.8), 0, 1)
      };
    }
    hex = rockHex;
    rockMask = 1.0;
  }

  const lin = linearColor3D(hex);
  const depthDarken = clamp(1.04 + sdfVal * 0.06, 0.72, 1.06);
  return {
    r: lin[0] * depthDarken,
    g: lin[1] * depthDarken,
    b: lin[2] * depthDarken,
    rockMask
  };
}

function frontReliefZ(x, y, sdfVal) {
  const depthFactor = clamp(-sdfVal / 1.5, 0, 1);
  const swell = (valueNoise2(x * 0.55, y * 0.55) - 0.5) * 0.36;
  return 1.32 + depthFactor * (0.68 + swell);
}

function frontReliefNormal(x, y, sdfVal) {
  const e = 0.28;
  const zx1 = frontReliefZ(x + e, y, sdfVal);
  const zx0 = frontReliefZ(x - e, y, sdfVal);
  const zy1 = frontReliefZ(x, y + e, sdfVal);
  const zy0 = frontReliefZ(x, y - e, sdfVal);
  const dzdx = (zx1 - zx0) / (2 * e);
  const dzdy = (zy1 - zy0) / (2 * e);
  const len = Math.hypot(-dzdx, -dzdy, 1) || 1;
  return { nx: -dzdx / len, ny: -dzdy / len, nz: 1 / len };
}

function buildChunkGeometry(terrain, theme, ixStart, ixEnd, mesh) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const { minX, minY, cell, cols, rows, sdf, mat, craters } = terrain;

  const pushVertex = (px, py, pz, nx, ny, nz, r, g, b, rockMask, heat) => {
    const idx = positions.length / 3;
    positions.push(px, py, pz);
    normals.push(nx, ny, nz);
    uvs.push(rockMask, heat);
    colors.push(r, g, b);
    return idx;
  };

  for (let iy = 0; iy < rows - 1; iy++) {
    const y0 = minY + iy * cell;
    const y1 = y0 + cell;
    const row0 = iy * cols;
    const row1 = row0 + cols;

    for (let ix = ixStart; ix < ixEnd; ix++) {
      const d0 = sdf[row0 + ix];
      const d1 = sdf[row0 + ix + 1];
      const d2 = sdf[row1 + ix + 1];
      const d3 = sdf[row1 + ix];

      const s0 = d0 <= 0 ? 1 : 0;
      const s1 = d1 <= 0 ? 1 : 0;
      const s2 = d2 <= 0 ? 1 : 0;
      const s3 = d3 <= 0 ? 1 : 0;
      const mask = s0 | (s1 << 1) | (s2 << 2) | (s3 << 3);
      if (mask === 0) continue;

      const x0 = minX + ix * cell;
      const x1 = x0 + cell;

      const corners = [
        { x: x0, y: y0, d: d0, m: mat[row0 + ix] },
        { x: x1, y: y0, d: d1, m: mat[row0 + ix + 1] },
        { x: x1, y: y1, d: d2, m: mat[row1 + ix + 1] },
        { x: x0, y: y1, d: d3, m: mat[row1 + ix] }
      ];
      const insideFlags = [s0, s1, s2, s3];
      const cellMat = corners.find((c) => c.m !== MATERIAL_KIND.AIR)?.m ?? MATERIAL_KIND.TURF_BASALT;

      const poly = [];
      const boundaryPts = [];

      for (let e = 0; e < 4; e++) {
        const cur = corners[e];
        const nxt = corners[(e + 1) & 3];
        const curIn = insideFlags[e];
        const nxtIn = insideFlags[(e + 1) & 3];

        if (curIn) {
          poly.push({ x: cur.x, y: cur.y, d: cur.d, onBoundary: false });
        }
        if (curIn !== nxtIn) {
          const denom = cur.d - nxt.d;
          const t = Math.abs(denom) < 1e-6 ? 0.5 : clamp(cur.d / denom, 0, 1);
          const bx = cur.x + (nxt.x - cur.x) * t;
          const by = cur.y + (nxt.y - cur.y) * t;
          const bp = { x: bx, y: by, d: 0, onBoundary: true };
          poly.push(bp);
          boundaryPts.push(bp);
        }
      }

      if (poly.length >= 3) {
        const frontIds = [];
        for (let k = 0; k < poly.length; k++) {
          const pt = poly[k];
          const z = pt.onBoundary ? 1.32 : frontReliefZ(pt.x, pt.y, pt.d);
          const nrm = frontReliefNormal(pt.x, pt.y, pt.d);
          const surfN = sampleNormal(terrain, pt.x, pt.y);
          const heat = craterHeatAt(craters, pt.x, pt.y);
          const col = vertexShadeColor(terrain, theme, pt.x, pt.y, pt.d, cellMat, surfN.y);
          frontIds.push(pushVertex(pt.x, pt.y, z, nrm.nx, nrm.ny, nrm.nz, col.r, col.g, col.b, col.rockMask, heat));
        }
        for (let k = 1; k < frontIds.length - 1; k++) {
          indices.push(frontIds[0], frontIds[k], frontIds[k + 1]);
        }
      }

      if (boundaryPts.length >= 2) {
        const pairs = boundaryPts.length === 4
          ? [[boundaryPts[0], boundaryPts[1]], [boundaryPts[2], boundaryPts[3]]]
          : [[boundaryPts[0], boundaryPts[1]]];

        for (const [pA, pB] of pairs) {
          const segDx = pB.x - pA.x;
          const segDy = pB.y - pA.y;
          const segLen = Math.hypot(segDx, segDy);
          if (segLen < 1e-4) continue;

          const gx = (d1 + d2) - (d0 + d3);
          const gy = (d3 + d2) - (d0 + d1);
          let nx = segDy / segLen;
          let ny = -segDx / segLen;
          let a = pA;
          let b = pB;
          if (nx * gx + ny * gy < 0) {
            nx = -nx;
            ny = -ny;
            a = pB;
            b = pA;
          }

          const heatA = craterHeatAt(craters, a.x, a.y);
          const heatB = craterHeatAt(craters, b.x, b.y);
          const colA = vertexShadeColor(terrain, theme, a.x, a.y, 0, cellMat, ny);
          const colB = vertexShadeColor(terrain, theme, b.x, b.y, 0, cellMat, ny);

          const lip = ny > 0.35 ? 0.18 : 0.08;
          const rings = [
            { z: 1.32, out: 0.0, nz: 0.45 },
            { z: 0.85, out: lip, nz: 0.15 },
            { z: -1.45, out: 0.0, nz: -0.25 }
          ];

          for (let r = 0; r < rings.length - 1; r++) {
            const r0 = rings[r];
            const r1 = rings[r + 1];
            const n0Len = Math.hypot(nx, ny, r0.nz) || 1;
            const n1Len = Math.hypot(nx, ny, r1.nz) || 1;

            const v00 = pushVertex(
              a.x + nx * r0.out, a.y + ny * r0.out, r0.z,
              nx / n0Len, ny / n0Len, r0.nz / n0Len,
              colA.r, colA.g, colA.b, colA.rockMask, heatA
            );
            const v10 = pushVertex(
              b.x + nx * r0.out, b.y + ny * r0.out, r0.z,
              nx / n0Len, ny / n0Len, r0.nz / n0Len,
              colB.r, colB.g, colB.b, colB.rockMask, heatB
            );
            const v11 = pushVertex(
              b.x + nx * r1.out, b.y + ny * r1.out, r1.z,
              nx / n1Len, ny / n1Len, r1.nz / n1Len,
              colB.r * 0.82, colB.g * 0.82, colB.b * 0.82, colB.rockMask, heatB
            );
            const v01 = pushVertex(
              a.x + nx * r1.out, a.y + ny * r1.out, r1.z,
              nx / n1Len, ny / n1Len, r1.nz / n1Len,
              colA.r * 0.82, colA.g * 0.82, colA.b * 0.82, colA.rockMask, heatA
            );

            const dotOut = ((b.y - a.y) * (r1.z - r0.z)) * nx + (-(b.x - a.x) * (r1.z - r0.z)) * ny;
            if (dotOut >= 0) {
              indices.push(v00, v10, v11, v00, v11, v01);
            } else {
              indices.push(v00, v11, v10, v00, v01, v11);
            }
          }
        }
      }
    }
  }

  const prev = mesh.geometry;
  if (positions.length === 0 || indices.length === 0) {
    mesh.visible = false;
    return;
  }

  const vertexCount = positions.length / 3;
  const geom = new Geometry3D();
  geom.setAttribute('position', new Attribute3D(new Float32Array(positions), 3));
  geom.setAttribute('normal', new Attribute3D(new Float32Array(normals), 3));
  geom.setAttribute('uv', new Attribute3D(new Float32Array(uvs), 2));
  geom.setAttribute('color', new Attribute3D(new Float32Array(colors), 3));
  const indexArray = vertexCount > 65530 ? new Uint32Array(indices) : new Uint16Array(indices);
  geom.setIndex(indexArray);

  mesh.geometry = geom;
  mesh.visible = true;
  prev?.dispose();
}
