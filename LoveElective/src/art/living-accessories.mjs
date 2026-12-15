import { closeBags, paintBag } from './avatar-bags.mjs';
import { CAPSULES, CLOTHES } from '../data/items.mjs';
import { GARMENTS } from './garments.mjs';
import { capelet, print } from './capsule-garments.mjs';
import { portraits } from './living-landmarks.mjs';

// Coordinates in the same 520 × 600 frame as the dialogue rig. Collars,
// lapel pins, chest prints and hair ornaments follow the actual pose in each
// painting. Hands, books and raised shoulders move between illustrations.
export const fittings = {
  hero:              [273,228,201,275,224,318,214,115,295,84],
  qingge:            [282,250,352,295,222,321,199,117,288,91],
  linxia:            [268,253,320,332,217,365,228,144,339,118],
  wanqing:           [305,273,349,302,192,370,209,145,305,116],
  xinglan:           [272,247,214,327,262,380,302,125,202,93],
  zhiwei:            [278,275,327,313,224,393,195,135,298,120],
  tangmi:            [269,274,363,316,307,336,317,120,184,108],
  bailu:             [278,252,213,335,196,372,207,110,304,96],
  'bailu-casual':    [295,256,247,331,329,389,230,116,327,113],
  'bailu-date':      [280,257,223,315,316,395,230,116,327,113],
  'bailu-lounge':    [265,292,190,334,214,382,207,110,327,116],
  'bailu-stargazing':[270,294,201,365,306,387,207,110,327,116],
  'linxia-casual':   [300,267,265,330,365,363,204,160,327,104],
  'linxia-date':     [299,269,291,351,355,392,224,144,337,107],
  'linxia-pool':     [298,293,357,339,345,386,208,150,340,118],
  'qingge-casual':   [264,249,330,303,298,352,218,119,314,106],
  'qingge-date':     [254,253,278,319,306,355,210,119,304,107],
  'tangmi-casual':   [256,303,338,378,286,414,352,151,166,117],
  'tangmi-date':     [260,302,201,341,301,401,360,153,173,114],
  'tangmi-pajama':   [257,302,192,339,349,418,350,154,164,116],
  'wanqing-casual':  [304,269,255,324,282,386,217,147,324,105],
  'wanqing-date':    [292,271,251,327,301,381,211,150,322,104],
  'xinglan-casual':  [272,242,204,296,260,344,307,107,196,96],
  'xinglan-date':    [293,237,352,305,280,344,316,118,193,108],
  'zhiwei-casual':   [265,254,219,322,277,348,196,163,304,110],
  'zhiwei-date':     [256,257,198,308,235,359,192,160,297,108],
};

// Exclude foreground objects where a cross-body strap would pass under
// an arm, a book or the edges of a gift. The original pixels stay intact.
const foreground = {
  hero: 'M315 465L323 425L367 409L407 455L391 503L372 530L319 499Z',
  qingge: 'M226 374L311 358L314 427L338 426L341 483L222 477L201 467L202 437L226 419Z',
  wanqing: 'M265 320L377 346L360 432L405 438L379 516L238 496L192 474L163 449L221 420Z',
  xinglan: 'M357 424L411 412L413 550L367 541L339 475Z',
  zhiwei: 'M278 363L430 347L322 490L282 474L263 438L263 402Z',
  tangmi: 'M225 362L380 348L391 448L338 469L245 422L225 403Z',
  bailu: 'M279 425L323 362L400 328L335 508L316 537L266 538L269 514Z',
  'bailu-casual': 'M221 505L296 504L330 471L384 502L373 552L338 600L231 600Z',
  'bailu-date': 'M204 444L367 455L414 452L418 476L372 499L188 488Z',
  'bailu-lounge': 'M167 483L270 468L315 470L367 480L384 537L304 571L166 533Z',
  'bailu-stargazing':'M210 391L289 420L387 380L356 502L280 511L210 493L194 462Z',
  'linxia-casual': 'M150 434L181 430L224 475L287 482L318 519L293 537L223 527L158 501Z',
  'linxia-pool': 'M150 467L187 516L221 493L263 485L240 514L261 527L228 547L191 549L158 495Z',
  'qingge-casual': 'M236 446L336 434L354 476L413 487L372 566L282 578L249 543Z',
  'qingge-date': 'M169 439L221 449L305 510L363 458L402 493L316 582L278 580L223 514Z',
  'tangmi-pajama': 'M199 357L287 339L331 361L357 433L323 449L260 409L214 405Z',
  'wanqing-casual': 'M305 485L384 463L406 558L341 597L312 600Z',
  'wanqing-date': 'M354 336L465 369L443 513L422 521L328 512Z',
  'xinglan-casual': 'M311 471L357 441L392 496L346 518L300 506Z',
  'xinglan-date': 'M166 410L285 414L393 420L360 479L247 462L166 439Z',
  'zhiwei-casual': 'M138 326L179 378L259 405L358 394L386 420L386 448L240 455L163 437L137 389Z',
  'zhiwei-date': 'M130 386L242 422L299 416L341 437L368 457L364 478L321 463L288 451L226 462L152 445Z',
};

const layers = ['pouch','top','outer','tie','chain','wrap','rosette','ribbon','clip','frames'];
export function portraitPieces(wear) {
  if (!wear) return [];
  return [!wear.dress && wear.top, wear.outer, ...(wear.acc ?? [])]
    .filter(piece => CLOTHES[piece?.id]?.motif)
    .map(piece => {
      const item = CLOTHES[piece.id], garment = GARMENTS[piece.id];
      const colors = garment.c.map((base, channel) => piece.c?.[channel] || base);
      return { id: piece.id, item, garment, colors };
    }).sort((a, b) => layers.indexOf(a.item.cut) - layers.indexOf(b.item.cut));
}

// A capsule shirt follows the same underlying silhouette as its full figure.
// A short cape sits above the original painting and does not replace a dress.
export function fittedStory(spec) {
  const { wear } = spec;
  const base = CLOTHES[wear?.top?.id]?.base;
  const cape = CLOTHES[wear?.outer?.id]?.cut === 'outer';
  if (!base && !cape) return spec;
  return { ...spec, wear: { ...wear, top: base ? { id: base } : wear.top, outer: cape ? null : wear.outer } };
}

function eyes(name) {
  const [[x1,y1],[x2,y2]] = portraits[name];
  return [(x1+x2)/2, (y1+y2)/2, Math.atan2(y2-y1,x2-x1), Math.hypot(x2-x1,y2-y1)/50];
}

export function drawFrames(g, name, frames, x, y) {
  const [, , angle, scale] = eyes(name);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  frames.garment.paint(g, ...frames.colors);
  g.restore();
}

function pin(g, name, { item, garment, colors: [a,b] }) {
  const { cut, motif } = item;
  const [nx,ny,px,py,tx,ty,hx,hy,bx,by] = fittings[name];
  const [, ,angle,size] = eyes(name);
  const [, , , , [sx], [dx]] = portraits[name];
  const scale = Math.max(.88,Math.min(1.17,size));
  const turn = (tx - nx) / 720;
  if (cut === 'top') {
    g.translate(tx,ty);
    g.rotate(-turn);
    const zoom = item.base === 'shirt' ? .66 : .76;
    g.scale(zoom,zoom);
    print(g,item,a,b);
    return;
  }
  if (cut === 'outer') {
    g.translate(nx,ny-3);
    g.scale((dx-sx)/116,scale);
    capelet(g,motif,a,b);
    return;
  }
  if (cut === 'clip' || cut === 'ribbon') {
    const clip = cut === 'clip';
    g.translate(clip ? hx : bx, clip ? hy : by - 10);
    g.rotate(angle * .47 + (clip ? 0 : bx < hx ? .4 : -.4));
    g.scale(scale*.76,scale*.76);
  } else if (cut === 'pouch') {
    const [sx, sy, x, y, mask = foreground[name]] = closeBags[name];
    paintBag(g, [sx,sy,x,y,mask], 1.12, a, b, garment.paint);
    return;
  } else if (cut === 'rosette') {
    g.translate(px,py);
    g.rotate(px < nx ? -.15 : .15);
    g.scale(scale*.85,scale*.85);
  } else {
    g.translate(nx,ny + (cut === 'wrap' ? 0 : 9));
    g.rotate(-turn);
    if (cut === 'wrap') {
      const direction = Object.keys(CAPSULES).indexOf(motif) % 2 ? -1 : 1;
      g.scale(direction * Math.sign(nx-px), name === 'tangmi-pajama' ? .55 : .84);
    }
    g.scale(scale,scale);
  }
  garment.paint(g,a,b);
}

// Keep the original pixel resolution. A separate unframed plate lets the
// animated eyes blink behind rigid metal rims. Static dialogue uses the
// composite, so a player without motion sees exactly the same accessories.
export function accessorize(name, image, pieces) {
  if (!pieces.length) return { image };
  const width = image.naturalWidth ?? image.width, height = image.naturalHeight ?? image.height;
  const scale = Math.min(512/width,552/height);
  function layer(source) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext('2d');
    g.drawImage(source,0,0);
    g.scale(1/scale,1/scale);
    g.translate(width*scale/2-260,height*scale-600);
    return g;
  }
  let base;
  for (const piece of pieces) {
    if (piece.item.cut === 'frames') {
      const underFrames = base?.canvas ?? image;
      const g = layer(underFrames);
      drawFrames(g,name,piece,...eyes(name));
      return { image: g.canvas, underFrames, frames: piece };
    }
    base ??= layer(image);
    base.save();
    pin(base,name,piece);
    base.restore();
  }
  return { image: base.canvas };
}
