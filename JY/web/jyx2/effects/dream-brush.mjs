// Local coordinates are the original board's pixels. Positive Z comes
// towards the camera. Both the live World3D pass and the atlas use this nib.
export const ivory = 0xfff9df;
export const foil = 0xffcb69;
export const tau = Math.PI * 2;
export const sat = t => Math.min(1, Math.max(0, t));
export const ease = t => 1 - (1 - sat(t)) ** 3;

const pigments = new Map();
function pigment(hex) {
  let color = pigments.get(hex);
  if (!color) {
    color = [hex >> 16, hex >> 8 & 255, hex & 255].map(channel => {
      const value = channel / 255;
      return value < .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    pigments.set(hex, color);
  }
  return color;
}

// Reuse storage up to the largest gesture seen this encounter.
export class Wash {
  constructor() {
    this.reset();
    this.reserve(512);
  }

  reset() {
    this.vertices = this.count = 0;
    this.alpha = 1;
  }

  reserve(size) {
    const capacity = 2 ** Math.ceil(Math.log2(size));
    const grow = (Type, old, length) => {
      const data = new Type(length);
      if (old) data.set(old);
      return data;
    };
    this.capacity = capacity;
    this.positions = grow(Float32Array, this.positions, capacity * 3);
    this.colors = grow(Float32Array, this.colors, capacity * 4);
    this.indices = grow(capacity > 65535 ? Uint32Array : Uint16Array, this.indices, capacity * 6);
  }

  vertex(x, y, z, hex, opacity) {
    if (this.vertices === this.capacity) this.reserve(this.vertices + 1);
    const i = this.vertices++, color = pigment(hex);
    const p = this.positions, c = this.colors;
    p[3 * i] = x;
    p[3 * i + 1] = y;
    p[3 * i + 2] = z;
    c[4 * i] = color[0];
    c[4 * i + 1] = color[1];
    c[4 * i + 2] = color[2];
    c[4 * i + 3] = sat(opacity * this.alpha);
    return i;
  }

  tri(a, b, c) {
    const i = this.count;
    this.indices[i] = a;
    this.indices[i + 1] = b;
    this.indices[i + 2] = c;
    this.count += 3;
  }

  join(previous, next, width) {
    for (let i = 1; i < width; i++) {
      this.tri(previous + i - 1, previous + i, next + i);
      this.tri(previous + i - 1, next + i, next + i - 1);
    }
  }
}

export class Brush {
  ink = new Wash();
  light = new Wash();

  reset() {
    this.ink.reset();
    this.light.reset();
  }

  // Split the loaded brush into wet belly, dry tracks and one sharp rim.
  // The grooves travel through the stroke, never resampled from frame RNG.
  stroke(path, width, palette, opacity, phase, steps = 24) {
    const [dark, dye, silk, gold] = palette;
    if (this.echo) {
      this.hair(path, width * .68, silk, opacity, Math.ceil(steps * .68));
      return;
    }
    const ink = this.ink, light = this.light;
    let point = path(0), prev = point, last;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, next = i < steps ? path((i + 1) / steps) : point;
      const [x, y, z = 0] = point;
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const pressure = Math.sin(Math.PI * t) ** .64 * (.52 + .82 * t);
      const r = width * pressure / Math.max(.0001, Math.sqrt(dx * dx + dy * dy));
      const nx = -dy * r, ny = dx * r;
      const tooth = Math.sin(23 * t - phase * 2) * .11 + Math.cos(49 * t + phase) * .055;
      const alpha = opacity * (.25 + .75 * ease(t * 2));
      const j = ink.vertex(x - nx * (1 + tooth), y - ny * (1 + tooth), z, dark, alpha * .68);
      ink.vertex(x - nx * .5, y - ny * .5, z, dark, alpha);
      ink.vertex(x - nx * .38, y - ny * .38, z, dye, alpha * sat(.27 + tooth * 3));
      ink.vertex(x + nx * tooth, y + ny * tooth, z, dye, alpha);
      ink.vertex(x + nx * .58, y + ny * .58, z, silk, alpha);
      ink.vertex(x + nx * .86, y + ny * .86, z, ivory, alpha);
      ink.vertex(x + nx, y + ny, z, t > .75 ? ivory : gold, alpha * .93);
      if (i) ink.join(last, j, 7);
      // Ink strands run farther apart where the brush runs dry. Their
      // gaps travel with the wet edge instead of flickering in place.
      if (steps >= 16) {
        const gap = 1.1 + .69 * (1 - t) + tooth;
        const bristle = .09 + .07 * Math.sin(11 * t + phase);
        const broken = sat(.74 + Math.sin(27 * t - phase * 2));
        ink.vertex(x - nx * gap, y - ny * gap, z, dark, alpha * broken);
        ink.vertex(x - nx * (gap + bristle), y - ny * (gap + bristle), z, dye, alpha * .64);
        ink.vertex(x + nx * 1.24, y + ny * 1.24, z, gold, alpha * (1 - broken));
        ink.vertex(x + nx * (1.24 + bristle), y + ny * (1.24 + bristle), z, ivory, alpha * (1 - broken));
        if (i) {
          ink.join(last + 7, j + 7, 2);
          ink.join(last + 9, j + 9, 2);
        }
      }
      last = j;
      const k = light.vertex(x - nx, y - ny, z, dye, 0);
      light.vertex(x + nx * .67, y + ny * .67, z, silk, alpha * .47);
      light.vertex(x + nx * 2.3, y + ny * 2.3, z, silk, 0);
      if (i) light.join(k - 3, k, 3);
      prev = point;
      point = next;
    }
  }

  hair(path, width, color, opacity, steps = 14, layer = this.ink) {
    let point = path(0), prev = point;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, next = i < steps ? path((i + 1) / steps) : point;
      const [x, y, z = 0] = point;
      const dx = next[0] - prev[0], dy = next[1] - prev[1];
      const r = width * (4 * t * (1 - t)) / Math.max(.0001, Math.sqrt(dx * dx + dy * dy));
      const j = layer.vertex(x - dy * r, y + dx * r, z, color, opacity);
      layer.vertex(x + dy * r, y - dx * r, z, color, opacity * .68);
      if (i) layer.join(j - 2, j, 2);
      prev = point;
      point = next;
    }
  }

  // A folded lozenge, bright along the ridge and shaded on the reverse.
  facet(x, y, z, dx, dy, width, base, tip, opacity = 1, layer = this.ink) {
    const r = width / Math.max(.001, Math.sqrt(dx * dx + dy * dy));
    const mx = x + .4 * dx, my = y + .4 * dy;
    const i = layer.vertex(x, y, z, base, opacity * .38);
    layer.vertex(mx - dy * r, my + dx * r, z, base, opacity);
    layer.vertex(mx, my, z + width * .36, tip, opacity);
    layer.vertex(mx + dy * r, my - dx * r, z, tip, opacity * .56);
    layer.vertex(x + dx, y + dy, z, tip, opacity);
    layer.tri(i, i + 1, i + 2);
    layer.tri(i, i + 2, i + 3);
    layer.tri(i + 4, i + 1, i + 2);
    layer.tri(i + 4, i + 2, i + 3);
  }

  glow(x, y, z, rx, ry, tint, opacity) {
    const layer = this.light;
    const c = layer.vertex(x, y, z, tint, opacity);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      layer.vertex(x + rx * Math.cos(a), y + ry * Math.sin(a), z, tint, 0);
      layer.tri(c, c + i + 1, c + 1 + (i + 1) % 12);
    }
  }
}
