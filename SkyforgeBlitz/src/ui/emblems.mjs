// The crest and lettering are painted once per language, then used as one Egret texture.
import { Bitmap } from '@egret/engine';
import { getLanguage, t } from '../i18n.mjs';

const crests = new WeakMap();

async function makeCrest(game) {
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1000, 398)
    : Object.assign(document.createElement('canvas'), { width: 1000, height: 398 });
  const c = canvas.getContext('2d');
  c.scale(2, 2);
  c.translate(250, 0);
  c.lineJoin = 'round';
  const gradient = (top, bottom, ...colors) => {
    const brush = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((v, i) => brush.addColorStop(i / (colors.length - 1), v));
    return brush;
  };
  const brass = gradient(12, 74, '#fff8b0', '#ffc13e', '#c8651d');
  const navy = '#22203e';
  function plate(path, fill, rim = navy, width = 4) {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.strokeStyle = rim;
    c.lineWidth = width;
    c.stroke(p);
    c.fill(p);
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, i * 14);
      c.scale(1 - i * 0.16, 1);
      plate('M20 34 L158 14 Q141 38 116 40 L21 49Z', brass);
      plate('M35 32 L152 16 L135 22Z', '#fffac6', '#fffac6', 1);
      c.restore();
    }
    c.restore();
  }
  plate('M0 4 L44 36 L24 81 H-24 L-44 36Z', brass);
  plate('M0 13 L32 37 L0 73 L-32 37Z', navy);
  plate('M0 19 L24 38 L0 63 L-24 38Z', '#12bbd4', '#fff4b0', 3);
  plate('M0 19 L24 38 L0 44Z', '#58fffc', '#58fffc', 1);
  plate('M-24 38 L0 44 L0 63Z', '#2667bc', '#2667bc', 1);
  plate('M-6 22 L-3 32 L6 34 L-3 36 L-6 47 L-9 36 L-18 34 L-9 32Z', '#fff', '#fff', 1);

  c.textAlign = 'center';
  const en = getLanguage() === 'en';
  c.save();
  c.translate(0, 133);
  c.transform(1, -0.04, -0.12, 1, 0, 0);
  c.font = '900 '+(en ? 75 : 94)+'px "Arial Black", "Microsoft YaHei UI", "PingFang SC", sans-serif';
  const logo = t('logo');
  c.scale(421 / c.measureText(logo).width, 1);
  for (const [y, ink, weight] of [[10, navy, 17], [3, navy, 17], [6, '#b45326', 8], [1, '#ffb43b', 7], [0, '#612842', 4]]) {
    c.lineWidth = weight;
    c.strokeStyle = ink;
    c.strokeText(logo, 0, y);
  }
  c.fillStyle = gradient(-75, 2, '#fffef7', '#fff6c7', '#ffd252', '#ff9834');
  c.fillText(logo, 0, 0);
  c.restore();

  plate('M-158 151 H158 L135 167 L146 179 H-146 L-135 167Z', navy);
  plate('M-109 150 H109 L100 188 H-100Z', gradient(150, 188, '#903852', '#532346'), '#fdc65d', 3);
  c.font = '900 21px "Arial Black", "Microsoft YaHei UI", sans-serif';
  c.fillStyle = '#fff3b4';
  c.fillText(t('edition'), 0, 176, 180);
  for (const x of [-117, 117]) {
    c.save();
    c.translate(x, 165);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#ffd877';
    c.fillRect(-4, -4, 8, 8);
    c.restore();
  }
  return game.textureFromCanvas(canvas);
}

export async function mountCrest(game, kit, cx, y, width) {
  if (!crests.has(game)) crests.set(game, new Map());
  const table = crests.get(game);
  const lang = getLanguage();
  if (!table.has(lang)) table.set(lang, makeCrest(game));
  const logo = game.stage.addChild(new Bitmap(await table.get(lang)));
  logo.scaleX = logo.scaleY = width / 1000;
  logo.x = cx - width / 2;
  logo.y = y;
  kit.own({ dispose() { logo.parent?.removeChild(logo); logo.dispose(); } });
}

// Small cast-metal reliefs use local coordinates around their center.
export function seal(g, kind, x, y, s, color, inset) {
  const poly = (ink, ...pts) => {
    g.beginFill(ink).moveTo(x + s * pts[0], y + s * pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(x + s * pts[i], y + s * pts[i + 1]);
    g.lineTo(x + s * pts[0], y + s * pts[1]).endFill();
  };
  const dot = (ink, a, b, r) => g.beginFill(ink).drawCircle(x + s * a, y + s * b, s * r).endFill();
  if (kind === 'plus1' || kind === 'plus2') {
    const bullets = kind === 'plus1' ? [-7,7] : [-13,0,13];
    for (const p of bullets) {
      poly(color,p-5,11,p-5,-8,p,-18,p+5,-8,p+5,11);
      poly(color,p-5,14,p+5,14,p+5,18,p-5,18);
    }
  } else if (kind === 'trident') {
    poly(color, -4,18,-4,8,-16,1,-18,-15,-11,-10,-10,-3,-3,1,-3,-10,
      -7,-10,0,-20,7,-10,3,-10,3,1,10,-3,11,-10,18,-15,16,1,4,8,4,18);
  } else if (kind === 'overcharge') {
    poly(color, 4,-19,15,-19,4,-4,15,-4,-7,20,-4,4,-16,4);
  } else if (kind === 'blink') {
    for (const p of [-12,5]) poly(color, p-5,-15,p+10,0,p-5,15,p+4,15,p+18,0,p+4,-15);
  } else if (kind === 'shield') {
    poly(color, 0,-18,16,-12,13,6,0,19,-13,6,-16,-12);
    poly(inset, 0,-11,0,11,8,3,10,-7);
  } else if (kind === 'heal') {
    poly(color,-6,-17,6,-17,6,-6,17,-6,17,6,6,6,6,17,-6,17,-6,6,-17,6,-17,-6,-6,-6);
  } else if (kind === 'pow') {
    poly(color,0,-22,6,-8,20,-12,12,0,20,12,6,8,0,22,-6,8,-20,12,-12,0,-20,-12,-6,-8);
    dot(inset,0,0,6);
  } else if (kind === 'campaign') {
    for (const dir of [-1, 1]) {
      poly(color, dir * 3, -7, dir * 27, -12, dir * 20, -2, dir * 7, 1);
      poly(color, dir * 6, 4, dir * 18, 1, dir * 13, 8, dir * 5, 10);
    }
    poly(inset, 0,-20, 11,0, 0,20, -11,0);
    poly(color, 0,-16, 8,0, 0,16, -8,0);
    poly(inset, 0,-7, 3,0, 0,7, -3,0);
  } else if (kind === 'boss') {
    poly(color,-20,-17,-8,-9,0,-14,8,-9,20,-17,15,3,8,8,5,17,-5,17,-8,8,-15,3);
    for (const dir of [-1, 1]) poly(inset,dir*2,4,dir*4,0,dir*13,-4,dir*9,3);
  } else if (kind === 'skirmish') {
    for (const d of [-1, 1]) {
      poly(color, d*18,-18, d*16,-8, -d*13,18, -d*18,13, d*8,-16);
      poly(color,-d*20,4,-d*16,0,0,16,-d*4,20);
    }
  } else if (kind === 'hotseat') {
    for (const dir of [-1,1]) {
      dot(color,dir*10,-7,7);
      poly(color,dir*2,14,dir*2,6,dir*6,2,dir*14,2,dir*19,6,dir*19,14);
    }
  } else {
    for (const r of [18,14,10,6,3]) dot(r === 6 || r === 14 ? inset : color,0,0,r);
  }
}

const shieldRim = [
  {offset:0, color:0x164861}, {offset:.78, color:0x081730},
  {offset:.78, color:0x98faff}, {offset:1, color:0x259ab9}
];

// A hard inner rim separates the split shield from bright terrain at small sizes.
export function shieldBadge(g, x, y, radius, color, ink) {
  const smoothing = g.smoothing;
  g.smoothing = .5;
  g.beginRadialGradientFill(x, y, radius, shieldRim).drawCircle(x, y, radius).endFill();
  seal(g, 'shield', x, y, radius * .034, color, ink);
  g.smoothing = smoothing;
}
