// 分块 2×2×2 微体素可破坏战场网格：
// 每格 2.0m × 2.0m；红砖墙（BRICK）与钛钢墙（STEEL）均由 8-bit subMask（4 个水平象限 × 上下 2 层）精确表达。
// 支持经典坦克大战“削半边砖墙开射击孔”、墙壁法线精确几何跳弹与基地力场钢化筑城。
// Chunked 2x2x2 sub-block destructible battlefield grid: supports half-wall carving, exact surface-normal ricochets, and HQ steel fortification.

import { clamp } from './rng.mjs';

export const COLS = 17;
export const ROWS = 13;
export const TILE_SIZE = 2.0;
export const HALF_W = (COLS * TILE_SIZE) / 2; // 17.0m
export const HALF_H = (ROWS * TILE_SIZE) / 2; // 13.0m
export const SUB_SIZE = TILE_SIZE / 2; // 1.0m

export const TILE = Object.freeze({
  EMPTY: 0,
  BRICK: 1,
  STEEL: 2,
  WATER: 3,
  FOREST: 4,
  ICE: 5,
  HQ: 6
});

// Quadrants in XZ within a tile:
// q = 0: NW (-x, -z), q = 1: NE (+x, -z), q = 2: SW (-x, +z), q = 3: SE (+x, +z)
// Bottom layer bit = 1 << q; Top layer bit = 1 << (q + 4).
export const FULL_MASK = 0xff;

export function tileIndex(col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  return row * COLS + col;
}

export function tileCenterWorld(col, row) {
  return {
    x: -HALF_W + (col + 0.5) * TILE_SIZE,
    z: -HALF_H + (row + 0.5) * TILE_SIZE
  };
}

export function subBlockCenterWorld(col, row, q, layer = 0) {
  const qx = q & 1;
  const qz = (q >> 1) & 1;
  return {
    x: -HALF_W + col * TILE_SIZE + (qx + 0.5) * SUB_SIZE,
    y: 0.36 + layer * 0.72,
    z: -HALF_H + row * TILE_SIZE + (qz + 0.5) * SUB_SIZE
  };
}

export function worldToTile(x, z) {
  const col = Math.floor((x + HALF_W) / TILE_SIZE);
  const row = Math.floor((z + HALF_H) / TILE_SIZE);
  return { col, row };
}

export function quadrantOccupied(mask, q) {
  const bit = (1 << q) | (1 << (q + 4));
  return (mask & bit) !== 0;
}

/** Parse a 13-row × 17-col ASCII blueprint into a destructible battlefield grid + initial props. */
export function createBattleGrid(rows) {
  const tiles = new Uint8Array(COLS * ROWS);
  const subMasks = new Uint8Array(COLS * ROWS);
  const savedRing = [];
  const barrels = [];
  let hq = null;

  for (let r = 0; r < ROWS; r++) {
    const line = (rows[r] ?? '').padEnd(COLS, '.');
    for (let c = 0; c < COLS; c++) {
      const ch = line[c];
      const idx = tileIndex(c, r);
      const center = tileCenterWorld(c, r);
      if (ch === '#') {
        tiles[idx] = TILE.BRICK;
        subMasks[idx] = FULL_MASK;
      } else if (ch === 'h') {
        // Classic half-thickness brick apron around HQ
        tiles[idx] = TILE.BRICK;
        subMasks[idx] = FULL_MASK;
      } else if (ch === '@') {
        tiles[idx] = TILE.STEEL;
        subMasks[idx] = FULL_MASK;
      } else if (ch === '~') {
        tiles[idx] = TILE.WATER;
      } else if (ch === '%') {
        tiles[idx] = TILE.FOREST;
      } else if (ch === '=') {
        tiles[idx] = TILE.ICE;
      } else if (ch === 'B') {
        barrels.push({
          id: `barrel-${c}-${r}`,
          x: center.x,
          z: center.z,
          hp: 25,
          radius: 0.62,
          alive: true
        });
      } else if (ch === 'H') {
        tiles[idx] = TILE.HQ;
        subMasks[idx] = FULL_MASK;
        hq = {
          col: c,
          row: r,
          x: center.x,
          z: center.z,
          hp: 240,
          maxHp: 240,
          radius: 0.92,
          alive: true,
          fortifyTimer: 0
        };
      }
    }
  }

  // Record the 1-tile ring around HQ for the Fortify Shovel power-up
  if (hq) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dc === 0 && dr === 0) continue;
        const c = hq.col + dc;
        const r = hq.row + dr;
        const idx = tileIndex(c, r);
        if (idx >= 0 && tiles[idx] !== TILE.WATER) {
          savedRing.push({ col: c, row: r, idx });
        }
      }
    }
  }

  return {
    cols: COLS,
    rows: ROWS,
    tiles,
    subMasks,
    hqRing: savedRing,
    version: 1,
    initialBarrels: barrels,
    initialHq: hq
  };
}

/** Upgrade HQ perimeter ring to Reinforced Titanium Steel (or restore to crisp Brick when Fortify expires). */
export function setHqFortified(grid, fortified) {
  for (const cell of grid.hqRing) {
    grid.tiles[cell.idx] = fortified ? TILE.STEEL : TILE.BRICK;
    grid.subMasks[cell.idx] = FULL_MASK;
  }
  grid.version++;
}

/** Query ground surface traits under a tank center (concealment in forest, low friction on ice). */
export function sampleSurfaceAt(grid, x, z) {
  const { col, row } = worldToTile(x, z);
  const idx = tileIndex(col, row);
  const kind = idx >= 0 ? grid.tiles[idx] : TILE.EMPTY;
  return {
    col,
    row,
    kind,
    inForest: kind === TILE.FOREST,
    onIce: kind === TILE.ICE
  };
}

/** Damage sub-blocks around (wx, wz) within `radius`. Returns array of shattered 3D sub-block descriptors. */
export function carveExplosionOnGrid(grid, wx, wz, radius, armorBreak = 1) {
  const shattered = [];
  const rCheck = Math.max(0.58, radius);
  const minCol = clamp(Math.floor((wx - rCheck + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const maxCol = clamp(Math.floor((wx + rCheck + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const minRow = clamp(Math.floor((wz - rCheck + HALF_H) / TILE_SIZE), 0, ROWS - 1);
  const maxRow = clamp(Math.floor((wz + rCheck + HALF_H) / TILE_SIZE), 0, ROWS - 1);

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const idx = tileIndex(c, r);
      const t = grid.tiles[idx];
      if (t !== TILE.BRICK && t !== TILE.STEEL) continue;
      if (t === TILE.STEEL && armorBreak < 2) continue;
      let mask = grid.subMasks[idx];
      if (mask === 0) continue;

      for (let q = 0; q < 4; q++) {
        if (!quadrantOccupied(mask, q)) continue;
        const bottom = subBlockCenterWorld(c, r, q, 0);
        const d = Math.hypot(bottom.x - wx, bottom.z - wz);
        if (d <= rCheck + 0.5) {
          const topBit = 1 << (q + 4);
          const botBit = 1 << q;
          // Direct quadrant hit clears full vertical column (opening a true shootable half-wall notch); outer grazing splash chips top layer!
          if (d <= rCheck + 0.28 || (mask & topBit) === 0 || armorBreak >= 2) {
            if (mask & topBit) shattered.push({ ...subBlockCenterWorld(c, r, q, 1), kind: t === TILE.STEEL ? 'steel' : 'brick' });
            if (mask & botBit) shattered.push({ ...bottom, kind: t === TILE.STEEL ? 'steel' : 'brick' });
            mask &= ~(topBit | botBit);
          } else if (mask & topBit) {
            shattered.push({ ...subBlockCenterWorld(c, r, q, 1), kind: t === TILE.STEEL ? 'steel' : 'brick' });
            mask &= ~topBit;
          }
        }
      }

      if (mask !== grid.subMasks[idx]) {
        grid.subMasks[idx] = mask;
        if (mask === 0) grid.tiles[idx] = TILE.EMPTY;
        grid.version++;
      }
    }
  }
  return shattered;
}

/** Circle vs AABB push-out helper for smooth tank sliding along 1m sub-blocks, water moats, HQ and arena walls. */
function pushCircleFromBox(circle, minX, maxX, minZ, maxZ) {
  const cx = clamp(circle.x, minX, maxX);
  const cz = clamp(circle.z, minZ, maxZ);
  const dx = circle.x - cx;
  const dz = circle.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= circle.r * circle.r) return false;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    const push = circle.r - d;
    circle.x += (dx / d) * push;
    circle.z += (dz / d) * push;
  } else {
    const left = Math.abs(circle.x - minX);
    const right = Math.abs(maxX - circle.x);
    const top = Math.abs(circle.z - minZ);
    const bottom = Math.abs(maxZ - circle.z);
    const m = Math.min(left, right, top, bottom);
    if (m === left) circle.x = minX - circle.r;
    else if (m === right) circle.x = maxX + circle.r;
    else if (m === top) circle.z = minZ - circle.r;
    else circle.z = maxZ + circle.r;
  }
  return true;
}

/** Resolve tank chassis circle against arena bounds, water trenches, HQ core and remaining 1m×1m sub-blocks. */
export function resolveTankGridCollision(grid, pos, radius, { crushBrick = false } = {}) {
  const circle = { x: pos.x, z: pos.z, r: radius };
  const crushed = [];
  let hitWall = false;

  const minCol = clamp(Math.floor((circle.x - radius - 0.5 + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const maxCol = clamp(Math.floor((circle.x + radius + 0.5 + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const minRow = clamp(Math.floor((circle.z - radius - 0.5 + HALF_H) / TILE_SIZE), 0, ROWS - 1);
  const maxRow = clamp(Math.floor((circle.z + radius + 0.5 + HALF_H) / TILE_SIZE), 0, ROWS - 1);

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const idx = tileIndex(c, r);
      const t = grid.tiles[idx];
      if (t === TILE.WATER || t === TILE.HQ) {
        const x0 = -HALF_W + c * TILE_SIZE;
        const z0 = -HALF_H + r * TILE_SIZE;
        if (pushCircleFromBox(circle, x0, x0 + TILE_SIZE, z0, z0 + TILE_SIZE)) hitWall = true;
      } else if (t === TILE.BRICK || t === TILE.STEEL) {
        let mask = grid.subMasks[idx];
        for (let q = 0; q < 4; q++) {
          if (!quadrantOccupied(mask, q)) continue;
          const qx = q & 1;
          const qz = (q >> 1) & 1;
          const x0 = -HALF_W + c * TILE_SIZE + qx * SUB_SIZE;
          const z0 = -HALF_H + r * TILE_SIZE + qz * SUB_SIZE;
          if (crushBrick && t === TILE.BRICK) {
            const cx = clamp(circle.x, x0, x0 + SUB_SIZE);
            const cz = clamp(circle.z, z0, z0 + SUB_SIZE);
            if ((circle.x - cx) ** 2 + (circle.z - cz) ** 2 < radius * radius) {
              if (mask & (1 << (q + 4))) crushed.push({ ...subBlockCenterWorld(c, r, q, 1), kind: 'brick' });
              if (mask & (1 << q)) crushed.push({ ...subBlockCenterWorld(c, r, q, 0), kind: 'brick' });
              mask &= ~((1 << q) | (1 << (q + 4)));
              grid.subMasks[idx] = mask;
              if (mask === 0) grid.tiles[idx] = TILE.EMPTY;
              grid.version++;
              continue;
            }
          }
          if (pushCircleFromBox(circle, x0, x0 + SUB_SIZE, z0, z0 + SUB_SIZE)) hitWall = true;
        }
      }
    }
  }

  if (circle.x < -HALF_W + radius) {
    circle.x = -HALF_W + radius;
    hitWall = true;
  } else if (circle.x > HALF_W - radius) {
    circle.x = HALF_W - radius;
    hitWall = true;
  }
  if (circle.z < -HALF_H + radius) {
    circle.z = -HALF_H + radius;
    hitWall = true;
  } else if (circle.z > HALF_H - radius) {
    circle.z = HALF_H - radius;
    hitWall = true;
  }

  pos.x = circle.x;
  pos.z = circle.z;
  return { hitWall, crushed };
}

/** Exact 2D ray vs AABB slab intersection in [0, maxT]. Returns { t, nx, nz } or null. */
export function rayVsAabb2D(ox, oz, dx, dz, minX, maxX, minZ, maxZ, maxT) {
  let tMin = 0;
  let tMax = maxT;
  let nx = 0;
  let nz = 0;

  if (Math.abs(dx) < 1e-8) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = sign;
      nz = 0;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-8) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      nx = 0;
      nz = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  if (nx === 0 && nz === 0) {
    // Started slightly inside; push out along dominant velocity inverse
    if (Math.abs(dx) >= Math.abs(dz)) nx = dx >= 0 ? -1 : 1;
    else nz = dz >= 0 ? -1 : 1;
  }
  return { t: tMin, nx, nz };
}

function isSubSolidForRay(grid, sx, sz) {
  if (sx < 0 || sx >= COLS * 2 || sz < 0 || sz >= ROWS * 2) return true;
  const c = sx >> 1;
  const r = sz >> 1;
  const idx = r * COLS + c;
  const t = grid.tiles[idx];
  if (t === TILE.HQ) return true;
  if (t !== TILE.BRICK && t !== TILE.STEEL) return false;
  const q = (sx & 1) | ((sz & 1) << 1);
  return quadrantOccupied(grid.subMasks[idx], q);
}

/**
 * Trace a ray segment against arena outer walls and solid 1m×1m sub-blocks (water & forest let shells fly straight over!).
 * Suppresses internal shared seams between adjacent solid sub-blocks so flat walls reflect shells cleanly at every angle.
 */
export function traceRayVsGrid(grid, ox, oz, dx, dz, maxDist, pad = 0.09) {
  let best = null;

  // Check outer arena walls
  if (dx < -1e-8) {
    const t = (-HALF_W + pad - ox) / dx;
    if (t >= 0 && t <= maxDist) best = { t, x: ox + dx * t, z: oz + dz * t, nx: 1, nz: 0, kind: 'border' };
  } else if (dx > 1e-8) {
    const t = (HALF_W - pad - ox) / dx;
    if (t >= 0 && t <= maxDist && (!best || t < best.t)) best = { t, x: ox + dx * t, z: oz + dz * t, nx: -1, nz: 0, kind: 'border' };
  }
  if (dz < -1e-8) {
    const t = (-HALF_H + pad - oz) / dz;
    if (t >= 0 && t <= maxDist && (!best || t < best.t)) best = { t, x: ox + dx * t, z: oz + dz * t, nx: 0, nz: 1, kind: 'border' };
  } else if (dz > 1e-8) {
    const t = (HALF_H - pad - oz) / dz;
    if (t >= 0 && t <= maxDist && (!best || t < best.t)) best = { t, x: ox + dx * t, z: oz + dz * t, nx: 0, nz: -1, kind: 'border' };
  }

  const endX = ox + dx * maxDist;
  const endZ = oz + dz * maxDist;
  const minCol = clamp(Math.floor((Math.min(ox, endX) - pad + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const maxCol = clamp(Math.floor((Math.max(ox, endX) + pad + HALF_W) / TILE_SIZE), 0, COLS - 1);
  const minRow = clamp(Math.floor((Math.min(oz, endZ) - pad + HALF_H) / TILE_SIZE), 0, ROWS - 1);
  const maxRow = clamp(Math.floor((Math.max(oz, endZ) + pad + HALF_H) / TILE_SIZE), 0, ROWS - 1);

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const idx = tileIndex(c, r);
      const tile = grid.tiles[idx];
      if (tile !== TILE.BRICK && tile !== TILE.STEEL && tile !== TILE.HQ) continue;
      if (tile === TILE.HQ) {
        const x0 = -HALF_W + c * TILE_SIZE - pad;
        const z0 = -HALF_H + r * TILE_SIZE - pad;
        const hit = rayVsAabb2D(ox, oz, dx, dz, x0, x0 + TILE_SIZE + pad * 2, z0, z0 + TILE_SIZE + pad * 2, best ? best.t : maxDist);
        if (hit && (!best || hit.t < best.t)) {
          best = { ...hit, x: ox + dx * hit.t, z: oz + dz * hit.t, kind: 'hq', col: c, row: r, q: 0 };
        }
        continue;
      }
      const mask = grid.subMasks[idx];
      for (let q = 0; q < 4; q++) {
        if (!quadrantOccupied(mask, q)) continue;
        const qx = q & 1;
        const qz = (q >> 1) & 1;
        const sx = c * 2 + qx;
        const sz = r * 2 + qz;
        const openW = !isSubSolidForRay(grid, sx - 1, sz);
        const openE = !isSubSolidForRay(grid, sx + 1, sz);
        const openN = !isSubSolidForRay(grid, sx, sz - 1);
        const openS = !isSubSolidForRay(grid, sx, sz + 1);
        if (!openW && !openE && !openN && !openS) continue;
        const baseX = -HALF_W + sx * SUB_SIZE;
        const baseZ = -HALF_H + sz * SUB_SIZE;
        const hit = rayVsAabb2D(
          ox,
          oz,
          dx,
          dz,
          baseX - (openW ? pad : 0),
          baseX + SUB_SIZE + (openE ? pad : 0),
          baseZ - (openN ? pad : 0),
          baseZ + SUB_SIZE + (openS ? pad : 0),
          best ? best.t : maxDist
        );
        if (!hit) continue;
        if ((hit.nx < 0 && !openW) || (hit.nx > 0 && !openE) || (hit.nz < 0 && !openN) || (hit.nz > 0 && !openS)) continue;
        if (!best || hit.t < best.t) {
          best = {
            ...hit,
            x: ox + dx * hit.t,
            z: oz + dz * hit.t,
            kind: tile === TILE.STEEL ? 'steel' : 'brick',
            col: c,
            row: r,
            q
          };
        }
      }
    }
  }
  return best;
}
