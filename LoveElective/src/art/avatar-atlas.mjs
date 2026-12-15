import { knitInsert, paintKnit } from './knit-insert.mjs';
import { figureFinish } from './avatar-cosmetics.mjs';
import { RIG_W, RIG_H, rigs } from './avatar-rig.mjs';
import { tintCostume } from './avatar-dyes.mjs';
import { HERO, HEROINES } from '../data/cast.mjs';
import { storyLook } from './story-looks.mjs';
import { fittedPalette, ornaments, mixLegwear } from './atelier.mjs';
import { pieces } from '../sim.mjs';
import { CLOTHES } from '../data/items.mjs';
import { localParts, packParts, underlay, takeOff } from './avatar-parts.mjs';

// Keep a single decoded page per collection. The four equal source
// rectangles have fractional edges. Rounding them shifts the fitted joints.
export const collections = {
  occasion: ['hero-pool', 'hero-pajama', 'hero-lounge', 'hero-sport'],
  market: ['hero-hoodie', 'qingge-casual', 'linxia-casual', 'wanqing-casual'],
  campus: ['xinglan-casual', 'zhiwei-casual', 'tangmi-casual', 'bailu-casual'],
  'date-a': ['hero-blazer', 'linxia-date', 'wanqing-date', 'xinglan-date'],
  'date-b': ['zhiwei-date', 'tangmi-date', 'bailu-date', 'bailu-lounge'],
};
const sheets = new Map(Object.entries(collections).flatMap(([sheet, list]) =>
  list.map((name, i) => [name, { sheet, i }])));
const illustrations = new Map();

export function outfitIllustration({ id, wear }) {
  if (CLOTHES[wear.top?.id]?.base) wear = { ...wear, top: { id: CLOTHES[wear.top.id].base } };
  if (CLOTHES[wear.outer?.id]?.cut === 'outer') wear = { ...wear, outer: null };
  if (id === 'hero') {
    if (wear.outer?.id === 'lounge-robe') return 'hero-lounge';
    if (wear.top?.id === 'swim-rashguard' || wear.bottom?.id === 'swim-trunks') return 'hero-pool';
    if (wear.top?.id === 'pajama-top' || wear.bottom?.id === 'pajama-bottom') return 'hero-pajama';
    if (wear.outer) return 'hero-blazer';
    if (wear.top?.id === 'jersey' || wear.bottom?.id === 'shorts') return 'hero-sport';
    if (['hoodie', 'sweater', 'turtleneck'].includes(wear.top?.id)) return 'hero-hoodie';
    if (wear.top?.id === 'shirt') return 'hero-tailored';
    return 'hero';
  }
  const { name } = storyLook({ id, wear });
  if (name === 'qingge-date') return 'qingge-festival';
  if (name === 'bailu-stargazing') return 'bailu-casual';
  return name;
}

export function sourceWear(name) {
  if (name === 'hero') return HERO.wear;
  if (name === 'hero-pool') return { top: { id: 'swim-rashguard' }, bottom: { id: 'swim-trunks' } };
  if (name === 'hero-sport') return { top: { id: 'jersey' }, bottom: { id: 'shorts' }, shoes: { id: 'sneakers' } };
  if (name === 'hero-lounge') return { outer: { id: 'lounge-robe' }, shoes: { id: 'spa-slippers' } };
  if (name === 'hero-pajama') return { top: { id: 'pajama-top' }, bottom: { id: 'pajama-bottom' } };
  if (name === 'hero-hoodie') return { top: { id: 'hoodie' }, bottom: { id: 'cargo' }, shoes: { id: 'boots' } };
  if (name === 'hero-blazer') return { top: { id: 'shirt' }, outer: { id: 'blazer' }, bottom: { id: 'slacks' }, shoes: { id: 'loafers' }, acc: [{ id: 'tie' }] };
  if (name === 'hero-tailored') return { top: { id: 'shirt' }, bottom: { id: 'slacks' }, shoes: { id: 'sneakers' } };
  if (name === 'linxia-pool') return { dress: { id: 'swim-onepiece' }, shoes: { id: 'spa-slippers' } };
  if (name === 'qingge-festival') return HEROINES.qingge.outfits.date;
  if (name === 'tangmi-pajama') return { top: { id: 'pajama-top' }, bottom: { id: 'pajama-bottom' }, shoes: { id: 'spa-slippers' } };
  if (name === 'bailu-lounge') return { outer: { id: 'lounge-robe' }, shoes: { id: 'spa-slippers' } };
  const [id, occasion = 'uniform'] = name.split('-');
  return HEROINES[id].outfits[occasion];
}

export function loadFullFigure(look) {
  const name = sheets.get(look)?.sheet ?? look;
  if (!illustrations.has(name)) {
    const image = new Image();
    image.src = new URL('../../assets/characters/remake/full/' + name + '.webp', import.meta.url).href;
    illustrations.set(name, image.decode().then(() => image).catch(error => {
      illustrations.delete(name);
      throw error;
    }));
  }
  return illustrations.get(name);
}

function drawPlate(g, image, name) {
  const region = sheets.get(name);
  if (region) {
    const cell = image.naturalWidth / 4;
    g.drawImage(image, cell * region.i, 0, cell, image.naturalHeight, 0, 0, RIG_W, RIG_H);
    if (name === 'tangmi-casual') g.clearRect(333, 524, 7, 28);
  } else {
    const s = Math.min(RIG_W / image.naturalWidth, RIG_H / image.naturalHeight);
    const w = image.naturalWidth * s, h = image.naturalHeight * s;
    g.drawImage(image, (RIG_W - w) / 2, (RIG_H - h) / 2, w, h);
  }
}

function dressPlate(g, name, rig, source, spec, full = false) {
  const knit = knitInsert(name, spec.wear);
  const wear = fittedPalette(spec.wear, source);
  // A rolled neck replaces the blouse. Tinting the old shirt as well
  // would also colour the adjacent blazer and its lapels.
  if (knit) wear.top = source.top;
  tintCostume(g, name, rig, source, { ...spec, wear });
  if (full) mixLegwear(g, rig, spec.wear, source);
  if (knit) paintKnit(g, knit);
  else takeOff(g, name, source, spec.wear);
}

// Dialogue uses an illustrated close-up. Read the original colour plate at
// rest, before any mesh deformation, canvas lighting or gameplay effects.
export async function illustratedBust(spec, name) {
  const image = await loadFullFigure(name);
  const rig = rigs[name];
  const source = sourceWear(name);
  const paper = document.createElement('canvas');
  paper.width = 680;
  paper.height = 760;
  const g = paper.getContext('2d', { willReadFrequently: true });
  g.scale(2, 2);
  drawPlate(g, image, name);
  dressPlate(g, name, rig, source, spec);
  for (const part of ornaments(name,rig,spec,source)) part.paint(g);
  const crop = document.createElement('canvas');
  crop.width = 464;
  crop.height = 696;
  const x = Math.max(0, Math.min(108, rig.waist[0] - 116));
  const y = Math.max(0, rig.top - 8);
  crop.getContext('2d').drawImage(paper, -x * 2, -y * 2);
  return crop;
}

function lids(g, rig) {
  const [x, y, span, angle] = rig.eyes;
  g.save();
  g.translate(x, y);
  g.rotate(angle * Math.PI / 180);
  g.scale(span / 24, span / 24);
  for (const sign of [-1, 1]) {
    const dx = sign * 12;
    const tint = g.createRadialGradient(dx, 0, 1, dx, 0, 10);
    tint.addColorStop(0, '#f4c6af');
    tint.addColorStop(.65, '#f0bc9e');
    tint.addColorStop(1, 'rgba(233,161,139,0)');
    g.fillStyle = tint;
    g.fillRect(dx - 10, -8, 20, 17);
    g.beginPath(); g.moveTo(dx - 6, 0); g.quadraticCurveTo(dx, 4, dx + 6, 0);
    g.strokeStyle = '#5c3835'; g.lineWidth = 1.2; g.stroke();
  }
  g.restore();
}

const align = y => 12 * Math.round(y / 12);
export function fitAtlas(stage, image, name, spec, bottom) {
  const rig = rigs[name];
  const source = { ...sourceWear(name) };
  const width = 348, height = 684;
  const layers = [];
  const pages = [];
  const res = 2;
  const page = stage.canvas(width, height, res, g => {
    drawPlate(g, image, name);
    if (bottom) {
      const tailored = name === 'hero-tailored';
      // Shirt tails, free hand, pocket and satchel belong to the upper
      // painting. Replace only the trouser silhouette between them.
      const boundary = tailored
        ? 'M96 375L113 357L120 306L166 321L173 302L181 317L203 307L226 314L240 315L263 680H54Z'
        : 'M96 379L115 373L119 317L203 295L201 307L227 318L256 312L259 680H51Z';
      g.save();
      g.clip(new Path2D(boundary));
      g.clearRect(0, 0, width, height);
      const offset = tailored ? -6 : 6;
      g.drawImage(bottom, 0, -offset, 340, 680 + 2 * offset);
      g.restore();
      source.bottom = { id: tailored ? 'jeans' : 'slacks' };
    }
    dressPlate(g, name, rig, source, spec, true);
    figureFinish(g,name,rig,spec.finish);
  });
  pages.push(page);
  const add = (name, skin, x, y, w, h, page, u, v) => {
    layers.push({ name, skin, x, y, w, h, page, region: [u * res, v * res, w * res, h * res] });
  };
  const outfit = spec.wear;
  const lower = align(rig.waist[1] + 20);
  const legs = align(rig.hem);
  const shoes = align(Math.min(...rig.legs.map(l => l[5])) - 6);
  let prev = 0;
  const part = (label, garment, end) => {
    const skin = garment?.id ? 'item/' + garment.id : 'default';
    if (end > prev) {
      if (label === 'feet' || label === 'legs') {
        for (const side of [0, 1]) {
          add(label + side, skin, 0, prev, width, end - prev, 0, 0, prev);
          layers.at(-1).legSide = side;
        }
      } else add(label, skin, 0, prev, width, end - prev, 0, 0, prev);
    }
    prev = Math.max(prev, end);
  };
  part('face', null, align(rig.neck[1]));
  part('upper', (source.outer && !CLOTHES[outfit.outer?.id]?.cut ? outfit.outer : null) ?? outfit.dress ?? outfit.top, lower);
  // The two skirt panels share their Y boundary and vertex weights. This
  // avoids a translucent cut edge across long, dark painted pleats.
  const skirt = outfit.dress ?? (['pleated','longskirt'].includes(outfit.bottom?.id) ? outfit.bottom : null);
  if (skirt && legs > lower + 36) {
    part('waist', skirt, align((legs + lower)/2));
    part('skirt', skirt, legs);
    layers.at(-1).binding='skirt';
  } else part('waist', outfit.dress ?? outfit.bottom, legs);
  part('legs', outfit.legs ?? outfit.bottom, shoes);
  part('feet', outfit.shoes, height);
  const [ex, ey] = rig.eyes;
  const x = align(ex - 36), y = align(ey - 24);
  pages.push(stage.canvas(72, 48, res, g => { g.translate(-x, -y); lids(g, rig); }));
  add('lids', 'default', x, y, 72, 48, 1, 0, 0);
  const details = ornaments(name,rig,spec,source);
  const parts = localParts(name,rig,outfit,source,details);
  pages.push(...packParts(stage,page,parts));
  // Keep the original master readable by portrait and skin inspection tools.
  // The runtime consumes an underlay with detachable pieces excised.
  const splitBase = parts.some(part => part.path)
    ? () => underlay(stage,page,parts) : null;
  layers.push(...parts);
  return { rig, pages, layers, splitBase, items: pieces(outfit).map(p => 'item/' + p.id) };
}
