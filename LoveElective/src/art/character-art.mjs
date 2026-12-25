import { knitInsert, knitPortrait } from './knit-insert.mjs';
import { portraitFinish } from './avatar-cosmetics.mjs';
import { cleanFinish } from './avatar-finishes.mjs';
import { HERO, HEROINES, HEROINE_IDS } from '../data/cast.mjs';
import { illustratedBust, outfitIllustration } from './avatar-atlas.mjs';
import { accessorize, fittedStory, portraitPieces } from './living-accessories.mjs';
import { storyLook } from './story-looks.mjs';
import { garmentDyes, paintDyedPortrait, portraitDyes } from './portrait-dyes.mjs';
import { hairKey, paintSalon, setSalonArt } from './salon.mjs';

const portraits = new Map();
const remake = new Set(['cover', 'hero', ...HEROINE_IDS]);
const heads = new Map();
const variants = new Map();
const dyedPortraits = new Map();
const maxVariantImages = 8;
const portraitUrl = name => new URL(`../../assets/characters/${name}.webp`, import.meta.url);
// Face centres and jaw contours for the 613×920 standing illustrations.
// Coordinates are in source space. Keep hands, collars, and the book outside
// the cut. The jaw overlaps the neck of the common figure by twelve units.
const headCuts = {
  hero: {
    neck: [319, 235, .585], eyes: [316, 135], crown: 81,
    contour: 'M0 0H613V225H380L377 200L361 228Q351 236 332 235L288 222L269 201L266 227L244 213H0Z',
  },
  qingge: {
    neck: [315, 266, .53], eyes: [282, 170], crown: 77,
    contour: 'M0 0H613V350Q433 349 404 241L389 244L379 297L360 274L355 235Q326 263 306 266L264 244Q226 232 188 285L117 318H0Z',
  },
  linxia: {
    neck: [337, 285, .535], eyes: [387, 188], crown: 81,
    contour: 'M270 57Q303 27 320 61L367 38L505 40V342L417 326L395 292L374 290L323 267L302 251L275 280L239 277L220 288L211 216L201 147L229 101Q258 69 270 57Z',
  },
  wanqing: {
    neck: [337, 302, .477], eyes: [287, 202], crown: 74, sewn: 'beret',
    contour: 'M0 0H613V364Q478 360 414 291L391 317L383 269L337 301L316 298L283 277Q246 319 206 323L116 365H0Z',
  },
  xinglan: {
    neck: [310, 272, .54], eyes: [273, 162], crown: 75,
    contour: 'M0 0H613V298L417 312L390 326L385 253L381 221L348 245L293 272L286 327L254 304L230 299L209 258L193 248L134 246H0Z',
  },
  zhiwei: {
    neck: [313, 314, .47], eyes: [284, 213], crown: 68, sewn: 'glasses',
    contour: 'M0 0H613V284L452 336L460 412L397 399L383 301L376 264L311 314L269 286L236 326L221 416L180 377L197 300L139 289H0Z',
  },
  tangmi: {
    neck: [329, 306, .492], eyes: [336, 205], crown: 68,
    contour: 'M0 0H613V334H399L386 306L355 309L308 301L286 293L282 327L266 340L186 321H0Z',
  },
  bailu: {
    neck: [316, 251, .57], eyes: [314, 152], crown: 79,
    contour: 'M0 0H613V334L406 311L375 295L355 252L286 243L278 309L296 348L258 300L216 290L100 331H0Z',
  },
};
const freshPortraits = new Set();

// Back locks sit beneath the outfit. They continue a cut edge past the
// collar, so long hair does not hover over the shoulders when the head turns.
const locks = {
  qingge: ['#211e32', '#443450', '#946072', 467],
  linxia: ['#873613', '#b2582d', '#f9a34b', 343],
  wanqing: ['#61412c', '#925c3b', '#f3bd7b', 403],
  bailu: ['#947987', '#d4bcc0', '#fff0dd', 508],
};
export function paintHairTrain(g, spec) {
  const palette = locks[spec.id];
  if (!palette || !headCut(spec)) return;
  const [deep, mid, rim, end] = palette;
  for (const side of [-1, 1]) {
    if (spec.id === 'linxia' && side === 1) continue;
    g.save();
    g.translate(200, 0);
    g.scale(side, 1);
    const shade = g.createLinearGradient(22, 180, 122, 178);
    shade.addColorStop(0, deep);
    shade.addColorStop(.54, mid);
    shade.addColorStop(.77, deep);
    shade.addColorStop(.96, mid);
    shade.addColorStop(1, rim);
    g.fillStyle = shade;
    const root = spec.id === 'linxia' ? 142 : 160;
    const x = side < 0 ? 68 : 64;
    const curl = spec.id === 'wanqing' ? 42 : 24;
    g.fill(new Path2D(`M38 ${root}Q${x} ${root - 10} ${x} 190C77 274 ${93 + curl} 292 90 ${end}
      Q85 ${end - 18} 80 ${end - 65}L74 ${end - 24}Q63 ${end - 10} 62 ${end}
      Q53 ${end - 60} 27 ${end - 70}L22 196Z`));
    g.strokeStyle = rim;
    g.globalAlpha = .35;
    for (const d of [0, 9, 15, 25]) {
      g.lineWidth = d === 9 ? 1.7 : .7;
      g.stroke(new Path2D(`M${x - d} 185C${79 - d} 259 ${106 + curl - d} 306 ${89 - d} ${end - d}`));
    }
    g.restore();
  }
}

function headCut(spec) {
  if (!freshPortraits.has(spec.id)) return;
  const cut = headCuts[spec.id];
  // Glasses and the beret are painted into those specific images. If the
  // player removes or dyes the accessory, use the detachable bare head.
  if (cut.sewn) {
    const sewn = spec.wear?.acc?.find(piece => piece.id === cut.sewn);
    if (!sewn || sewn.c?.some(Boolean)) return;
  }
  return cut;
}

export function bakedAccessory(spec) {
  return headCut(spec)?.sewn;
}

const headAnchors = {
  "qingge": [228, 494, 0.365],
  "linxia": [326, 517, 0.372],
  "wanqing": [284, 485, 0.384],
  "xinglan": [266, 488, 0.362],
  "zhiwei": [299, 470, 0.375],
  "tangmi": [253, 459, 0.37],
  "bailu": [276, 498, 0.394],
  "hero": [237, 505, 0.367]
};
// Eye centre relative to each neck cutout, measured in the source image.
const eyeOffsets = {
  qingge: -214, linxia: -201, wanqing: -220, xinglan: -214,
  zhiwei: -209, tangmi: -212, bailu: -229, hero: -226,
};
const NECK_Y = 237;
const crownHeights = {
  qingge: 74, linxia: 63, wanqing: 69, xinglan: 77,
  zhiwei: 78, tangmi: 84, bailu: 60, hero: 75,
};

let cover;
let coverPromise;

const faces = {
  qingge: [0.57, 0.28], linxia: [0.56, 0.28], wanqing: [0.58, 0.33],
  xinglan: [0.52, 0.29], zhiwei: [0.56, 0.30], tangmi: [0.48, 0.31],
  bailu: [0.54, 0.30], hero: [0.52, 0.31],
};

function loadImage(url) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = url.href;
  });
}

async function loadPortrait(name) {
  if (remake.has(name)) {
    const url = portraitUrl('remake/' + name);
    let fresh = await loadImage(url);
    // A preloaded image can fail partway through a transfer. The release
    // transport can recover the same artwork without changing save origins.
    if (!fresh && name === 'cover' && typeof AbortSignal.timeout === 'function') {
      try {
        const response = await fetch(url, { cache: 'reload', signal: AbortSignal.timeout(12000) });
        if (response.ok) {
          const object = URL.createObjectURL(await response.blob());
          try { fresh = await loadImage(new URL(object)); }
          finally { URL.revokeObjectURL(object); }
        }
      } catch { /* Keep the existing local cover as the last fallback. */ }
    }
    if (fresh) { freshPortraits.add(name); return fresh; }
  }
  return loadImage(portraitUrl(name));
}

/** Invitation previews share the same source art as the event wardrobe. */
export function invitationPortrait(id, event) {
  const name = id + '-' + event;
  return variants.get(name) ?? cache(variants,name,loadImage(portraitUrl('looks/'+name)));
}

export function loadCover() {
  coverPromise ??= loadPortrait('cover').then(image => {
    if (!image) coverPromise = undefined;
    cover = image;
    return image;
  });
  return coverPromise;
}

/** Use the full standing painting without cropping or changing the figure rig. */
export function paintProfile(g, id, cx, y, height) {
  const image = portraits.get(id);
  if (!image) return;
  const width = height * image.naturalWidth / image.naturalHeight;
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, cx - width / 2, y, width, height);
}

export function getCover() {
  return cover;
}

let artReady;
export function preloadCharacterArt(retry=false) {
  if(retry)artReady=undefined;
  return artReady ??= Promise.all(['hero', ...HEROINE_IDS, 'professor'].map(async id => {
    if(retry&&portraits.has(id))return true;
    const directory = '../../assets/characters/';
    const [image, hair] = await Promise.all([
      loadPortrait(id), id === 'hero' ? loadImage(portraitUrl('remake/hero-hair')) : null,
    ]);
    if (id === 'hero' && freshPortraits.has(id)) setSalonArt(hair, image);
    const optional = headCuts[id]?.sewn;
    const head = id !== 'professor' && (!freshPortraits.has(id) || optional)
      ? await loadImage(new URL(directory + id + '-head.webp', import.meta.url)) : undefined;
    if (image) portraits.set(id, image);
    if (head) heads.set(id, head);
    return !!image;
  })).then(ready=>ready.every(Boolean));
}

const hairKeys = ['style', 'bangs', 'color', 'length', 'streak', 'ahoge'];

function sameHair(spec, look) {
  return hairKeys.every(key => spec.hair?.[key] === look.hair[key]);
}

export function hasLayeredHead(spec) {
  if (spec.id === 'hero' && headCut(spec)) return true;
  if (!heads.has(spec.id) && !headCut(spec)) return false;
  const look = spec.id === 'hero' ? HERO.look : HEROINES[spec.id].look;
  return sameHair(spec, look);
}

function headScale(spec, authoredScale) {
  return authoredScale * (spec.id === 'hero' ? .88 : .91);
}

export function layeredCrownY(spec) {
  return headCut(spec)?.crown ?? crownHeights[spec.id];
}

export function layeredEyeY(spec) {
  const cut = headCut(spec);
  if (cut) return 219 + (cut.eyes[1] - cut.neck[1]) * cut.neck[2];
  return NECK_Y + eyeOffsets[spec.id] * headScale(spec, headAnchors[spec.id][2]);
}

// Only the hair changes here. Preserve the source portrait's expression
// and garment colours when an outfit has already been dyed.
function salonPortrait(key, image) {
  if (!key) return image;
  const canvas = document.createElement('canvas');
  canvas.width = 613;
  canvas.height = 920;
  const g = canvas.getContext('2d');
  g.drawImage(image, 0, 0);
  paintSalon(g, key);
  return canvas;
}

const salonHeads = new Map();
function headPortrait(spec) {
  const image = portraits.get(spec.id);
  const key = hairKey(spec);
  if (!key) return image;
  return salonHeads.get(key) ?? cache(salonHeads, key, salonPortrait(key, image));
}

export function paintLayeredHead(g, spec) {
  const cut = headCut(spec);
  if (cut) {
    const [x, y, scale] = cut.neck;
    g.save();
    g.translate(200, 219);
    g.scale(scale, scale);
    g.translate(-x, -y);
    g.clip(new Path2D(cut.contour));
    g.drawImage(headPortrait(spec), 0, 0, 613, 920);
    g.restore();
    return;
  }
  const image = heads.get(spec.id);
  const [cx, neck, authoredScale] = headAnchors[spec.id];
  const scale = headScale(spec, authoredScale);
  g.save();
  if (spec.id === 'hero') {
    // The portrait cutout includes part of the old neck. Trim that
    // wider section under the jaw into the continuous neck of the new rig.
    const cut = new Path2D();
    cut.moveTo(0, 0);
    cut.lineTo(400, 0);
    cut.lineTo(400, 211);
    cut.quadraticCurveTo(225, 211, 217, 218);
    cut.quadraticCurveTo(214, 225, 213, 239);
    cut.lineTo(187, 239);
    cut.quadraticCurveTo(186, 225, 183, 218);
    cut.quadraticCurveTo(175, 211, 0, 211);
    cut.closePath();
    g.clip(cut);
  }
  g.drawImage(image, 200 - cx * scale, NECK_Y - neck * scale, image.naturalWidth * scale, image.naturalHeight * scale);
  g.restore();
}

function cache(map, key, value) {
  if (map.size >= maxVariantImages) map.delete(map.keys().next().value);
  map.set(key, value);
  return value;
}

export async function loadStoryPortrait(spec) {
  const pieces = portraitPieces(spec.wear);
  const finish = cleanFinish(spec.finish);
  const accent = finish ? ':' + finish.tone + ':' + finish.stud : '';
  if (spec.id === 'hero' && spec.wear) {
    const outfit = outfitIllustration(spec);
    const extras = spec.wear.acc?.some(p => !pieces.some(detail => detail.id === p.id));
    if (outfit !== 'hero' || extras) {
      const key = [outfit, hairKey(spec), JSON.stringify(spec.wear)].join(':') + accent;
      const known = dyedPortraits.get(key);
      if (known) return known;
      // An optional wardrobe sheet may not have loaded yet on a slow link.
      // Retain the regular portrait as a fallback and allow a later retry.
      try {
        const frames = pieces.find(p => p.item.cut === 'frames');
        const wear = frames ? { ...spec.wear, acc: spec.wear.acc.filter(p => p.id !== frames.id) } : spec.wear;
        const image = await illustratedBust({ ...spec, wear }, outfit);
        const plate = outfit === 'hero' ? 'hero-accessories' : outfit;
        const art = frames ? accessorize(plate, image, [frames]) : { image };
        return cache(dyedPortraits, key, portraitFinish({ name: outfit, key, ...art }, finish));
      } catch { /* Continue with the dedicated school portrait. */ }
    }
  }
  const look = storyLook(fittedStory(spec));
  let name = look.name;
  let image = portraits.get(spec.id);
  if (name !== spec.id) {
    const pending = variants.get(name) ?? cache(variants, name, loadImage(portraitUrl('looks/' + name)));
    const scene = await pending;
    if (scene) image = scene;
    else {
      if (variants.get(name) === pending) variants.delete(name);
      name = spec.id;
    }
  }
  if (!image) return;
  const maskChannels = portraitDyes(name, look.colors);
  const shirt = pieces.find(piece => piece.item.cut === 'top');
  const shades = maskChannels.length ? maskChannels : shirt?.colors ?? garmentDyes(name, spec);
  const original = { name, key: name, image };
  const hair = hairKey(spec);
  if (name === spec.id && !freshPortraits.has(name)) return original;
  const knit = knitInsert(name, spec.wear);
  if (!knit && !finish && !pieces.length && !shades.some(Boolean)) return hair ? { name, key: name + ':' + hair, image: headPortrait(spec) } : original;
  const key = [name, ...shades, hair, ...pieces.flatMap(p => [p.id, ...p.colors])].join(':') + accent + (knit ? ':' + knit.key : '');
  const cached = dyedPortraits.get(key);
  if (cached) return cached;
  const render = async () => {
    const tint = shades.some(Boolean);
    const mask = tint && maskChannels.length ? await loadImage(portraitUrl('looks/' + name + '-dye')) : null;
    const painted = tint && (!maskChannels.length || mask) ? paintDyedPortrait(name, image, mask, shades) : image;
    return portraitFinish({ name, key, ...accessorize(name, salonPortrait(hair, knitPortrait(painted, knit)), pieces) }, finish);
  };
  return cache(dyedPortraits, key, render().catch(() => original));
}

/** Preserve the outfit framing when the sprite includes wide hair or sleeves. */
export function paintStoryCharacter(g, image, frameWidth) {
  const sourceWidth = image.naturalWidth ?? image.width;
  const sourceHeight = image.naturalHeight ?? image.height;
  const scale = Math.min((frameWidth - 8) / sourceWidth, 552 / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  g.drawImage(image, (frameWidth - width) / 2, 600 - height, width, height);
}

/** Draw a cropped head-and-shoulders card independently of stage scaling. */
export function paintPortrait(g, id, x, y, w, h, spec) {
  const image = id === 'hero' && spec ? headPortrait(spec) : portraits.get(id);
  if (!image || !faces[id]) return false;
  if (spec && id !== 'hero' && !sameHair(spec, HEROINES[id].look)) return false;
  const width = image.naturalWidth ?? image.width, height = image.naturalHeight ?? image.height;
  const cut = freshPortraits.has(id) && headCuts[id];
  const [faceX, faceY] = cut ? [cut.eyes[0] / 613, cut.eyes[1] / 920] : faces[id];
  const size = Math.min(width, height) * .61;
  const sourceWidth = w > h ? size : size * w / h;
  const sourceHeight = h > w ? size : size * h / w;
  const left = Math.min(width - sourceWidth, Math.max(0, faceX * width - sourceWidth / 2));
  const top = Math.min(height - sourceHeight, Math.max(0, faceY * height - sourceHeight * .42));
  g.drawImage(image, left, top, sourceWidth, sourceHeight, x, y, w, h);
  return true;
}
