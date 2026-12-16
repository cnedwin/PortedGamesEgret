// One painted textile in the fourth strip of the shared atlas. Row zero
// is under the eaves. Both faces use the same local orientation for the hem.
import { createGeometry3D } from '@egret/engine/world3d';

export function mantle(side, detail) {
  const positions = [],
    indices = [],
    uvs = [];
  const cuts = detail ? 14 : 10;
  for (const v of [0, 0.32, 0.78, 1])
    for (let i = 0; i <= cuts; i++) {
      const u = i / cuts,
        w = 2 * u - 1;
      const pleat = Math.cos(8 * Math.PI * u + 0.41 * side + v * 0.55);
      const pull = v * (1 - w * w);
      const tuck = 0.009 * pleat + 0.003 * Math.sin(37 * u);
      const sag = 0.215 + 0.035 * (1 - w * w) + 0.01 * Math.cos(4 * w * Math.PI) + tuck * 0.6;
      const x = 0.301 + 0.015 * v + tuck * (0.48 + v) + 0.01 * pull;
      positions.push(side * x, 0.591 - v * sag, side * (0.259 * w - 0.014 * v * v + 0.005 * pleat * v));
      uvs.push(u, v);
      if (!i || !v) continue;
      const end = positions.length / 3 - 1,
        top = end - cuts - 1;
      indices.push(top - 1, top, end, top - 1, end, end - 1);
    }
  return createGeometry3D({ positions, uvs, indices });
}

export function streamer(end, sign) {
  const positions = [],
    indices = [],
    uvs = [];
  for (let j = 0; j <= 4; j++)
    for (let i = 0; i < 2; i++) {
      const v = j * 0.25;
      positions.push(
        sign * (0.209 + 0.022 * v * v) + (0.5 - i) * (0.062 - 0.012 * v),
        0.583 - v * (0.194 + 0.023 * i * sign),
        end * (0.581 + 0.028 * v + 0.018 * Math.sin(5.4 * v + sign * 0.44))
      );
      uvs.push(i, v);
      if (j && i) {
        const a = j * 2 - 2;
        if (end > 0) indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
        else indices.push(a, a + 3, a + 1, a, a + 2, a + 3);
      }
    }
  return createGeometry3D({ positions, uvs, indices });
}

// Mirror a pair of hooked cloud scrolls about a solar disc. The same
// underpainting and mottling span the stitching and the surrounding silk.
export function embroidery(x, v, g, a) {
  const dx = Math.abs(x - 80),
    dy = v - 27;
  const r = Math.hypot(dx, dy);
  const edge = Math.min(76 - dx, 27 - Math.abs(dy));
  const twist = dy + Math.sin((dx - 19) * 0.155) * 8;
  const curl = Math.hypot(dx - 45, dy + 3);
  const border = edge < 2 || Math.abs(edge - 5) < 1.1;
  const gilt =
    border ||
    Math.abs(r - 16) < 1.45 ||
    Math.abs(r - 11) < 0.9 ||
    (dx > 20 && dx < 64 && Math.abs(twist) < 1.75) ||
    (dx >= 36 && dx < 55 && dy < 0 && Math.abs(curl - 8) < 1.4) ||
    (dx > 26 && dx < 67 && Math.abs(twist - 5) < 0.94);
  const k = (0.77 + 0.23 * Math.cos(x * 0.16)) * Math.max(0.26, 0.51 + a * 0.002 + g * 0.41) * (v < 14 ? 0.34 + v * 0.047 : 1);
  if (gilt) return [232 * k, 135 * k, 46 * k];
  if (r < 9 || edge < 5) return [154 * k, 26 * k, 12 * k];
  return [13 * k, 42 * k, 36 * k];
}
