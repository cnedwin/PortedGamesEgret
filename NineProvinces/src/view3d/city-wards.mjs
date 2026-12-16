// City lots, gates and ramparts share one local coordinate system with the ceremonial
// enclosures. Both LODs follow that plan and stay clear of the same two through roads.
import { HEX_H, HEX_W } from '../sim/hexgrid.mjs';
import { landAt, noise } from '../sim/land.mjs';
import { UNIT, pavilion, roofAt, tint, tree, vendor } from './city-architecture.mjs';

const sides = [-1, 1];
const choose = (items, v) => items[Math.min(items.length - 1, Math.floor(v * items.length))];

function ramparts(b, f, level, hx, hz, style, flags, coarse) {
  const wh = f.a >= 3 ? 1.45 : 1.15;
  const stone = tint(style.wall, 0.84),
    shadow = tint(stone, 0.69),
    cap = tint(stone, 1.12);
  const frontier = style.frontier;
  const point = (x, y, z) => [f.x + x, level + y, f.z + z];
  for (const side of sides) {
    for (const alongX of [true, false]) {
      const span = alongX ? hx : hz;
      // The front of each gate faces outwards.
      const rot = alongX ? (side === 1 ? 0 : Math.PI) : (side * Math.PI) / 2;
      const cx = alongX ? 0 : side * hx,
        cz = alongX ? side * hz : 0;
      const here = (x, y, z) => point(cx + Math.cos(rot) * x + Math.sin(rot) * z, y, cz - Math.sin(rot) * x + Math.cos(rot) * z);
      const block = (builder, x, y, z, w, h, d, color, shape = UNIT.box) =>
        builder.add(shape, {
          position: here(x, y, z),
          rotation: [0, rot, 0],
          scale: [w, h, d],
          color
        });
      const mainGate = alongX && side === 1;
      const wide = mainGate && f.a >= 3;
      const gap = wide ? 1.91 : 1.5,
        tall = wide || (frontier && mainGate);
      if (coarse) {
        block(b.stone, 0, wh / 2, 0, span * 2, wh, 1.12, stone);
      } else {
        // The map stops its roads .9 units beyond each gate. A stone threshold
        // overlaps that joint, including the fan where multiple roads converge.
        block(b.stone, 0, 0.024, 1.03, 2.49, 0.135, 1.39, cap);
        for (const sign of sides) {
          block(b.stone, sign * 1.21, 0.137, 1.13, 0.14, 0.16, 1.13, stone);
          block(b.stone, sign * 1.21, 0.218, 1.59, 0.21, 0.39, 0.24, cap);
          // The shoulder is flat here. Never plant in a real road or wet sample.
          const [px, , pz] = here(sign * (span - 0.98), 0, alongX ? 1.2 : 1.59);
          const sample = landAt(px, pz, {});
          if (!sample.water && sample.road > 1.48 && sample.place > 0.99) {
            const canopy = (style.frontier ? 0.55 : 0.79) + 0.34 * noise(px, pz, 23);
            tree(b.body, [px, sample.height, pz], canopy, style.trees[1], sign !== side);
            b.body.add(UNIT.crown, { position: [px + 0.19, sample.height + 0.17, pz + 0.15], scale: [0.79, 0.56, 0.66], color: tint(stone, 0.85) });
          }
          const width = span - gap - 0.47,
            x = sign * (gap + width / 2);
          block(b.stone, x, wh / 2 - 0.28, 0, width + 0.17, wh + 0.56, 1.08, stone);
          block(b.stone, x, 0.148, 0, width + 0.17, 0.546, 1.29, shadow, UNIT.coping);
          block(b.stone, x, 0.41, 0, width + 0.118, 0.048, 1.186, stone);
          block(b.body, x, wh - 0.18, 0.573, width + 0.148, 0.066, 0.055, style.gateRoof);
          block(b.stone, x, wh - 0.14, 0, width + 0.17, 0.125, 1.15, shadow);
          block(b.stone, x, wh, 0, width + 0.12, 0.1, 1.16, cap);
          // The dark inner lip separates the defenders' walkway from the courtyards.
          block(b.stone, x, wh + 0.095, -0.46, width, 0.14, 0.16, stone);
          block(b.stone, x, wh + 0.11, 0.45, width, 0.17, 0.2, cap);
          const count = Math.max(3, Math.round(width / 0.52));
          for (let i = 0; i < count; i++) {
            const offset = sign * (gap + (width * (i + 0.5)) / count);
            block(b.stone, offset, wh + 0.285, 0.45, 0.307, 0.238, 0.235, i % 3 === 0 ? tint(stone, 0.943) : stone, UNIT.batter);
          }
          const wing = gap - 0.53;
          block(b.stone, sign * (0.53 + wing * 0.5), wh * 0.5 - 0.16, 0, wing + 0.12, wh + 0.32, 1.64, stone, UNIT.batter);
          block(b.stone, sign * 0.545, wh * 0.41, 0.76, 0.115, wh * 0.82, 0.15, shadow);
          block(b.body, sign * 0.23, wh * 0.36, 0.425, 0.44, wh * 0.72, 0.08, 0x46221c);
          block(b.body, sign * 0.075, wh * 0.42, 0.48, 0.066, 0.066, 0.04, 0xc89a4d);
          if (mainGate) {
            block(b.body, sign * 0.604, 0.511, 0.833, 0.106, 1.058, 0.093, 0x34241c);
            block(b.stone, sign * 0.681, 0.191, 0.8, 0.224, 0.366, 0.247, shadow, UNIT.batter);
            for (const y of [0.25, 0.51, 0.78]) for (const dx of [0.149, 0.389]) block(b.body, sign * dx, y, 0.466, 0.04, 0.04, 0.046, 0xa58148);
            for (const fraction of [0.18, 0.61]) block(b.body, sign * 0.23, wh * fraction, 0.476, 0.41, 0.048, 0.035, 0x211a19);
            block(b.body, sign * 0.87, wh * 0.78, 0.845, 0.14, 0.43, 0.1, 0x672419);
            block(b.body, sign * 0.87, wh * 0.79, 0.895, 0.075, 0.21, 0.04, 0x93612e);
          }
        }
        // A recessed wooden portal and lintel instead of a black decal on the wall.
        block(b.body, 0, wh * 0.42, 0.24, 1.18, wh * 0.86, 0.24, 0x201c1a);
        block(b.stone, 0, wh * 0.87, 0, 1.23, wh * 0.26, 1.55, shadow);
        block(b.stone, 0, wh + 0.015, 0, gap * 2 + 0.12, 0.19, 1.76, cap);
        block(b.body, 0, wh - 0.16, 0.82, 1.28, 0.22, 0.13, 0x492820);
        for (const sign of sides) {
          block(b.body, sign * 0.37, wh - 0.16, 0.9, 0.18, 0.09, 0.05, 0xc7974d);
          flags.push(here(sign * (gap - 0.12), wh + 0.1, 0.68));
        }
      }
      pavilion(b, here(0, wh + 0.1, 0), wide ? 2.78 : 1.98, 1.05, wide ? 0.76 : 0.56, {
        roof: style.gateRoof,
        body: style.plaster,
        rot,
        tiers: tall ? 2 : 1,
        ornate: mainGate,
        coarse
      });
    }
    for (const end of sides) {
      const x = side * hx,
        z = end * hz,
        base = wh + (frontier ? 0.61 : 0.32);
      const at = (y) => point(x, y, z);
      b.stone.add(UNIT.batter, { position: at(base / 2 - 0.2), scale: [1.84, base + 0.4, 1.84], color: stone });
      if (!coarse) {
        b.stone.add(UNIT.box, { position: at(base), scale: [1.76, 0.15, 1.76], color: cap });
        b.stone.add(UNIT.box, { position: at(0.08), scale: [1.91, 0.33, 1.91], color: shadow });
        flags.push(point(x - side * 1.35, wh + 0.04, z));
      }
      pavilion(b, at(base + 0.07), 1.12, 1.08, frontier ? 0.84 : 0.6, {
        roof: style.gateRoof,
        body: style.plaster,
        overhang: 0.32,
        coarse
      });
    }
  }
}

// Split a row of lots around the actual compounds, including narrow covered galleries.
// The result is independent of the random fill and shared at both detail levels.
export function freeFrontages(layout, start, end, z, depth) {
  let runs = [[start, end]];
  for (const p of layout) {
    if (Math.abs(z - p.z) >= (p.d + depth) / 2 + 0.12) continue;
    const lo = p.x - p.w / 2 - 0.1,
      hi = p.x + p.w / 2 + 0.1;
    const next = [];
    for (const [a, b] of runs) {
      if (lo > a) next.push([a, Math.min(lo, b)]);
      if (hi < b) next.push([Math.max(hi, a), b]);
    }
    runs = next;
  }
  return runs.filter(([a, b]) => b - a > 0.59);
}

export function buildCityWards(b, f, level, style, layout, flags, { coarse = false } = {}) {
  const hx = (f.a - 0.25) * HEX_W,
    hz = f.b * HEX_H;
  ramparts(b, f, level, hx, hz, style, flags, coarse);
  const seed = Math.round(f.x * 13 + f.z * 7);
  let index = 0;
  const random = () => noise(seed * 0.37 + ++index * 1.618, index * 0.71 - seed * 0.13, 401);
  const at = (x, y, z) => [f.x + x, level + y, f.z + z];
  const block = (x, y, z, w, h, d, color) => b.body.add(UNIT.box, { position: at(x, y, z), scale: [w, h, d], color });
  block(0, -0.042, 0, hx * 2, 0.15, hz * 2, style.ground);
  block(0, 0.045, 0, 2 * hx - 0.35, 0.043, 1.22, style.paving);
  block(0, 0.05, 0, 1.34, 0.054, 2 * hz - 0.35, style.paving);
  if (!coarse) {
    for (const side of sides) {
      block(0, 0.063, side * 0.62, hx * 2 - 0.4, 0.034, 0.066, style.edging);
      block(side * 0.69, 0.067, 0, 0.076, 0.034, hz * 2 - 0.4, style.edging);
    }
  }
  function plant(x, z, size) {
    const blossom = style.bloom && random() > 0.73;
    tree(b.body, at(x, 0.035, z), size, blossom ? style.bloom : choose(style.trees, random()), !blossom && (style.frontier || random() > 0.58));
  }
  // Traffic is confined to the forecourt and the space between the last
  // two rows of houses. Preserve shop thresholds and the central sightline.
  if (!coarse) {
    // A porter and two travellers pass one another beside the gate.
    // The threshold, road endpoint and all interaction targets stay unchanged.
    const porch = hz + 1.218;
    vendor(b.body, at(-0.599, 0.093, porch), 1, 0.14);
    vendor(b.body, at(0.514, 0.093, porch - 0.133), 0, 2.821);
    vendor(b.body, at(0.769, 0.093, porch + 0.192), 2, -2.291);
    block(-0.599, 0.369, porch, 0.793, 0.032, 0.044, 0x65422a);
    b.body.add(UNIT.post, { position: at(-0.599, 0.469, porch), scale: [0.323, 0.04, 0.323], color: 0x9f753e });
    b.body.add(UNIT.crown, { position: at(-0.599, 0.494, porch), scale: [0.264, 0.129, 0.252], color: 0xb28c57 });
    for (const sign of sides) {
      block(-0.599 + sign * 0.337, 0.286, porch, 0.019, 0.172, 0.019, 0x523620);
      block(-0.599 + sign * 0.337, 0.196, porch, 0.185, 0.132, 0.201, 0x946539);
      block(-0.599 + sign * 0.337, 0.238, porch, 0.193, 0.035, 0.211, 0x492d1b);
    }
    const procession = [
      [-0.34, 0.83, 1, 0.29],
      [0.13, 1.152, 2, -0.55],
      [0.448, 0.713, 0, -1.23],
      [-0.52, 1.713, 2, 2.6]
    ];
    for (const [dx, dz, variant, bearing] of procession) {
      if (!layout.some((p) => Math.abs(p.x - dx) < p.w * 0.5 + 0.124 && Math.abs(p.z - hz + dz) < p.d * 0.5 + 0.099))
        vendor(b.body, at(dx, 0.078, hz - dz), variant, bearing);
    }
  }
  let customers = 0;
  function house(x, z, w, d, row) {
    const pitched = random();
    const h = 0.475 + pitched * 0.24 + (pitched > 0.838 && w > 1.265 ? 0.355 : 0);
    const wall = tint(choose(style.houseWalls, random()), 0.82),
      colour = tint(choose(style.houseRoofs, random()), 0.81);
    const turn = w < 1.12 && d > w,
      span = turn ? d : w,
      depth = turn ? w : d;
    const shop = row === 0 && random() > 0.22;
    const front = z + d * 0.5 - 0.107;
    const panel = (dx, y, width, height, color, shape = UNIT.panel) =>
      b.body.add(shape, { position: at(x + dx, y, front), scale: [width, height, 1], color });
    b.body.add(UNIT.room, { position: at(x, h * 0.5 + 0.034, z), scale: [w - 0.24, h, d - 0.242], color: wall, keepColors: true });
    roofAt(b.roof, at(x, h + 0.034, z), span, depth, 0.22 + depth * 0.139 + pitched * 0.061, colour, turn ? Math.PI / 2 : 0, { gable: true });
    block(x, 0.074, z, w - 0.166, 0.119, d - 0.158, 0x504137);
    block(x, h - 0.031, z, w - 0.079, 0.084, d - 0.082, 0x38241f);
    panel(0, 0.049 + h * 0.394, Math.min(0.39, w * 0.322), Math.min(0.528, h * 0.788), 0x271d1a);
    if (w > 1.22)
      for (const side of sides) {
        panel(side * w * 0.277, h * 0.562, w * 0.18, h * 0.327, 0x90704a, UNIT.lattice);
        block(x + side * (w * 0.5 - 0.133), h * 0.51, front, 0.048, h * 0.91, 0.047, 0x50291e);
      }
    if (h > 0.84) {
      block(x, h * 0.637, z, w - 0.025, 0.067, d - 0.038, 0x3b261c);
      panel(0, h * 0.774, w * 0.657, 0.147, 0x9a6339, UNIT.lattice);
    }
    if (!shop) return;
    const toward = z < 0 ? 1 : -1;
    const awning = tint(choose(style.cloth, random()), 0.747);
    b.body.add(UNIT.box, {
      position: at(x, h * 0.78, z + toward * (d / 2 + 0.093)),
      scale: [w * 0.89, 0.045, 0.39],
      rotation: [toward * 0.23, 0, 0],
      color: awning
    });
    block(x, h * 0.69, z + toward * (d / 2 + 0.28), w * 0.885, 0.11, 0.035, tint(awning, 0.77));
    for (const side of sides) block(x + side * w * 0.38, h * 0.35, z + toward * (d / 2 + 0.24), 0.045, h * 0.7, 0.045, 0x543923);
    if (customers < 8 && Math.abs(x) > 1.8) {
      vendor(b.body, at(x + 0.11, 0.07, z + toward * (d / 2 + 0.55)), customers % 3, toward === 1 ? 2.75 : 0.34);
      customers++;
    }
    // Small crates and bowls run along the counter below the cloth.
    block(x, 0.135, z + toward * (d / 2 + 0.09), w * 0.68, 0.21, 0.26, 0x623b26);
    for (const side of sides) block(x + side * w * 0.16, 0.275, z + toward * (d / 2 + 0.09), w * 0.25, 0.092, 0.19, side > 0 ? 0xb79546 : 0x71402b);
  }
  const rows = coarse ? 2 : f.b === 3 ? 4 : 2;
  const depth = (hz - 1.79) / rows;
  for (const north of sides) {
    for (let row = 0; row < rows; row++) {
      const z = north * (0.94 + depth * (row + 0.5));
      for (const east of sides) {
        const start = east > 0 ? 0.93 : -hx + 0.86,
          end = east > 0 ? hx - 0.86 : -0.93;
        const runs = freeFrontages(layout, start, end, z, depth * 0.9);
        for (const [from, to] of runs) {
          const width = to - from;
          if (coarse) {
            const x = (to + from) / 2;
            block(x, 0.33, z, width - 0.07, 0.58, depth * 0.79, style.houseWalls[0]);
            roofAt(b.roof, at(x, 0.62, z), width, depth * 0.88, 0.48, style.houseRoofs[row], 0, { coarse });
            continue;
          }
          let x = from;
          while (x < to - 0.49) {
            const remaining = to - x;
            const garden = remaining < 0.96 || random() > (style.frontier ? 0.92 : 0.76);
            const lot = garden ? Math.min(remaining, 0.86) : remaining < 2.55 ? remaining : 1.24 + 0.71 * random();
            const mid = x + lot / 2;
            if (garden) plant(mid, z, 0.72 + random() * 0.58);
            else {
              const d = depth * (0.591 + random() * 0.252);
              house(mid, z + (random() - 0.5) * 0.209, lot - 0.122, d, row);
            }
            x += lot;
          }
          // A fence ties irregular houses and their planted yards into one ward.
          if (row !== 0 && width > 1.35) block((from + to) * 0.5, 0.145, z + north * depth * 0.44, width - 0.1, 0.21, 0.069, style.edging);
        }
      }
    }
  }
}
