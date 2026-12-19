// 2D 有符号距离场（SDF）可破坏浮空岛地形核心：
// 负值代表实心岩层/黄铜甲板，正值代表天空。支持任意悬空石拱桥、洞穴掏空、材质抗爆系数与熔岩焦痕弹坑记录，
// 并按 8 个水平区块（Chunks）追踪脏标记，供 World3D 表现层毫秒级局部重构 3D 立体岩层网格。

import { fnv1aHash } from './rng.mjs';

export const TERRAIN_BOUNDS = Object.freeze({
  minX: -24,
  maxX: 24,
  minY: -10,
  maxY: 18,
  killY: -9.0,
  cell: 0.25,
  chunks: 8
});

export const MATERIAL_KIND = Object.freeze({
  AIR: 0,
  TURF_BASALT: 1,     // 翠绿草甸 + 玄武岩 + 青色奥术晶脉
  BRASS_DECK: 2,      // 铆钉黄铜装甲板（抗爆系数更高）
  OBSIDIAN_FORGE: 3,  // 黑曜石熔炉岩层 + 金色包边
  ICE_GLAZE: 4,       // 冰封榴弹结冰表层（低摩擦打滑）
  BEDROCK_CORE: 5     // 不可破坏铁砧炉芯（仅用于巨兽熔炉铁塔底座锚点）
});

const MATERIAL_RESISTANCE = Object.freeze({
  [MATERIAL_KIND.AIR]: 1,
  [MATERIAL_KIND.TURF_BASALT]: 1.0,
  [MATERIAL_KIND.BRASS_DECK]: 0.76,
  [MATERIAL_KIND.OBSIDIAN_FORGE]: 0.9,
  [MATERIAL_KIND.ICE_GLAZE]: 1.05,
  [MATERIAL_KIND.BEDROCK_CORE]: 0.0
});

export function createTerrainField() {
  const { minX, maxX, minY, maxY, cell, chunks } = TERRAIN_BOUNDS;
  const cols = Math.round((maxX - minX) / cell) + 1; // 193
  const rows = Math.round((maxY - minY) / cell) + 1; // 113
  const sdf = new Float32Array(cols * rows);
  sdf.fill(12);
  const mat = new Uint8Array(cols * rows);
  const dirtyChunks = new Uint8Array(chunks);
  dirtyChunks.fill(1);

  return {
    minX,
    maxX,
    minY,
    maxY,
    killY: TERRAIN_BOUNDS.killY,
    cell,
    cols,
    rows,
    chunks,
    sdf,
    mat,
    dirtyChunks,
    craters: [],
    version: 1
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function chunkIndexForX(terrain, x) {
  const t = clamp((x - terrain.minX) / (terrain.maxX - terrain.minX), 0, 0.999999);
  return Math.floor(t * terrain.chunks);
}

export function markTerrainRangeDirty(terrain, minX, maxX) {
  const c0 = chunkIndexForX(terrain, minX - terrain.cell * 2);
  const c1 = chunkIndexForX(terrain, maxX + terrain.cell * 2);
  for (let c = c0; c <= c1; c++) terrain.dirtyChunks[c] = 1;
  terrain.version++;
}

function sdRoundedBox(px, py, cx, cy, hx, hy, r = 0.35) {
  const qx = Math.abs(px - cx) - Math.max(0.01, hx - r);
  const qy = Math.abs(py - cy) - Math.max(0.01, hy - r);
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

function sdEllipse(px, py, cx, cy, rx, ry) {
  const dx = (px - cx) / Math.max(0.1, rx);
  const dy = (py - cy) / Math.max(0.1, ry);
  const k = Math.hypot(dx, dy);
  return (k - 1) * Math.min(rx, ry);
}

function smoothUnion(d1, d2, k = 0.45) {
  if (k <= 0.001) return Math.min(d1, d2);
  const h = clamp(0.5 + (0.5 * (d2 - d1)) / k, 0, 1);
  return d2 * (1 - h) + d1 * h - k * h * (1 - h);
}

function smoothSubtract(base, cut, k = 0.25) {
  if (k <= 0.001) return Math.max(base, -cut);
  const h = clamp(0.5 - (0.5 * (base + cut)) / k, 0, 1);
  return base * (1 - h) + (-cut) * h + k * h * (1 - h);
}

export function addSolidBox(terrain, { cx, cy, width, height, round = 0.45, smooth = 0.4, material = MATERIAL_KIND.TURF_BASALT }) {
  const hx = width * 0.5;
  const hy = height * 0.5;
  const { minX, minY, cell, cols, rows, sdf, mat } = terrain;
  for (let iy = 0; iy < rows; iy++) {
    const y = minY + iy * cell;
    for (let ix = 0; ix < cols; ix++) {
      const x = minX + ix * cell;
      const idx = iy * cols + ix;
      const d = sdRoundedBox(x, y, cx, cy, hx, hy, round);
      const next = smoothUnion(sdf[idx], d, smooth);
      if (d <= 0.35 || next < sdf[idx] - 0.02) {
        if (d <= sdf[idx] + 0.25 && mat[idx] !== MATERIAL_KIND.BEDROCK_CORE) {
          mat[idx] = material;
        }
      }
      sdf[idx] = next;
    }
  }
  markTerrainRangeDirty(terrain, cx - hx - 1, cx + hx + 1);
}

export function addSolidEllipse(terrain, { cx, cy, rx, ry, smooth = 0.55, material = MATERIAL_KIND.TURF_BASALT, wave = 0 }) {
  const { minX, minY, cell, cols, rows, sdf, mat } = terrain;
  for (let iy = 0; iy < rows; iy++) {
    const y = minY + iy * cell;
    for (let ix = 0; ix < cols; ix++) {
      const x = minX + ix * cell;
      const idx = iy * cols + ix;
      const ripple = wave ? Math.sin(x * 0.85 + cy) * wave + Math.cos(y * 1.15 - cx) * (wave * 0.6) : 0;
      const d = sdEllipse(x, y, cx, cy, rx, ry) + ripple;
      const next = smoothUnion(sdf[idx], d, smooth);
      if (d <= sdf[idx] + 0.25 && mat[idx] !== MATERIAL_KIND.BEDROCK_CORE) {
        mat[idx] = material;
      }
      sdf[idx] = next;
    }
  }
  markTerrainRangeDirty(terrain, cx - rx - 1.5, cx + rx + 1.5);
}

export function subtractHole(terrain, { cx, cy, rx, ry, smooth = 0.3 }) {
  const { minX, minY, cell, cols, rows, sdf, mat } = terrain;
  for (let iy = 0; iy < rows; iy++) {
    const y = minY + iy * cell;
    for (let ix = 0; ix < cols; ix++) {
      const x = minX + ix * cell;
      const idx = iy * cols + ix;
      if (mat[idx] === MATERIAL_KIND.BEDROCK_CORE) continue;
      const d = sdEllipse(x, y, cx, cy, rx, ry);
      sdf[idx] = smoothSubtract(sdf[idx], d, smooth);
      if (sdf[idx] > 0.3) mat[idx] = MATERIAL_KIND.AIR;
    }
  }
  markTerrainRangeDirty(terrain, cx - rx - 1, cx + rx + 1);
}

export function sampleSdf(terrain, x, y) {
  const { minX, minY, cell, cols, rows, sdf } = terrain;
  const gx = (x - minX) / cell;
  const gy = (y - minY) / cell;
  if (gx < 0 || gy < 0 || gx >= cols - 1 || gy >= rows - 1) {
    const cx = clamp(gx, 0, cols - 1);
    const cy = clamp(gy, 0, rows - 1);
    const edge = sdf[Math.round(cy) * cols + Math.round(cx)];
    const outside = Math.hypot(gx - cx, gy - cy) * cell;
    return Math.max(0.25, edge) + outside;
  }
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const row0 = iy * cols + ix;
  const row1 = row0 + cols;
  const v00 = sdf[row0];
  const v10 = sdf[row0 + 1];
  const v01 = sdf[row1];
  const v11 = sdf[row1 + 1];
  const a = v00 + (v10 - v00) * fx;
  const b = v01 + (v11 - v01) * fx;
  return a + (b - a) * fy;
}

export function sampleMaterial(terrain, x, y) {
  const ix = clamp(Math.round((x - terrain.minX) / terrain.cell), 0, terrain.cols - 1);
  const iy = clamp(Math.round((y - terrain.minY) / terrain.cell), 0, terrain.rows - 1);
  return terrain.mat[iy * terrain.cols + ix] || MATERIAL_KIND.TURF_BASALT;
}

export function sampleNormal(terrain, x, y) {
  const e = terrain.cell * 0.85;
  const dx = sampleSdf(terrain, x + e, y) - sampleSdf(terrain, x - e, y);
  const dy = sampleSdf(terrain, x, y + e) - sampleSdf(terrain, x, y - e);
  const len = Math.hypot(dx, dy);
  if (len < 1e-5) return { x: 0, y: 1 };
  return { x: dx / len, y: dy / len };
}

export function isSolidAt(terrain, x, y) {
  return sampleSdf(terrain, x, y) <= 0;
}

/**
 * 实时布尔弹坑雕刻：支持圆形/椭圆穿透弹坑、黄铜装甲抗爆缩放、冰封结冰附着以及炽热熔岩焦痕记录。
 */
export function carveCrater(terrain, {
  x,
  y,
  rx,
  ry = rx,
  glazeIce = false,
  scorchHeat = 1.0
}) {
  const { minX, minY, cell, cols, rows, sdf, mat } = terrain;
  const pad = Math.max(rx, ry) + 1.6;
  const ix0 = clamp(Math.floor((x - pad - minX) / cell), 0, cols - 1);
  const ix1 = clamp(Math.ceil((x + pad - minX) / cell), 0, cols - 1);
  const iy0 = clamp(Math.floor((y - pad - minY) / cell), 0, rows - 1);
  const iy1 = clamp(Math.ceil((y + pad - minY) / cell), 0, rows - 1);

  let carvedCells = 0;
  for (let iy = iy0; iy <= iy1; iy++) {
    const py = minY + iy * cell;
    for (let ix = ix0; ix <= ix1; ix++) {
      const idx = iy * cols + ix;
      const cellMat = mat[idx];
      const resist = MATERIAL_RESISTANCE[cellMat] ?? 1.0;
      if (resist <= 0) continue;
      const px = minX + ix * cell;
      const erx = Math.max(0.2, rx * resist);
      const ery = Math.max(0.2, ry * resist);
      const hole = sdEllipse(px, py, x, y, erx, ery);
      const before = sdf[idx];
      const after = smoothSubtract(before, hole, 0.18);
      if (after > before + 0.005) {
        if (before <= 0 && after > 0) carvedCells++;
        sdf[idx] = after;
        if (after > 0.35) {
          mat[idx] = MATERIAL_KIND.AIR;
        } else if (glazeIce && after <= 0.2 && hole < 0.55) {
          mat[idx] = MATERIAL_KIND.ICE_GLAZE;
        }
      }
    }
  }

  terrain.craters.push({
    x,
    y,
    rx,
    ry,
    heat: glazeIce ? 0 : scorchHeat,
    ice: Boolean(glazeIce),
    age: 0
  });
  if (terrain.craters.length > 36) {
    terrain.craters.shift();
  }
  markTerrainRangeDirty(terrain, x - pad, x + pad);
  return carvedCells;
}

export function coolCraters(terrain, dt) {
  let changed = false;
  for (const c of terrain.craters) {
    c.age += dt;
    if (c.heat > 0.02) {
      const next = Math.max(0, c.heat - dt * 0.14);
      if (Math.abs(next - c.heat) > 0.04) changed = true;
      c.heat = next;
    }
  }
  return changed;
}

/**
 * 在指定 X 处自上而下寻找可站立地表 Y（用于出生点、AI 跃迁选点与立足点厚度探测）。
 */
export function findSurfaceY(terrain, x, fromY = terrain.maxY - 0.5) {
  const step = terrain.cell * 0.5;
  let prevAir = sampleSdf(terrain, x, fromY) > 0;
  for (let y = fromY - step; y >= terrain.minY; y -= step) {
    const d = sampleSdf(terrain, x, y);
    const solid = d <= 0;
    if (prevAir && solid) {
      // 二分逼近精确零等值面
      let lo = y;
      let hi = y + step;
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) * 0.5;
        if (sampleSdf(terrain, x, mid) <= 0) lo = mid;
        else hi = mid;
      }
      return (lo + hi) * 0.5;
    }
    prevAir = !solid;
  }
  return null;
}

/**
 * 测量某落点下方的连续岩层厚度：用于高智商 AI 判断是否值得使用「三叉戟」挖坑秒埋敌人！
 */
export function measureFootingThickness(terrain, x, surfaceY) {
  const step = terrain.cell;
  let depth = 0;
  for (let y = surfaceY - step; y >= terrain.minY; y -= step) {
    if (sampleSdf(terrain, x, y) <= 0) depth += step;
    else break;
  }
  return depth;
}

export function computeTerrainDigest(terrain) {
  // 每隔 7 个采样点抽取量化距离值做快速确定性摘要
  const parts = [];
  const { sdf } = terrain;
  for (let i = 0; i < sdf.length; i += 7) {
    parts.push(Math.round(sdf[i] * 20));
  }
  return fnv1aHash(parts.join(','));
}
