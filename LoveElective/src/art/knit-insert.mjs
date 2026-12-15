import { GARMENTS } from './garments.mjs';
import { mix } from './draw.mjs';

// Two views of the same underlayer. Keep the lapels, hair, notebook,
// fingers and optional tie in front. The two illustrations have different poses.
const figure = {
  x: 330, y: 390, width: 1020,
  cloth: 'M154 79Q177 94 209 77L223 89Q229 125 248 152C274 193 301 204 293 265L275 368L249 375L254 281L209 290Q208 231 199 208L147 115L152 96Z',
  strand: 'M203 64Q206 111 226 157Q218 103 220 70Z',
  pleat: 'M217 439L229 448L239 456L250 452L253 580L215 580Z',
  tie: 'M188 130L204 122L217 126L220 148Q237 179 258 221Q267 240 269 375L249 376L255 282L240 282L237 226L209 154Z',
  fold: 'M149 109Q182 135 228 110L225 84L201 69L152 71Z',
  seam: 'M149 108Q182 134 228 109',
};
const close = {
  x: 300, y: 300, width: 918,
  cloth: 'M142 111Q196 134 247 109L278 141Q303 239 351 313C396 382 405 418 367 550L351 640L278 641L290 465L283 458L221 473Q222 386 187 328L130 201L125 172L134 143Z',
  strand: 'M234 65Q241 172 282 280Q261 154 269 91Z M224 89Q214 161 230 192Q218 155 229 89Z',
  pleat: 'M218 744L243 761L276 756L284 1020L214 1020Z',
  tie: 'M198 222L213 200L241 202L260 247Q316 324 332 399L330 641L279 640L290 463L284 459Q294 376 241 266Z',
  fold: 'M123 172Q206 222 289 175L275 100L129 90Z',
  seam: 'M123 172Q206 222 289 175',
};

export function knitInsert(name, wear) {
  if (name !== 'qingge' || wear?.top?.id !== 'turtleneck' || wear.dress) return;
  const [main, trim] = GARMENTS.turtleneck.c.map((value, i) => wear.top.c?.[i] ?? value);
  const tie = wear.acc?.some(item => item.id === 'tie');
  return { main, trim, tie, key: ['knit', main, trim, tie ? 'tie' : 'plain'].join(':') };
}

// Paint once when fitting the atlas or preparing a cached portrait. No
// frame-by-frame reads, no new motion clips and no changes to the source art.
export function paintKnit(g, insert, portrait = false) {
  const cut = portrait ? close : figure;
  const { main, trim, tie } = insert;
  g.save();
  const scale = (portrait ? g.canvas.width : 340) / cut.width;
  g.scale(scale, scale);
  g.translate(cut.x, cut.y);
  // The end of the tie emerges below her wrist. Continue the skirt
  // pleat here instead of blurring across the notebook and cuff.
  if (!tie) {
    g.save();
    g.clip(new Path2D(cut.pleat));
    const pleat = g.createLinearGradient(0, portrait ? 748 : 438, 0, portrait ? 1012 : 577);
    pleat.addColorStop(0, '#211c2b');
    pleat.addColorStop(.32, '#302838');
    pleat.addColorStop(.72, '#382f43');
    pleat.addColorStop(1, 'rgba(56,47,67,0)');
    g.fillStyle = pleat;
    g.fillRect(0, 0, 450, 1020);
    g.restore();
  }
  g.clip(new Path2D(cut.cloth));
  for (const contour of [cut.strand, tie && cut.tie]) {
    if (!contour) continue;
    const outside = new Path2D(contour);
    outside.rect(0, 0, 450, 700);
    g.clip(outside, 'evenodd');
  }
  const fill = (color, amount = 1) => {
    g.globalAlpha = amount;
    g.fillStyle = color;
    g.fillRect(0, 0, 450, 700);
  };
  const fabric = g.createLinearGradient(0, 0, -120, portrait ? 650 : 380);
  for (const [t, value] of [[0,-.55],[.18,-.29],[.26,-.48],[.37,-.12],[.43,.21],[.5,.03],[.7,-.2],[.83,-.04],[1,-.45]]) {
    fabric.addColorStop(t, mix(main, value < 0 ? '#190f29' : '#ffebdd', Math.abs(value)));
  }
  fill(fabric);
  const side = g.createLinearGradient(0, 0, portrait ? 395 : 300, -65);
  for (const [t, a] of [[0,.65],[.45,.33],[.61,0],[.71,.08],[.87,0],[1,.56]]) {
    side.addColorStop(t, 'rgba(21,12,36,' + a + ')');
  }
  fill(side);
  g.save();
  g.clip(new Path2D(cut.fold));
  fill('#11081e', .18);
  g.restore();
  const seam = new Path2D(cut.seam);
  g.lineWidth = portrait ? 7 : 4;
  g.strokeStyle = '#1a1028';
  g.globalAlpha = .45;
  g.stroke(seam);
  g.lineWidth = portrait ? 3 : 1.8;
  g.strokeStyle = trim;
  g.globalAlpha = .94;
  g.stroke(seam);
  // The folded cuff casts a soft band of shade on the front panel.
  const shadow = g.createLinearGradient(0, portrait ? 191 : 119, -5, portrait ? 236 : 144);
  shadow.addColorStop(0, 'rgba(26,12,35,0)');
  shadow.addColorStop(.32, 'rgba(26,12,35,.27)');
  shadow.addColorStop(1, 'rgba(26,12,35,0)');
  fill(shadow);
  // Ribbing follows the drape below the rolled collar.
  if (portrait) g.transform(1.86,0,0,1.74,-145,-19);
  for (const [d, ink] of [
    ['M172 139Q197 153 229 155Q211 158 172 139Z', '#21132e'],
    ['M180 145Q220 172 258 163Q212 180 180 145Z', '#fff3d9'],
    ['M196 178Q242 217 310 200Q248 225 196 178Z', '#fff4e8'],
    ['M208 301C245 314 291 247 310 227Q262 305 208 301Z', '#29152c'],
    ['M239 302Q281 294 297 266Q285 299 239 302Z', '#ffe3d7'],
    ['M216 356Q262 356 298 304Q272 360 216 356Z', '#1b1023'],
  ]) {
    g.globalAlpha = .12;
    g.fillStyle = ink;
    g.fill(new Path2D(d));
  }
  for (let x = 106; x < 276; x += 3.6) {
    const rib = new Path2D();
    rib.moveTo(x, 67);
    rib.bezierCurveTo(x-2,132,x+56,194,x+58,226);
    rib.quadraticCurveTo(x+64,264,x+48,390);
    g.globalAlpha = .12;
    g.strokeStyle = '#1b1029';
    g.lineWidth = 1.4;
    g.stroke(rib);
    g.translate(1,0);
    g.globalAlpha = .09;
    g.strokeStyle = '#fff5e0';
    g.lineWidth = .85;
    g.stroke(rib);
    g.translate(-1,0);
  }
  g.restore();
}

export function knitPortrait(image, insert) {
  if (!insert) return image;
  const layer = document.createElement('canvas');
  layer.width = image.width;
  layer.height = image.height;
  const g = layer.getContext('2d');
  g.drawImage(image, 0, 0);
  paintKnit(g, insert, true);
  return layer;
}
