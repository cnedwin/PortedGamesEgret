// Small woodcuts used on the title, in the journal and on the three printing blocks.
// All coordinates are in the same 400 × 860 Play space as the touch controls.
export const INK = 0x183935;
export const BLUE = 0x177d83;
export const VERMILION = 0xc63f2b;
export const PAPER = 0xfff9e9;
export const RED = 0xac3726;
export const GOLD = 0xb38a48;

export function line(g, colour, width, alpha, ...points) {
  g.lineStyle(width, colour, alpha, { caps: 'round', joints: 'round' }).moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.lineStyle(0);
}

export function fill(g, colour, alpha, ...points) {
  g.beginFill(colour, alpha).moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.endFill();
}

export function oval(g, x, y, rx, ry, colour, alpha = 1) {
  g.beginFill(colour, alpha).drawEllipse(x - rx, y - ry, rx * 2, ry * 2).endFill();
}

// Each mountain band is broken up by the grain of the slope. The seed remains
// fixed as the plate turns, so line registration can be judged by eye.
export function landscape(g) {
  oval(g, -54, -62, 19, 19, 0xd76b45, 0.42);
  g.lineStyle(0.9, INK, 0.36).drawCircle(-54, -62, 18.5).lineStyle(0);
  const ridge = (base, height, phase, colour, alpha) => {
    const path = [-145, base];
    for (let i = 0; i <= 58; i++) {
      const t = (i + phase) * 0.21;
      const altitude = Math.sin(t) * 0.27 + Math.sin(2.6 * t) * 0.16 + Math.cos(8.7 * t) * 0.06;
      path.push(-145 + i * 5, base - (altitude + 0.54) * height);
    }
    fill(g, colour, alpha, ...path, 145, base);
  };
  ridge(-26, 60, 3, 0x557e75, 0.13);
  ridge(-20, 48, 17, 0x638f7f, 0.19);
  ridge(-14, 26, 27, 0x396b64, 0.24);
  for (let i = 0; i < 6; i++) {
    const x = -134 + (i * 115 % 206), y = -54 + (i * 29 % 44);
    line(g, PAPER, 1.8, 0.72, x, y, x + 33, y - 0.45, x + 42, y);
  }
  for (const [x, y, r] of [[-13, -68, 6], [-1, -73, 4], [9, -67, 3]]) {
    g.lineStyle(1, INK, 0.62).moveTo(x - r, y - 1).curveTo(x - 2, y - 2, x, y + 2)
      .curveTo(x + 1, y - 1, x + r, y - 3).lineStyle(0);
  }
  fill(g, 0x74a89b, 0.18, -145, -9, 145, -16, 145, 55, 96, 75, 47, 72, -40, 92, -145, 71);
  for (let i = 0; i < 74; i++) {
    const x = -143 + (i * 97 % 255);
    const y = -10 + (i * 31 % 91);
    const len = 5 + (i * 19 % 28);
    line(g, i % 3 ? 0x497871 : PAPER, 0.45 + i % 3 * 0.22, i % 3 ? 0.25 : 0.93,
      x, y, x + len * 0.58, y - 0.4, x + len, y);
  }
  for (const [x, y, width] of [[-113, 32, 31], [100, -14, 42], [82, 64, 60]]) {
    for (let j = -3; j < 4; j++) {
      const px = x + j * 6, r = 7 + 2 * Math.cos(j * 12.8);
      oval(g, px, y - 7 + 2.5 * Math.sin(j * 4), r, r, 0x38665a, 0.4);
      line(g, INK, 0.9, 0.55, px, y, px + 1, y - 9);
    }
    fill(g, INK, 0.55, x - width, y, x - 10, y - 4, x + 12, y - 3, x + width, y + 1);
  }
}

function roof(g, x, y, w, h, colour) {
  g.beginFill(colour, 0.9).moveTo(x - w, y - 4)
    .curveTo(x - w * 0.67, y - 2, x - w * 0.40, y - h).curveTo(x, y - h + 2, x + w * 0.40, y - h)
    .curveTo(x + w * 0.68, y - 2, x + w, y - 4).curveTo(x + w * 0.94, y, x + w * 0.7, y + 1)
    .curveTo(x, y + 3, x - w * 0.7, y + 1).curveTo(x - w * 0.96, y, x - w, y - 4).endFill();
  line(g, colour, 1.1, 1, x - w * 0.49, y - h - 2, x - w * 0.36, y - h, x + w * 0.36, y - h, x + w * 0.49, y - h - 2);
  for (let i = -3; i <= 3; i++) {
    line(g, PAPER, 0.55, 0.47, x + i * w * 0.118, y - h + 1, x + i * w * 0.2, y - 1);
  }
}

export function impression(g, colour, tint = false) {
  // Two roof levels and a single vaulted gate, at the left of the river.
  const x = -53;
  const wall = tint ? 0.6 : 0.32;
  g.beginFill(colour, wall).moveTo(x - 44, 14).lineTo(x + 44, 14).lineTo(x + 44, 38)
    .lineTo(x + 10, 38).lineTo(x + 10, 30).curveTo(x + 10, 19, x, 19).curveTo(x - 10, 19, x - 10, 30)
    .lineTo(x - 10, 38).lineTo(x - 44, 38).endFill();
  line(g, colour, 1.7, 1, x - 45, 14, x + 45, 14);
  g.lineStyle(2, colour, 1).moveTo(x - 11, 38).lineTo(x - 11, 30).curveTo(x - 11, 18, x, 18)
    .curveTo(x + 11, 18, x + 11, 30).lineTo(x + 11, 38).lineStyle(0);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) g.beginFill(colour, 0.83).drawRect(x + side * (27 + i * 7) - 2.2, 10, 4.4, 4).endFill();
    for (let i = 0; i < 4; i++) {
      const y = 20 + i * 5;
      line(g, colour, 0.5, 0.47, x + side * 15, y, x + side * 44, y);
      for (let j = 0; j < 3; j++) {
        const u = x + side * (17 + j * 10 + i % 2 * 4);
        line(g, colour, 0.5, 0.43, u, y, u, y - 4);
      }
    }
  }
  for (const [y, w, h] of [[0, 34, 12], [-19, 28, 12]]) {
    g.beginFill(colour, wall).drawRect(x - w * 0.63, y, w * 1.26, 13).endFill();
    for (let i = -2; i <= 2; i++) {
      const px = x + i * w * 0.3;
      line(g, colour, 1.65, 0.93, px, y, px, y + 13);
    }
    roof(g, x, y, w, h, colour);
    line(g, colour, 1.25, 0.95, x - w * 0.7, y + 11, x + w * 0.7, y + 11);
    line(g, colour, 0.6, 0.9, x - w * 0.7, y + 8, x + w * 0.7, y + 8);
  }
  for (const dx of [-26, 26]) {
    line(g, colour, 0.7, 1, x + dx, 1, x + dx, 8);
    oval(g, x + dx, 5, 1.9, 2.8, colour);
  }
  line(g, colour, 1.7, 0.9, x - 46, 38, x - 10, 38);
  line(g, colour, 1.7, 0.9, x + 10, 38, x + 45, 38);

  // Five tiers of the tower rise at the right, with broken eave lines in the water.
  const tx = 55;
  for (let i = 0; i < 5; i++) {
    const w = 20 - i * 2.6;
    const y = -25 - 11 * i;
    g.beginFill(colour, wall).drawRect(tx - w * 0.59, y, w * 1.18, 10).endFill();
    for (const j of [-1, 0, 1]) line(g, colour, 1.3, 0.9, tx + j * w * 0.55, y + 1, tx + j * w * 0.55, y + 9);
    roof(g, tx, y, w, 7, colour);
    const by = -6 + i * 6;
    const wobble = i % 2 ? 2 : -1;
    line(g, colour, 1.7, 0.52, tx - w + wobble, by, tx + w * 0.86 + wobble, by);
    line(g, colour, 1.1, 0.4, tx - w * 0.52, by + 2, tx + w * 0.26, by + 2);
    line(g, colour, 0.8, 0.48, tx + 3, by + 3.5, tx + w * 0.56 + 4, by + 3.5);
  }
  line(g, colour, 1.35, 1, tx, -76, tx, -83);
  oval(g, tx, -81, 1.8, 1.8, colour);
  line(g, colour, 2, 0.95, tx - 23, -14, tx + 23, -14);
  g.lineStyle(tint ? 3.5 : 1.6, colour, 0.86).moveTo(-53, 40)
    .cubicCurveTo(-29, 64, 20, 39, 9, 21).cubicCurveTo(-3, 0, 26, -14, 40, -14).lineStyle(0);
}

// Third woodblock: Huizhou cinnabar accents for dawn sun, gate lanterns, pagoda finial and autumn maples.
export function vermilionImpression(g, colour = VERMILION) {
  oval(g, -54, -62, 16.5, 16.5, colour, 0.82);
  line(g, colour, 1.5, 0.72, -79, -56, -61, -56);
  line(g, colour, 1.3, 0.65, -47, -68, -28, -68);
  for (const dx of [-26, 26]) {
    oval(g, -53 + dx, 5, 3.1, 4.1, colour, 0.92);
    oval(g, -53 + dx, 5, 5.2, 6.2, colour, 0.24);
  }
  g.beginFill(colour, 0.85).drawRect(-59, -6, 12, 4.2).endFill();
  oval(g, 55, -81, 3.2, 3.2, colour, 0.92);
  for (let i = 0; i < 5; i++) {
    const w = 20 - i * 2.6, y = -25 - 11 * i;
    oval(g, 55 - w * 0.92, y - 2.5, 1.3, 1.8, colour, 0.78);
    oval(g, 55 + w * 0.92, y - 2.5, 1.3, 1.8, colour, 0.78);
  }
  for (const [x, y] of [[-113, 24], [100, -22], [82, 56]]) {
    for (let j = -2; j <= 2; j++) {
      oval(g, x + j * 7, y + Math.sin(j * 3) * 3, 4.8, 3.6, colour, 0.66);
    }
  }
  line(g, colour, 1.4, 0.68, -55, 65, -33, 66);
  line(g, colour, 1.1, 0.52, -46, 70, -26, 70);
}

export function skiff(g, colour = INK) {
  fill(g, colour, 0.93, 27, 51, 40, 54, 69, 52, 61, 57, 38, 58);
  fill(g, colour === INK ? 0xb88748 : colour, 0.92, 39, 53, 43, 46, 55, 45, 59, 53);
  line(g, colour, 1.25, 0.9, 39, 53, 43, 46, 55, 45, 59, 53);
  line(g, colour, 1.2, 0.93, 36, 53, 36, 43, 31, 53);
  line(g, colour, 1, 0.9, 37, 47, 24, 58);
  oval(g, 35, 41, 2.2, 2.2, colour);
  line(g, colour, 0.9, 0.58, 29, 60, 57, 60);
  line(g, colour, 0.65, 0.36, 39, 62, 64, 62);
}

// A shallow cast-iron griddle with three pieces of tofu and a blue-rimmed dipping dish.
export function griddle(node, parent) {
  const pan = node(parent, 184, 365);
  const g = pan.graphics;
  oval(g, 0, 27, 126, 58, 0x8c6335, 0.14);
  oval(g, 0, 25, 117, 57, 0x8c6335, 0.13);
  for (const side of [-1, 1]) {
    g.lineStyle(7, 0x40372c).drawEllipse(side * 114 - 18, -11, 36, 21).lineStyle(0);
    g.lineStyle(1.3, 0xb99560).drawEllipse(side * 114 - 18, -14, 36, 21).lineStyle(0);
  }
  oval(g, 0, 9, 111, 64, 0x332c27);
  oval(g, 0, 2, 112, 64, 0x736252);
  oval(g, 0, -1, 112, 63, 0x514c43);
  oval(g, 0, -1, 106, 59, 0x211f1b);
  oval(g, 0, 4, 100, 54, 0x363531);
  for (let i = 0; i < 70; i++) {
    const t = i * 2.41, r = Math.sqrt((i + 1) / 71);
    const x = Math.cos(t) * 95 * r, y = Math.sin(t) * 49 * r;
    oval(g, x, y, 1.2 + i % 4, 0.7, 0xfac67d, i % 3 === 0 ? 0.3 : 0.1);
  }
  const goldenGlow = node(pan);
  oval(goldenGlow.graphics, 0, -2, 92, 46, 0xf7b955, 0.22);
  const pieces = node(pan);
  const tops = [[-36, -24, -9], [23, -24, 13], [-4, 16, 6]].map(([x, y, angle]) => {
    const piece = node(pieces, x, y);
    piece.rotation = angle;
    const body = piece.graphics;
    oval(body, 1, 11, 35, 17, 0x211509, 0.52);
    body.beginFill(0xd2ab70).drawRoundRect(-27, -9, 54, 34, 10).endFill();
    body.beginFill(0xf6dfad).drawRoundRect(-27, -16, 54, 31, 10).endFill();
    body.beginFill(0xfff1ce).drawRoundRect(-25, -15, 50, 27, 10).endFill();
    const top = node(piece);
    const art = top.graphics;
    art.beginFill(0xa95729).drawRoundRect(-27, -9, 54, 34, 10).endFill();
    art.beginFill(0xdd873f).drawRoundRect(-27, -16, 54, 31, 10).endFill();
    art.beginFill(0xf3b556).drawRoundRect(-25, -14, 50, 27, 9).endFill();
    for (let i = 0; i < 23; i++) {
      const u = -22 + i * 13 % 45, v = -11 + i * 17 % 23;
      oval(art, u, v, i % 3 + 0.6, 0.85, i % 4 === 0 ? 0xffe19a : 0xa6431c, 0.54);
    }
    for (let i = 0; i < 5; i++) {
      const u = -13 + i * 31 % 28, v = -8 + i * 17 % 14;
      line(art, i % 2 ? 0x3d672f : 0x769042, 2.7, 1, u, v, u + 3, v + (i % 3 - 1) * 3);
    }
    return top;
  });
  const steam = node(pan);
  for (const x of [-57, -21, 30, 63]) {
    const y = -26 + Math.cos(x) * 12;
    steam.graphics.lineStyle(2.2, PAPER, 0.92).moveTo(x, y)
      .cubicCurveTo(x - 17, y - 14, x + 14, y - 23, x - 2, y - 43).lineStyle(0);
    steam.graphics.lineStyle(1.2, 0xa0764a, 0.48).moveTo(x - 2, y - 43)
      .curveTo(x - 10, y - 52, x - 3, y - 60).lineStyle(0);
  }
  const garnish = node(pan, 108, 58).graphics;
  oval(garnish, 1, 9, 43, 20, 0x77522e, 0.24);
  oval(garnish, 0, 4, 42, 23, 0xa2bbb1);
  oval(garnish, 0, -1, 42, 23, 0xfaf5e3);
  garnish.lineStyle(1.45, BLUE, 0.85).drawEllipse(-38, -21, 76, 40).lineStyle(0);
  oval(garnish, 0, 0, 31, 15, 0x893721);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.41, r = Math.sqrt(i / 22);
    oval(garnish, Math.cos(a) * 28 * r, Math.sin(a) * 12 * r, 2.7, 1.4, [0xedb852, 0xbf4222, 0x799451][i % 3]);
  }
  return (stage, progress, inGolden = false) => {
    const toasted = stage === 'ready' ? 1 : stage === 'second' ? 0.6 + progress * 0.4 : progress * 0.78;
    for (const top of tops) top.alpha = toasted;
    goldenGlow.alpha = inGolden ? 0.95 : 0;
    steam.alpha = stage === 'raw' ? 0 : 0.65 + Math.sin(progress * Math.PI) * 0.25;
    pieces.y = stage === 'second' ? -16 * Math.max(0, 1 - progress * 6) : 0;
  };
}

// Riverside stone stele with three rubbing bands (header, couplet, colophon).
export function steleBoard(node, label, parent) {
  const root = node(parent, 200, 364);
  const bg = root.graphics;
  bg.beginFill(0xf7f0dc).drawRect(-149, -98, 298, 196).endFill();
  bg.lineStyle(0.7, GOLD, 0.72).drawRect(-149, -98, 298, 196).lineStyle(0);
  // Distant reeds and limestone plinth
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rx = side * (95 + i * 9), h = 28 + (i * 13) % 34;
      line(bg, 0x6f8778, 1.4, 0.55, rx, 86, rx + side * (4 + i), 86 - h);
    }
  }
  bg.beginFill(0x6e766d).drawRoundRect(-88, 72, 176, 18, 4).endFill();
  bg.beginFill(0x59625b).drawRoundRect(-74, -68, 148, 145, 22).endFill();
  bg.beginFill(0x757d73).drawRoundRect(-70, -64, 140, 138, 19).endFill();

  const paperSheet = node(root);
  paperSheet.graphics.beginFill(PAPER, 0.88).drawRoundRect(-64, -56, 128, 124, 12).endFill();
  paperSheet.graphics.lineStyle(0.8, GOLD, 0.65).drawRoundRect(-64, -56, 128, 124, 12).lineStyle(0);

  const texts = [
    ['信 安 古 渡', -33, 17],
    ['水亭望徽道 · 一棹入烟岚', 6, 11.5],
    ['晓日映朱枫 · 归舟系石阑', 43, 11.5],
  ];
  const bands = texts.map(([copy, y, size], idx) => {
    const band = node(root, 0, y);
    const faint = label(band, copy, 0, 0, size, 0x8b8e84, true);
    const inked = node(band);
    const h = idx === 0 ? 28 : 32;
    inked.graphics.beginFill(0x1b2726, 0.94).drawRoundRect(-58, -h / 2, 116, h, 5).endFill();
    for (let i = 0; i < 12; i++) {
      const sx = -52 + (i * 19) % 100, sy = -h / 2 + 4 + (i * 7) % (h - 8);
      oval(inked.graphics, sx, sy, 1.2, 0.8, PAPER, 0.22);
    }
    label(inked, copy, 0, 0, size, PAPER, true);
    return { faint, inked };
  });

  return (wet, parts) => {
    paperSheet.visible = Boolean(wet);
    paperSheet.alpha = wet ? 0.94 : 0;
    bands.forEach((band, i) => {
      band.faint.alpha = wet ? 0.58 : 0.34;
      band.inked.visible = Boolean(parts?.[i]);
    });
  };
}

// Mineral pigment saucers (azurite, cinnabar, gamboge) and a porcelain mortar.
export function pigmentBench(node, label, parent) {
  const root = node(parent, 200, 364);
  const g = root.graphics;
  g.beginFill(0xf6eed9).drawRect(-149, -98, 298, 196).endFill();
  g.lineStyle(0.7, GOLD, 0.72).drawRect(-149, -98, 298, 196).lineStyle(0);
  g.beginFill(0x6e4b36, 0.14).drawRect(-149, 26, 298, 72).endFill();

  const dishes = [
    { key: 'azurite', name: '石青', x: -92, y: -42, color: 0x266c7a, chip: 0x57a4b0 },
    { key: 'cinnabar', name: '辰砂', x: 0, y: -52, color: VERMILION, chip: 0xe86b52 },
    { key: 'gamboge', name: '藤黄', x: 92, y: -42, color: 0xc98b2e, chip: 0xf0be59 },
  ];
  const rings = dishes.map(({ name, x, y, color, chip }) => {
    const saucer = node(root, x, y);
    const sg = saucer.graphics;
    oval(sg, 0, 4, 34, 19, 0x3b2c20, 0.18);
    oval(sg, 0, 0, 33, 18, PAPER);
    sg.lineStyle(1.3, BLUE, 0.78).drawEllipse(-31, -16, 62, 32).lineStyle(0);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.1, r = 5 + (i % 3) * 5;
      oval(sg, Math.cos(a) * r, Math.sin(a) * r * 0.5, 4.5 - (i % 2), 2.8, i % 3 === 0 ? chip : color, 0.9);
    }
    label(saucer, name, 0, 28, 13, INK);
    const ring = node(saucer);
    ring.graphics.lineStyle(2, RED, 0.92).drawEllipse(-36, -21, 72, 42).lineStyle(0);
    return ring;
  });

  const mortar = node(root, 0, 38);
  const mg = mortar.graphics;
  oval(mg, 0, 12, 58, 27, 0x3d2e22, 0.2);
  oval(mg, 0, 4, 56, 26, 0xd8dfd9);
  oval(mg, 0, -2, 54, 24, PAPER);
  mg.lineStyle(1.4, 0x7c9791, 0.85).drawEllipse(-50, -23, 100, 44).lineStyle(0);
  oval(mg, 0, 0, 40, 16, 0xf2ece0);

  const coarse = node(mortar);
  for (let i = 0; i < 16; i++) {
    const a = i * 1.9, r = 4 + (i % 4) * 6;
    oval(coarse.graphics, Math.cos(a) * r, Math.sin(a) * r * 0.42, 3.6, 2.2, VERMILION, 0.88);
  }
  const paste = node(mortar);
  oval(paste.graphics, 0, 1, 34, 13.5, VERMILION, 0.92);
  oval(paste.graphics, -8, -2, 14, 5, 0xf27d66, 0.48);

  const pestle = node(mortar, 18, -14);
  fill(pestle.graphics, 0xeae5d7, 1, -5, 14, 5, 16, 26, -18, 17, -23);
  line(pestle.graphics, 0x8f8b7d, 1.1, 0.8, -5, 14, 5, 16, 26, -18, 17, -23, -5, 14);

  return (choice, grind) => {
    dishes.forEach((d, i) => { rings[i].visible = choice === d.key; });
    const hasCinnabar = choice === 'cinnabar';
    coarse.visible = hasCinnabar && grind < 3;
    coarse.alpha = hasCinnabar ? Math.max(0.2, 1 - grind * 0.3) : 0;
    paste.visible = hasCinnabar && grind > 0;
    paste.alpha = grind / 3;
    pestle.x = 14 + (grind % 2 ? -12 : 8);
    pestle.rotation = grind % 2 ? -14 : 8;
  };
}

// Architectural elevation study of the eight-pillared Xu Guo stone arch.
export function archStudyBoard(node, label, parent) {
  const root = node(parent, 200, 364);
  const base = root.graphics;
  base.beginFill(0xfaf3e0).drawRect(-149, -98, 298, 196).endFill();
  base.lineStyle(0.7, GOLD, 0.72).drawRect(-149, -98, 298, 196).lineStyle(0);

  // Base outline of the arch silhouette
  const sketch = node(root);
  const sg = sketch.graphics;
  line(sg, INK, 1.3, 0.5, -120, 74, 120, 74);
  for (const x of [-86, -40, 40, 86]) {
    line(sg, INK, 2.2, 0.52, x, 72, x, -26);
    line(sg, INK, 1.2, 0.32, x + (x < 0 ? 12 : -12), 64, x + (x < 0 ? 12 : -12), -18);
  }
  roof(sg, 0, -48, 84, 15, INK);
  roof(sg, -64, -22, 36, 10, INK);
  roof(sg, 64, -22, 36, 10, INK);
  sg.lineStyle(1.1, INK, 0.55).drawRect(-38, -42, 76, 20).lineStyle(0);
  label(sketch, '许 国 石 坊', 0, -32, 12, INK);

  // Highlight layer 1: Eight-pillar four-sided court plan
  const pillarsLayer = node(root);
  const pg = pillarsLayer.graphics;
  for (const x of [-86, -40, 40, 86]) {
    line(pg, BLUE, 3, 0.88, x, 72, x, -26);
    const backX = x * 0.82;
    line(pg, BLUE, 1.8, 0.68, backX, 60, backX, -18);
    line(pg, BLUE, 1.2, 0.62, x, 68, backX, 58);
  }
  line(pg, BLUE, 1.5, 0.72, -86, 68, 86, 68);
  line(pg, BLUE, 1.3, 0.58, -70, 58, 70, 58);
  label(pillarsLayer, '四面八柱成井', 0, 84, 11.5, BLUE, false);

  // Highlight layer 2: Paired birds frieze and curled-mane lions
  const carvingLayer = node(root);
  const cg = carvingLayer.graphics;
  cg.lineStyle(1.4, VERMILION, 0.9).drawRect(-36, -18, 72, 14).lineStyle(0);
  for (const side of [-1, 1]) {
    oval(cg, side * 12, -11, 7, 3.5, VERMILION, 0.82);
    line(cg, VERMILION, 1.2, 0.9, side * 5, -11, side * 19, -14);
  }
  oval(cg, 0, -11, 3.2, 3.2, GOLD, 0.95);
  for (const x of [-86, -40, 40, 86]) {
    oval(cg, x, 67, 6.5, 5.2, VERMILION, 0.86);
    oval(cg, x, 61, 4.5, 4.2, VERMILION, 0.9);
  }

  return (step) => {
    pillarsLayer.visible = step >= 1;
    carvingLayer.visible = step >= 2;
  };
}

// Thread-bound Nankong manuscript leaf with three missing two-character slips.
export function manuscriptBoard(node, label, parent) {
  const root = node(parent, 200, 364);
  const g = root.graphics;
  g.beginFill(0xfaf1dc).drawRect(-149, -98, 298, 196).endFill();
  g.lineStyle(0.9, RED, 0.58).drawRect(-137, -86, 274, 172).lineStyle(0);
  g.lineStyle(0.5, RED, 0.42).drawRect(-133, -82, 266, 164).lineStyle(0);
  for (const y of [-28, 28]) line(g, RED, 0.5, 0.35, -133, y, 133, y);

  const rows = [
    ['信安湖畔，', '成桥，水影入怀。', '落墨', -54],
    ['徽州坊间，', '分色，石坊生辉。', '饾版', 0],
    ['南孔灯下，', '满庭，旧卷归真。', '银杏', 54],
  ].map(([prefix, suffix, answer, y]) => {
    label(root, prefix, -118, y, 14.5, INK, true, 'left');
    const slot = node(root, -24, y);
    const activeBox = node(slot);
    activeBox.graphics.beginFill(0xfffdf5).drawRoundRect(-24, -13, 48, 26, 4).endFill();
    activeBox.graphics.lineStyle(1.3, RED, 0.88).drawRoundRect(-24, -13, 48, 26, 4).lineStyle(0);
    const blankBox = node(slot);
    blankBox.graphics.lineStyle(0.9, GOLD, 0.72).drawRoundRect(-24, -13, 48, 26, 4).lineStyle(0);
    const filledSlip = node(slot);
    filledSlip.graphics.beginFill(0xf3e2bd).drawRoundRect(-24, -13, 48, 26, 4).endFill();
    filledSlip.graphics.lineStyle(1, GOLD, 0.9).drawRoundRect(-24, -13, 48, 26, 4).lineStyle(0);
    label(filledSlip, answer, 0, 0, 15, RED, true);
    label(root, suffix, 6, y, 14.5, INK, true, 'left');
    return { activeBox, blankBox, filledSlip };
  });

  return (step) => {
    rows.forEach((row, i) => {
      row.filledSlip.visible = i < step;
      row.activeBox.visible = i === step;
      row.blankBox.visible = i > step;
    });
  };
}
