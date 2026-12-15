// The catalogue plate supplies the cut, illustrated folds and print. Preserve
// hue from the character's two dyes, independent of the thumbnail palette.
// Coordinates below refer to the 192 px cells in the apparel atlas.
import { drawCatalogueArt } from './catalogue-art.mjs';
import { rgb } from './draw.mjs';
import { CX } from './body.mjs';

const size = 192;
const clamp = x => Math.min(1, Math.max(0, x));
const surfaces = new Map();
const plates = new Map();

// Anchor rows follow the actual garment rather than the bounds of its icon.
// Each source row records y, left edge and right edge in the same atlas cell.
const fronts = {
  shirt:      [[52, 61, 131], [72, 62, 130], [113, 67, 125], [163, 55, 137]],
  tee:        [[24, 49, 143], [48, 48, 148], [122, 54, 138], [167, 45, 147]],
  hoodie:     [[42, 48, 144], [65, 55, 137], [107, 56, 136], [154, 54, 138]],
  sweater:    [[59, 49, 143], [78, 52, 140], [128, 52, 140], [165, 54, 138]],
  turtleneck: [[38, 54, 138], [62, 56, 136], [114, 63, 129], [157, 56, 136]],
  jersey:     [[44, 50, 142], [65, 56, 136], [104, 57, 135], [162, 48, 144]],
  sailor:     [[38, 63, 129], [71, 65, 127], [110, 64, 128], [148, 58, 134]],
  blouse:     [[78, 58, 134], [94, 61, 131], [128, 63, 129], [155, 59, 133]],
  blazer:     [[30, 45, 147], [73, 52, 140], [102, 59, 133], [169, 49, 143]],
  cardigan:   [[43, 44, 148], [76, 47, 145], [105, 51, 141], [157, 52, 140]],
  varsity:    [[40, 51, 141], [62, 52, 140], [121, 55, 137], [150, 54, 138]],
  trench:     [[108, 72, 120], [125, 67, 125], [142, 60, 132], [167, 48, 144]],
  denim:      [[47, 42, 150], [74, 47, 145], [119, 53, 139], [162, 51, 141]],
  pleated:    [[37, 53, 139], [51, 48, 144], [95, 31, 161], [137, 19, 173]],
  longskirt:  [[23, 79, 113], [46, 73, 119], [94, 55, 137], [163, 35, 157]],
  sundress:   [[34, 76, 116], [49, 80, 112], [75, 77, 115], [158, 38, 154]],
  gown:       [[24, 81, 111], [43, 83, 109], [70, 76, 116], [163, 43, 149]],
};

const sleeves = {
  shirt: [[43, 50, 56], [68, 40, 56], [123, 22, 52], [160, 19, 39]],
  tee: [[33, 41, 46], [54, 28, 49], [68, 18, 47], [85, 21, 44]],
  hoodie: [[45, 45, 51], [72, 32, 51], [119, 17, 49], [161, 19, 41]],
  sweater: [[39, 39, 47], [75, 29, 49], [110, 23, 45], [158, 17, 43]],
  turtleneck: [[45, 46, 52], [69, 43, 55], [117, 33, 48], [164, 25, 38]],
  sailor: [[39, 46, 50], [71, 34, 52], [125, 24, 49], [155, 22, 43]],
  blouse: [[44, 45, 49], [76, 37, 54], [115, 29, 54], [151, 26, 44]],
  blazer: [[38, 42, 49], [65, 35, 51], [120, 26, 46], [167, 19, 40]],
  cardigan: [[48, 43, 51], [74, 35, 53], [121, 24, 48], [156, 21, 45]],
  varsity: [[49, 45, 51], [70, 34, 51], [121, 18, 45], [151, 17, 44]],
  trench: [[38, 65, 70], [54, 60, 70], [84, 51, 67], [104, 46, 57]],
  denim: [[56, 45, 48], [79, 33, 49], [127, 24, 43], [159, 18, 39]],
};

const legs = {
  jeans: [[14, 66, 96], [39, 61, 96], [59, 61, 95], [116, 67, 91], [170, 67, 91]],
  slacks: [[16, 72, 96], [35, 65, 96], [64, 63, 95], [116, 68, 91], [172, 69, 90]],
  cargo: [[14, 65, 96], [39, 58, 96], [63, 55, 95], [113, 50, 93], [170, 57, 91]],
  shorts: [[40, 47, 96], [55, 39, 96], [89, 34, 96], [118, 26, 95], [135, 33, 92]],
};

const aliases = {
  'pajama-top': 'shirt', 'pajama-bottom': 'slacks', 'swim-rashguard': 'jersey',
  'swim-trunks': 'shorts', 'swim-onepiece': 'jersey', 'lounge-robe': 'trench',
};

function plate(id) {
  if (plates.has(id)) return plates.get(id);
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!drawCatalogueArt(g, id, 0, 0, size)) return;
  const data = g.getImageData(0, 0, size, size).data;
  plates.set(id, data);
  return data;
}

// The local median isolates ink and sheen on both a white shirt and dark
// denim. The ink map is independent of the base dye, so even a black dye
// retains highlights. Each fitting is baked once, never per animation frame.
function relief(id, src, anchors, accent) {
  const left = Math.floor(Math.min(...anchors.map(r => r[1])));
  const right = Math.ceil(Math.max(...anchors.map(r => r[2])));
  const top = Math.floor(anchors[0][0]);
  const bottom = Math.ceil(anchors.at(-1)[0]);
  const w = Math.min(right - left, 180), h = Math.min(bottom - top, 240);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const image = g.createImageData(w, h), out = image.data;
  const ink = accent ? rgb(accent) : null;
  const samples = new Uint8ClampedArray(w * h * 4);
  const histogram = new Uint32Array(256);
  let pixels = 0;
  for (let y = 0, k = 1; y < h; y++) {
    const dy = top + (y + .5) * (bottom - top) / h;
    while (k + 1 < anchors.length && dy > anchors[k][0]) k++;
    const a = anchors[k - 1], b = anchors[k];
    const t = clamp((dy - a[0]) / (b[0] - a[0]));
    const at = i => a[i] + t * (b[i] - a[i]);
    const start = at(1), span = at(2) - start;
    const v = at(3), u0 = at(4), du = at(5) - u0;
    const ty = v - Math.floor(v);
    for (let x = 0; x < w; x++) {
      const u = (left + (x + .5) * (right - left) / w - start) / span;
      if (u < 0 || u > 1) continue;
      const sx = u0 + u * du;
      const tx = sx - Math.floor(sx);
      const j = (Math.floor(v) * size + Math.floor(sx)) * 4;
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const p = j + c, q = p + size * 4;
        samples[i + c] = (1 - ty) * ((1 - tx) * src[p] + tx * src[p + 4]) + ty * ((1 - tx) * src[q] + tx * src[q + 4]);
      }
      // Feather the shoulder seam and remove the original button placket
      // where a precisely positioned, separately dyed one will be stitched.
      let strength = clamp((src[j + 3] - 90) / 165) * clamp(Math.min(u, 1 - u) * 15);
      if (id === 'shirt' && sx > 75 && sx < 118) strength *= clamp((Math.abs(sx - 97) - 4) / 5);
      if (id === 'sundress') strength *= clamp(1.7 - (samples[i] - samples[i + 1]) / 24);
      if (id === 'hoodie' && v < 97) strength *= clamp((Math.abs(Math.abs(sx - 96) - 10) - 4) / 4);
      if (id === 'blouse' && v < 99 && sx > 60 && sx < 133) strength *= .24;
      if (id === 'trench' && sx > 68 && sx < 124 && v > 108) strength *= .57;
      if (id === 'blazer') strength *= .62;
      if (id === 'gown' && v < 55) strength *= .36;
      if (id === 'cardigan') strength *= clamp(1.6 - (samples[i] - samples[i + 1]) / 53);
      samples[i + 3] = 255 * strength;
      histogram[(samples[i] + 2 * samples[i + 1] + samples[i + 2]) >> 2]++;
      pixels++;
    }
  }
  let mid = 0, count = 0;
  while (count < pixels / 2 && mid < 255) count += histogram[mid++];
  for (let i = 0; i < samples.length; i += 4) {
    if (!samples[i + 3]) continue;
    const r = samples[i], green = samples[i + 1], b = samples[i + 2];
    const lum = (r + 2 * green + b) * .25;
    const value = (lum - mid) / (mid < 90 ? 53 : 75);
    const light = value > 0;
    const print = ink && i < samples.length * .5 && i > samples.length * .2
      ? clamp((r - green - 22) / 59) * clamp((254 - lum) / 93) : 0;
    const alpha = Math.min(light ? 129 : 132, Math.abs(value) * (light ? 139 : 166));
    out[i] = light ? 255 : 28;
    out[i + 1] = light ? 247 : 19;
    out[i + 2] = light ? 234 : 52;
    out[i + 3] = alpha;
    if (print > 0) {
      const dye = clamp(print * 2.8);
      for (let c = 0; c < 3; c++) out[i + c] += (ink[c] - out[i + c]) * dye;
      out[i + 3] = alpha * (1 - dye) + print * 244 * dye;
    }
    out[i + 3] *= samples[i + 3] / 255;
  }
  g.putImageData(image, 0, 0);
  return { canvas, left, top, width: right - left, height: bottom - top };
}

// A panel's destination anchors are measured on the fitted body. Opposite
// limbs sample the corresponding side, with the original asymmetrical folds.
export function textile(g, path, piece, section, rows, side = 0, trim) {
  const id = section === 'body' && piece === 'sailor' ? 'shirt' : aliases[piece] ?? piece;
  const uv = (section === 'arm' ? sleeves : section === 'leg' ? legs : fronts)[id];
  if (!uv) return false;
  const src = plate(id);
  if (!src) return false;
  const ink = id === 'tee' && !side ? trim : null;
  const key = [id, section, side, ink, ...rows.flat()].join('/');
  let sheet = surfaces.get(key);
  if (!sheet) {
    const anchors = rows.map(([y, x1, x2], i) => {
      const [v, u0, u1] = uv[i];
      return [y, Math.min(x1, x2), Math.max(x1, x2), v, side > 0 ? size - u1 : u0, side > 0 ? size - u0 : u1];
    });
    sheet = relief(id, src, anchors, ink);
    if (surfaces.size >= 64) surfaces.delete(surfaces.keys().next().value);
    surfaces.set(key, sheet);
  }
  g.save();
  g.clip(path);
  g.drawImage(sheet.canvas, sheet.left, sheet.top, sheet.width, sheet.height);
  g.restore();
  return true;
}

export function front(g, path, piece, top, hem, widths, trim) {
  const long = ['trench', 'lounge-robe', 'gown', 'sundress'].includes(piece);
  const ys = [top, top + (hem - top) * (long ? .24 : .31), top + (hem - top) * (long ? .42 : .67), hem];
  if (piece === 'sundress') ys.splice(1, 2, 382, 438);
  if (piece === 'gown') ys.splice(1, 2, 382, 462);
  if (piece === 'tee') ys.splice(1, 2, 295, 384);
  const rows = ys.map((y, i) => [y, CX - widths[i] - 2, CX + widths[i] + 2]);
  return textile(g, path, piece, 'body', rows, 0, trim);
}
