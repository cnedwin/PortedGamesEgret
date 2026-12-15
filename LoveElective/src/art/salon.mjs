// The salon sheet contains four independent paintings. The original side
// sweep remains part of the standing illustration. Every outlet uses this
// same hair line, dye mask and eye registration, including the walking rig.
import { HERO } from '../data/cast.mjs';
import { tintHair } from './portrait-dyes.mjs';

const natural = HERO.look.hair;
const cuts = {
  swept: {
    mask: 'M139 0H436V136L391 146L382 156L375 127L366 104L357 94Q362 117 345 130Q368 71 325 83L326 102L342 140L320 125Q319 143 302 158L311 137L295 112L298 124Q282 122 263 154L278 192L256 171L258 188Q235 148 229 173Q227 194 259 204L271 240L154 219Z',
  },
  crop: {
    col: 0, row: 0,
    mask: 'M0 0H627V324L516 313L505 333L485 258L466 216L456 235Q458 168 403 193Q355 174 354 237L345 196L329 234L322 198L306 238L301 205L286 248L271 233L249 294Q246 345 267 398Q198 313 199 392L236 437L273 441L271 510H0Z',
  },
  curtain: {
    col: 1, row: 0, offset: -26,
    mask: 'M0 0H627V356L505 358Q481 269 476 352L467 310L453 336Q469 308 444 223L451 286L425 213Q406 176 362 195L302 199L307 266L288 235Q296 255 250 323L266 363L246 337L257 385L235 344L253 398L238 387L240 404Q211 351 179 358Q155 384 188 428L238 443L251 505H0Z M291 218Q315 262 281 323Q301 259 291 218Z M430 213Q410 251 435 292Q423 251 430 213Z',
  },
  spiky: {
    col: 0, row: 1,
    mask: 'M0 0H627V321L517 315L505 345L486 257L475 244L462 264Q491 180 401 197L354 200Q350 232 377 257Q350 245 332 218L337 262L325 213Q274 229 280 282L267 246L250 292L243 345L264 404Q230 352 206 358Q190 380 214 415L246 443L272 438L270 515H0Z',
  },
  messy: {
    col: 1, row: 1,
    mask: 'M0 0H627V356L531 355Q518 267 508 353L501 373L496 324L475 337L493 311Q466 323 459 310Q485 316 484 290L470 253L452 277L461 244Q410 253 431 202Q407 218 426 252Q396 234 425 192L393 187Q430 223 394 242Q420 265 385 285L373 255Q375 310 401 303Q395 317 379 304Q371 342 350 338Q379 317 350 289L325 255L347 274L318 255L320 271Q302 294 273 304L293 289Q269 315 247 294L261 319Q249 368 284 356Q273 368 252 350L276 381L253 372L270 403Q246 371 226 361Q191 351 196 383L203 413L239 440L271 442L280 524H0Z M291 233Q309 260 296 272Q272 263 291 233Z M379 208Q396 220 374 232Z M270 268L258 291L286 277Z',
  },
};

// Full figures live in a 340 × 680 art box. Match the pupil and jaw of
// each painting individually instead of moving the neck or eye bones.
const register = {
  portrait: [293, 144, 1],
  hero: [158, 57, .396],
  'hero-tailored': [156, 57, .397],
  'hero-hoodie': [173, 62, .355],
  'hero-blazer': [179, 62, .357],
  'hero-pool': [177, 57, .36],
  'hero-pajama': [154, 57, .36],
  'hero-lounge': [145, 57, .36],
  'hero-sport': [126, 57, .36],
};
const cells = new Map();
let sheet, original;

export function setSalonArt(image, portrait) {
  sheet = image;
  original = portrait;
}

export function hairKey(spec) {
  if (spec.id !== 'hero' || !original) return '';
  const { bangs, color } = spec.hair ?? natural;
  const id = sheet && Object.hasOwn(cuts, bangs) ? bangs : natural.bangs;
  const dye = /^#[0-9a-f]{6}$/i.test(color) ? color : natural.color;
  return id === natural.bangs && dye === natural.color ? '' : id + ':' + dye;
}

function cell(key) {
  if (cells.has(key)) return cells.get(key);
  const [id, dye] = key.split(':');
  const cut = cuts[id];
  const canvas = document.createElement('canvas');
  const swept = id === natural.bangs;
  canvas.width = swept ? 613 : 627;
  canvas.height = swept ? 245 : 627;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (swept) g.drawImage(original, 0, 0);
  else g.drawImage(sheet, cut.col * 627, cut.row * 627, 627, 627, 0, 0, 627, 627);
  if (dye !== natural.color) tintHair(g, [new Path2D(cut.mask)], dye);
  if (cells.size >= 6) cells.delete(cells.keys().next().value);
  cells.set(key, canvas);
  return canvas;
}

export function paintSalon(g, key, body = 'portrait') {
  if (!key || !register[body]) return;
  const [x, y, factor] = register[body];
  const id = key.split(':')[0];
  const head = cell(key);
  g.save();
  g.imageSmoothingQuality = 'high';
  g.translate(x, y);
  g.scale(factor, factor);
  g.translate(-293, -144);
  // Retain the shaded neck below the ear and the line under the jaw.
  g.save();
  g.clip(new Path2D('M110 -16H481V178L374 181L364 222L336 230L289 214L268 197L267 244H110Z'));
  g.clearRect(100, -16, 400, 270);
  g.restore();
  if (id === natural.bangs) {
    // The source bust includes the top of a neck. Keep the actual outfit's
    // neck below the jaw, even for a dyed side sweep on a different shirt.
    g.clip(new Path2D('M110 0H480V186L379 190L371 218L361 230Q351 240 330 236L287 223L270 206L268 241H110Z'));
  } else {
    g.translate(293, 144);
    g.transform(.495, -.052, .03, .468, 0, 0);
    g.translate(-331 - (cuts[id].offset ?? 0), -313);
  }
  g.drawImage(head, 0, 0);
  g.restore();
}
