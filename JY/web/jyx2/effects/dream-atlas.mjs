import { Brush } from './dream-brush.mjs';
import { drawGesture } from './dream-gestures.mjs';

// The small 2D fallback is baked from the same triangles. Interpolate
// premultiplied samples, resolve to Egret's straight sRGB at the very end.
const srgb = Uint8Array.from({ length: 4096 }, (_, i) =>
  Math.round(255 * (i < 13 ? 12.92 * i / 4095 : 1.055 * (i / 4095) ** (1 / 2.4) - .055)));

function raster(layer, buffer, width, height, scale, light) {
  const { indices, colors, positions } = layer;
  for (let k = 0; k < layer.count; k += 3) {
    const a = indices[k], b = indices[k + 1], c = indices[k + 2];
    const x = positions[a * 3] * scale + width * .5, y = positions[a * 3 + 1] * scale + height * .5;
    const bx = positions[b * 3] * scale + width * .5 - x, by = positions[b * 3 + 1] * scale + height * .5 - y;
    const cx = positions[c * 3] * scale + width * .5 - x, cy = positions[c * 3 + 1] * scale + height * .5 - y;
    const det = bx * cy - by * cx;
    if (Math.abs(det) < .00001) continue;
    const x0 = Math.max(0, Math.floor(x + Math.min(0, bx, cx)));
    const x1 = Math.min(width, Math.ceil(x + Math.max(0, bx, cx)));
    const y0 = Math.max(0, Math.floor(y + Math.min(0, by, cy)));
    const y1 = Math.min(height, Math.ceil(y + Math.max(0, by, cy)));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const dx = i + .5 - x, dy = j + .5 - y;
      const v = (dx * cy - dy * cx) / det, w = (dy * bx - dx * by) / det, u = 1 - v - w;
      if (v < 0 || w < 0 || u < 0) continue;
      const index = (j * width + i) * 4;
      const alpha = colors[a * 4 + 3] * u + colors[b * 4 + 3] * v + colors[c * 4 + 3] * w;
      for (let d = 0; d < 3; d++) {
        const value = colors[a * 4 + d] * u + colors[b * 4 + d] * v + colors[c * 4 + d] * w;
        buffer[index + d] = srgb[Math.round(value * 4095)] * alpha + buffer[index + d] * (light ? 1 : 1 - alpha);
      }
      buffer[index + 3] += (1 - buffer[index + 3]) * alpha;
    }
  }
}

export function bakePage(width, height, cells, density) {
  const brush = new Brush(), pixels = new Uint8Array(width * height * 4);
  const samples = density === 1 ? 2 : 1;
  const stride = cells[0].region.width * samples, rows = cells[0].region.height * samples;
  const buffer = new Float32Array(stride * rows * 4);
  for (const { style, phase, at, region } of cells) {
    brush.reset();
    drawGesture(brush, style, phase, at);
    buffer.fill(0);
    const scale = density * samples * .91;
    raster(brush.ink, buffer, stride, rows, scale, false);
    raster(brush.light, buffer, stride, rows, scale, true);
    // Leave a transparent guard on every side for linear filtering.
    for (let y = 1; y < region.height - 1; y++) for (let x = 1; x < region.width - 1; x++) {
      const offset = ((region.y + y) * width + region.x + x) * 4;
      const start = (y * stride + x) * samples * 4;
      let r = 0, g = 0, b = 0, a = 0;
      for (let v = 0; v < samples; v++) for (let u = 0; u < samples; u++) {
        const i = start + 4 * (v * stride + u);
        r += buffer[i];
        g += buffer[i + 1];
        b += buffer[i + 2];
        a += buffer[i + 3];
      }
      if (a <= .001) continue;
      const edge = Math.min(x, y, region.width - 1 - x, region.height - 1 - y);
      pixels[offset] = Math.min(255, r / a);
      pixels[offset + 1] = Math.min(255, g / a);
      pixels[offset + 2] = Math.min(255, b / a);
      pixels[offset + 3] = 255 * (a / (samples * samples)) * Math.min(1, edge / (density * 3));
    }
  }
  return pixels;
}
