// 2.5D 立体厚岩层可破坏地形网格构建器（Marching Squares 精确零等值面 + 三维斜面岩层挤出）：
// 采用逐像素多面体玄武岩块面法线裂隙与锐利奥术晶脉着色器（GLSL + WGSL 双后端），
// 彻底消除网格采样锯齿，呈现对标效果图的多层草甸垂檐、铆钉黄铜甲板、自发光晶脉及炽热熔岩裂纹弹坑！

import {
  Attribute3D,
  Geometry3D,
  Mesh3D,
  Object3D,
  createConeGeometry3D,
  createCustomShader3D,
  createSurfaceMaterial3D,
  createUnlitMaterial3D,
  linearColor3D
} from '@egret/engine/world3d';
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
// 逐像素沃罗诺伊岩石块面与锐利晶脉裂隙
vec2 rockVoronoi(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float md = 8.0;
  float md2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = vec2(tHash(n + g), tHash(n + g + vec2(17.0, 31.0)));
      vec2 r = g + (0.18 + 0.64 * o) - f;
      float d = dot(r, r);
      if (d < md) {
        md2 = md;
        md = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return vec2(sqrt(md), sqrt(md2) - sqrt(md));
}

vec4 customFragment(vec4 lit, vec3 p, vec3 n, vec2 uv) {
  float time = uCustom[0].x;
  float volcano = uCustom[0].y;
  float rockMask = uv.x;   // 1.0 = 下层玄武岩/黑曜石岩壁, 0.0 = 草皮/黄铜甲板
  float scorchHeat = uv.y; // 实时爆炸弹坑余烬热度
  vec3 c = lit.rgb;

  // 1) 逐像素多面体玄武岩块面明暗与晶脉细缝（彻底告别网格块感！）
  if (rockMask > 0.15) {
    vec2 vor = rockVoronoi(p.xy * 0.72 + vec2(p.z * 0.35, -p.z * 0.25));
    float blockShade = 0.76 + 0.36 * smoothstep(0.05, 0.65, vor.x);
    float darkCrevice = smoothstep(0.0, 0.11, vor.y);
    c *= mix(1.0, blockShade * (0.58 + 0.42 * darkCrevice), rockMask);

    // 仅在深部岩石裂隙处点亮纤细锐利的青色奥术晶脉 / 熔火金脉
    float pocket = smoothstep(0.56, 0.82, tNoise(p.xy * 0.28 + vec2(3.7, -1.9)));
    float thinCrack = (1.0 - smoothstep(0.0, 0.065, vor.y)) * pocket * rockMask;
    if (thinCrack > 0.01) {
      float pulse = 0.82 + 0.18 * sin(time * 2.8 + p.x * 0.8 + p.y);
      vec3 veinCol = mix(vec3(0.06, 1.65, 2.55), vec3(2.55, 0.62, 0.08), volcano);
      c += veinCol * thinCrack * pulse * 1.15;
    }
  }

  // 2) 欧美潮玩立体边缘高光（Fresnel Rim）
  float rim = pow(clamp(1.0 - abs(n.z), 0.0, 1.0), 2.4);
  vec3 rimTint = mix(vec3(0.18, 0.38, 0.58), vec3(0.68, 0.24, 0.07), volcano);
  c += rimTint * rim * 0.22;

  // 3) 实时爆炸弹坑 HDR 白炽熔岩裂纹与焦黑炭化边缘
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
fn rockVoronoi(x: vec2f) -> vec2f {
  let n = floor(x);
  let f = fract(x);
  var md = 8.0;
  var md2 = 8.0;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let g = vec2f(f32(i), f32(j));
      let o = vec2f(tHash(n + g), tHash(n + g + vec2f(17.0, 31.0)));
      let r = g + (0.18 + 0.64 * o) - f;
      let d = dot(r, r);
      if (d < md) {
        md2 = md;
        md = d;
      } else if (d < md2) {
        md2 = d;
      }
    }
  }
  return vec2f(sqrt(md), sqrt(md2) - sqrt(md));
}
fn customFragment(lit: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let time = material.custom[0].x;
  let volcano = material.custom[0].y;
  let rockMask = uv.x;
  let scorchHeat = uv.y;
  var c = lit.rgb;

  if (rockMask > 0.15) {
    let vor = rockVoronoi(p.xy * 0.72 + vec2f(p.z * 0.35, -p.z * 0.25));
    let blockShade = 0.76 + 0.36 * smoothstep(0.05, 0.65, vor.x);
    let darkCrevice = smoothstep(0.0, 0.11, vor.y);
    c *= mix(1.0, blockShade * (0.58 + 0.42 * darkCrevice), rockMask);

    let pocket = smoothstep(0.56, 0.82, tNoise(p.xy * 0.28 + vec2f(3.7, -1.9)));
    let thinCrack = (1.0 - smoothstep(0.0, 0.065, vor.y)) * pocket * rockMask;
    if (thinCrack > 0.01) {
      let pulse = 0.82 + 0.18 * sin(time * 2.8 + p.x * 0.8 + p.y);
      let veinCol = mix(vec3f(0.06, 1.65, 2.55), vec3f(2.55, 0.62, 0.08), volcano);
      c += veinCol * thinCrack * pulse * 1.15;
    }
  }

  let rim = pow(clamp(1.0 - abs(n.z), 0.0, 1.0), 2.4);
  let rimTint = mix(vec3f(0.18, 0.38, 0.58), vec3f(0.68, 0.24, 0.07), volcano);
  c += rimTint * rim * 0.22;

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

export function createTerrainView3D(terrain, theme) {
  const root = new Object3D();
  root.name = 'SkyforgeIslands3D';
  const isVolcano = theme.biome === 'volcano' || theme.biome === 'boss_volcano';
  const isCrystal = theme.biome === 'crystal';

  const material = createSurfaceMaterial3D({
    surface: 'stone',
    scale: 1.65,
    strength: 0.36,
    bump: 0.68,
    roughness: 0.76,
    metallic: 0.08,
    vertexColors: true
  });

  const shader = createCustomShader3D({
    key: 'skyforge-terrain-voronoi-v2',
    glsl: TERRAIN_GLSL,
    wgsl: TERRAIN_WGSL,
    uniforms: [0, isVolcano ? 1 : 0, isCrystal ? 1 : 0, 0]
  });
  material.shader = shader;

  const chunkMeshes = [];
  for (let c = 0; c < terrain.chunks; c++) {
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

  // 在浮空岛岩壁底部点缀突出岩层的 3D 发光奥术水晶簇（复刻场景效果图的立体外露青晶簇！）
  const crystalClusterMat = createUnlitMaterial3D({
    color: isVolcano ? [2.6, 0.72, 0.12] : [0.18, 2.05, 2.85]
  });
  if (!isVolcano) {
    const outcrops = [
      { x: -17.5, y: -3.2, z: 1.35, rz: 2.35, s: 1.1 },
      { x: -11.4, y: -3.8, z: 1.3, rz: -2.4, s: 0.95 },
      { x: 11.8, y: -3.7, z: 1.3, rz: 2.4, s: 0.95 },
      { x: 17.6, y: -3.1, z: 1.35, rz: -2.35, s: 1.15 }
    ];
    for (const oc of outcrops) {
      const grp = new Object3D();
      grp.setPosition(oc.x, oc.y, oc.z);
      grp.setRotation(0.25, 0, oc.rz);
      for (let k = -1; k <= 1; k++) {
        const prism = new Mesh3D(
          createConeGeometry3D({ radius: 0.36 * oc.s, height: (k === 0 ? 1.65 : 1.15) * oc.s, radialSegments: 5 }),
          crystalClusterMat
        );
        prism.setPosition(k * 0.28, 0.4, 0);
        prism.setRotation(0, k * 0.4, -k * 0.28);
        grp.addChild(prism);
      }
      root.addChild(grp);
    }
  }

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
    }
    syncedVersion = terrain.version;
  }

  rebuildDirtyChunks(true);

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
      crystalClusterMat.dispose();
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
    hex = normalY > 0.35 ? 0xd89932 : 0x996520;
    rockMask = 0.0;
  } else if (matKind === MATERIAL_KIND.BEDROCK_CORE) {
    hex = 0x2f2a32;
    rockMask = 0.85;
  } else if (matKind === MATERIAL_KIND.OBSIDIAN_FORGE || isVolcano) {
    if (normalY > 0.48 && !scarred && sdfVal > -0.55) {
      hex = 0xb8822d; // 黑曜石平台顶层铆钉黄铜包边
      rockMask = 0.0;
    } else {
      hex = tone > 0.5 ? 0x2b2128 : 0x38282b;
      rockMask = 1.0;
    }
  } else {
    // 浮空飞艇岛 & 水晶群岛：利用连续法线与 SDF 深度平滑插值翠绿草皮 → 暖褐泥土 → 玄武岩，消除网格阶梯感
    const rockHex = isCrystal
      ? (tone > 0.5 ? 0x334463 : 0x26334d)
      : (tone > 0.5 ? 0x4b5668 : 0x394252);
    if (!scarred && normalY > 0.08 && sdfVal > -1.05) {
      const grassHex = tone > 0.45 ? 0x56cf3a : 0x38ab34;
      const soilHex = 0x6e5136;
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
