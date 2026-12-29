// Stroked emblems in the same 24-unit grid as the chart rose. These are
// drawn into cached Egret button faces, never per frame or into the DOM.
const marks = {
  fleets: 'shield',
  roam: 'sail',
  chart: 'map',
  globe: 'globe',
  legacy: 'rose',
  portL: 'cargo',
  portR: 'anchor',
  logL: 'crew',
  logR: 'helm',
  journal: 'book',
  captains: 'star',
  lookout: 'eye',
  signals: 'eye',
  course: 'map',
  pilot: 'rose',
  anchor: 'anchor',
  survey: 'rose',
  worldChart: 'globe',
  load: 'cargo',
  sailcloth: 'sail',
  rig: 'sail',
  build: 'anchor',
  resumeCourse: 'sail',
  resume: 'sail',
  redirect: 'map',
  dispatch: 'map',
  grapple: 'anchor',
  dock: 'anchor',
  depart: 'sail',
  castOff: 'rose',
  close: 'back',
  backCrew: 'back',
  hire: 'crew',
  inspect: 'eye',
  records: 'book',
  guard: 'shield',
  attack: 'sword',
  dodge: 'wind',
  trim: 'wind',
  switch: 'sail',
};
export function markFor(id, w, h, style) {
  if (style >= 11 && style <= 15) return '';
  if (style === 4 || h < 36 || w < (style === 24 && h >= 61 ? 55 : style >= 21 ? 88 : 116)) return '';
  if (/^route[012]$/.test(id)) return ['cargo', 'rose', 'sword'][+id.at(-1)];
  return marks[id] ?? '';
}
export function emblem(g, key, x, y, size, color) {
  const k = size / 24;
  const point = (a, b) => [x + k * a, y + k * b];
  function path(...pts) {
    g.moveTo(...point(pts[0], pts[1]));
    for (let i = 2; i < pts.length; i += 2) g.lineTo(...point(pts[i], pts[i + 1]));
  }
  const ring = (r) => g.drawCircle(x, y, r * k);
  g.lineStyle(Math.max(1.2, 1.45 * k), color, 1);
  switch (key) {
    case 'sail':
      path(-10, 4, 10, 4, 6, 9, -6, 9, -10, 4);
      path(-1, 3, -1, -11, 8, 1, 2, 1);
      path(-4, -6, -10, 1, -4, 1, -4, -6);
      break;
    case 'map':
      path(-10, -7, -3, -10, 3, -7, 10, -10, 10, 7, 3, 10, -3, 7, -10, 10, -10, -7);
      path(-3, -10, -3, 7);
      path(3, -7, 3, 10);
      break;
    case 'globe':
      ring(10);
      path(-10, 0, 10, 0);
      path(-8, -5, 8, -5);
      path(-8, 5, 8, 5);
      for (const d of [-1, 1]) path(0, -10, 4 * d, -5, 5 * d, 0, 4 * d, 5, 0, 10);
      break;
    case 'rose':
      ring(9);
      path(-11, 0, -7, 0);
      path(7, 0, 11, 0);
      path(0, -12, 0, -7);
      path(0, 7, 0, 12);
      path(-5, 6, -2, -2, 5, -6, 2, 2, -5, 6, 5, -6);
      break;
    case 'star':
      path(0, -11, 3, -3, 11, 0, 3, 3, 0, 11, -3, 3, -11, 0, -3, -3, 0, -11);
      break;
    case 'cargo':
      path(-10, -6, 0, -11, 10, -6, 10, 5, 0, 11, -10, 5, -10, -6, 0, 0, 10, -6);
      path(0, 0, 0, 11);
      path(-5, -8, 5, -3, 5, 2);
      break;
    case 'anchor':
      g.drawCircle(x, y - 8 * k, 2.6 * k);
      path(0, -5, 0, 10);
      path(-6, -3, 6, -3);
      path(-10, 1, -7, 7, 0, 10, 7, 7, 10, 1);
      path(-10, 1, -5, 3);
      path(10, 1, 5, 3);
      break;
    case 'crew':
      g.drawCircle(x, y - 5 * k, 4 * k);
      path(-8, 9, -7, 4, -3, 1, 3, 1, 7, 4, 8, 9, -8, 9);
      path(7, -7, 9, -5, 9, -3, 7, -1);
      path(9, 2, 11, 6);
      break;
    case 'helm':
      ring(8);
      ring(3);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4;
        const c = Math.cos(a),
          s = Math.sin(a);
        path(3 * c, 3 * s, 12 * c, 12 * s);
      }
      break;
    case 'eye':
      ring(4);
      path(-11, 0, -5, -5, 0, -6, 5, -5, 11, 0, 5, 5, 0, 6, -5, 5, -11, 0);
      break;
    case 'book':
      path(-10, -9, -4, -9, 0, -6, 4, -9, 10, -9, 10, 7, 4, 7, 0, 10, -4, 7, -10, 7, -10, -9);
      path(0, -6, 0, 10);
      break;
    case 'back':
      path(-9, 0, 9, 0);
      path(-2, -7, -9, 0, -2, 7);
      break;
    case 'shield':
      path(0, -10, 9, -7, 8, 3, 0, 10, -8, 3, -9, -7, 0, -10);
      path(0, -6, 0, 6);
      break;
    case 'sword':
      path(-6, 3, 5, -9, 10, -10, 9, -5, -3, 6);
      path(-9, 0, 0, 9);
      path(-5, 5, -10, 10);
      break;
    case 'wind':
      path(-10, -4, 0, -4, 2, -7, 0, -9, -3, -8);
      path(-8, 0, 8, 0, 10, -3, 8, -5, 6, -4);
      path(-10, 4, 4, 4, 6, 7, 4, 9, 1, 8);
      break;
  }
  g.lineStyle(0);
}

const brass = 0xe1b574, rice = 0xffefd1, ink = 0x222c2b;
function path(g, coords) {
  g.moveTo(coords[0], coords[1]);
  for (let n = 2; n < coords.length; n += 2) g.lineTo(coords[n], coords[n + 1]);
  return g;
}
function board(g, w, h, at, cut) {
  const r = w - at, b = h - at, q = cut + at;
  return path(g, [q,at, r-cut,at, r,q, r,b-cut, r-cut,b, q,b, at,b-cut, at,q, q,at]);
}
function enamel(g, w, h, colors, alpha, edge, cut) {
  g.lineStyle(1, edge, 0.82).beginLinearGradientFill(0, 0, 0, h,
    colors.map((color, i) => ({ offset: i / (colors.length - 1), color, alpha })));
  board(g, w, h, 0.7, cut).endFill().lineStyle(0);
}

export function mount(g, w, h) {
  const full = h >= 162 && w >= 228;
  if (!full) {
    enamel(g, w, h, [0x183637, 0x102530], 0.94, 0x987f59, Math.min(5, h / 4));
    return;
  }
  // Brass book corners and a thread-bound spine.
  enamel(g, w, h, [0x133739, 0x102730, 0x101f27], 0.986, 0x62462b, 10);
  g.lineStyle(1.3, brass, 0.88);
  board(g, w, h, 3, 9);
  g.lineStyle(0.8, brass, 0.45);
  board(g, w, h, 6, 8);
  for (const xx of [1,-1]) {
    for (const yy of [1,-1]) {
      const x = xx > 0 ? 0 : w, y = yy > 0 ? 0 : h;
      const corner = (...a) => path(g, a.map((v, i) => i % 2 ? y + yy*v : x + xx*v));
      g.lineStyle(1.5, brass, 0.86);
      corner(7,42, 7,18, 17,18, 17,11, 11,11, 11,16);
      corner(18,17, 18,7, 45,7);
      g.lineStyle(0).beginFill(brass,0.9).drawCircle(x+xx*11,y+yy*26,1.7).endFill();
    }
  }
  for (let y = 58; y < h - 49; y += 26) {
    g.lineStyle(1.1, 0xe3bc82, 0.5).moveTo(4,y).lineTo(10,y+2).moveTo(4,y+4).lineTo(10,y+6);
  }
  g.lineStyle(0);
}

export function lettering(text, name, x, y, w, h, size, style, mark) {
  const color = style === 13 ? 0x786d58 : [11,15,22].includes(style) ? ink : style === 23 ? 0xffe0a5 : rice;
  const top = style === 24 && h >= 61 && mark;
  const shift = mark && !top ? Math.min(46, w * 0.28) : 0;
  const dy = top ? h * 0.49 : 0;
  text(name, x + 5 + shift, y + dy, w - 10 - shift, h - dy - (top ? 4 : 0), size, color, 0.5, style !== 13);
}

// Inlaid brass keepsakes on the rail. Give each destination its own silhouette.
function keepsake(g, id, x, y, size) {
  const k = size / 24, shadow = 0x10282b, gilt = 0xf0bf73, clay = 0xc9633d, pale = 0xfce5ac, celadon = 0x83c6b3;
  const trace = (points) => path(g, points.map((v,i) => (i%2 ? y : x) + k*v));
  const fill = (tone,...p) => {
    g.lineStyle(0).beginFill(tone);
    trace([...p,p[0],p[1]]).endFill();
  };
  const line = (tone,...p) => {
    g.lineStyle(Math.max(0.9,k),tone); trace(p); g.lineStyle(0);
  };
  const disc = (tone,u,v,r) => g.lineStyle(0).beginFill(tone).drawCircle(x+k*u,y+k*v,k*r).endFill();
  if (id === 'portL') {
    fill(celadon,-8,-9,0,-9,-1,-5,3,-1,4,4,1,9,-8,9,-11,5,-11,0,-7,-5);
    line(pale,-9,-10,1,-10); line(gilt,-9,10,1,10);
    line(shadow,-9,-1,-6,0,-4,-2,-1,0,1,-1);
    disc(gilt,6,5,5.6); disc(shadow,6,5,4.5); disc(gilt,6,5,3.7);
    fill(shadow,4.6,3.6,7.4,3.6,7.4,6.4,4.6,6.4);
  } else if (id === 'portR') {
    disc(gilt,0,-8,3.7); disc(shadow,0,-8,2);
    fill(pale,-1.3,-5,1.3,-5,1.3,10,-1.3,10);
    fill(gilt,-7,-4,7,-4,7,-2,-7,-2);
    for (const d of [-1,1])
      fill(gilt,0,11,d*7,8,d*10,4,d*12,5,d*10,-1,d*5,2,d*8,3,d*5,6,0,8);
    line(celadon,-5,-3,3,0,-3,3,3,6);
  } else if (id === 'logR') {
    disc(gilt,0,0,8.8); disc(shadow,0,0,6.8);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a);
      line(pale,0,0,u*11,v*11); disc(gilt,u*11,v*11,1.1);
    }
    disc(clay,0,0,3.7); disc(pale,0,0,2);
  } else if (id === 'logL' || id === 'captains') {
    if (id === 'logL') {
      for (const d of [-1,1]) {
        disc(celadon,d*7,-2,3); fill(celadon,d*7,2,d*11,4,d*12,8,d*8,8,d*5,3);
      }
    } else {
      fill(clay,-3,-7,-2,-11,3,-11,5,-7);
      line(gilt,-4,-8,-9,-7,-10,-5); line(gilt,4,-8,9,-7,10,-5);
    }
    disc(pale,0,-3,4.6);
    fill(id==='logL'?clay:gilt,-6,-4,-4,-8,4,-8,6,-4);
    fill(gilt,-8,10,-6,4,-3,2,0,5,3,2,6,4,8,10);
    line(shadow,-3,3,1,7);line(shadow,3,3,-2,10);
    if(id === 'captains') fill(clay,-5,9,-4,6,0,9,4,6,5,9);
  } else if (id === 'fleets') {
    for(const [u,v,t] of [[1,-6,celadon],[-8,-9,clay]]){
      line(gilt,u,v,u,9);disc(pale,u,v-1,1.2);
      fill(t,u+1,v,u+6,v+2,u+11,v+1,u+8,v+5,u+11,v+9,u+6,v+10,u+1,v+8);
      line(pale,u+2,v+2,u+6,v+3);
    }
    line(gilt,-10,10,8,10);
  } else if (id === 'journal') {
    fill(gilt,-9,-9,8,-11,8,8,-9,11);
    fill(celadon,-7,-8,7,-10,7,6,-7,8);
    fill(shadow,-5,-7,6,-8,6,5,-5,7);
    fill(pale,-3,-6,3,-7,3,0,-3,1);
    line(shadow,-10,-4,-6,-4);line(shadow,-10,3,-6,3);
    fill(clay,1,6,5,5,5,12,3,10,1,12);
  } else emblem(g,'eye',x,y,size,pale);
}

export function plate(g, id, w, h, style, focus, mark, round) {
  const hot = style === 1 || style === 22;
  const scarlet = style === 3 || style === 12 || style === 21;
  const muted = style === 5 || style === 13;
  const quiet = style === 23 || style === 24 || style === 15;
  const paper = style === 11 || style === 13;
  const teal = style === 2 || style === 14;
  const tone = hot || paper || style === 15 ? 0x68431f : muted ? 0x758e8b : 0xf4cd8d;
  const colors = hot ? [0xfbe3b0,0xecc286,0xd4a260]
    : paper ? (muted ? [0xdecfae,0xd7c49d] : [0xffedc2,0xe5ce98])
    : scarlet ? [0xc7452b,0xa73320,0x78241a]
    : teal ? [0x2c605a,0x194448,0x122e33]
    : [0x19333b,0x112b33,0x0d222a];
  if (quiet) {
    g.beginFill(style === 15 ? 0x5c3825 : brass, focus ? 0.18 : 0.002).drawRect(0,0,w,h).endFill();
    if (style === 23) {
      g.lineStyle(0.9,brass,0.52).moveTo(6,h-2).lineTo(w-6,h-2);
      g.lineStyle(0).beginFill(brass,0.9).drawCircle(w-5,h-2,1.65).endFill();
    }
  } else if (round) {
    const r = w / 2;
    g.lineStyle(2,brass,0.87).beginFill(0x0c2227,0.92).drawCircle(r,r,r-1.2).endFill();
    g.lineStyle(1,brass,0.66).drawCircle(r,r,r-4.6);
    for (let i=0;i<16;i++) {
      const s = Math.sin(i*Math.PI/8), c = Math.cos(i*Math.PI/8);
      g.moveTo(r+(r-5)*c,r+(r-5)*s).lineTo(r+(r-7)*c,r+(r-7)*s);
    }
  } else {
    const cut = Math.min(h/4,style === 21 ? 10 : 6);
    enamel(g,w,h,colors,muted?0.76:0.967,paper?0x856639:muted?0x455557:hot||scarlet?0xffd893:0xb79863,cut);
    if (hot || scarlet || style === 25) {
      g.lineStyle(1,hot ? 0x81511c : 0xf9d297,0.69);
      board(g,w,h,3.8,cut-1.5);
    }
    if (style === 21 || style === 22) {
      for (const x of [10,w-10]) {
        const y = h/2;
        g.lineStyle(0).beginFill(tone,0.88);
        path(g,[x,y-5,x+2,y,x,y+5,x-2,y,x,y-5]).endFill();
      }
    }
  }
  if (focus) {
    g.lineStyle(2,style===15?0x903626:0xfff1c8,1);
    if(round) g.drawCircle(w/2,h/2,w/2-2);
    else board(g,w,h,2,5);
  }
  if (mark) {
    const top = style === 24 && h >= 61;
    const x = top ? w/2 : style >= 11 ? Math.min(27, w*0.17) : w >= 136 ? 24 : 19;
    const y = top ? h*0.3 : h/2;
    const size = top ? Math.min(h*0.4,31) : style>=11 ? Math.min(28,h*0.52,w*0.22) : h>44?23:19;
    if (top) keepsake(g,id,x,y,Math.min(36,h*0.45));
    else emblem(g,mark,x,y,size,tone);
    if (!top && w >= 136 && style<11) g.lineStyle(1,tone,0.32).moveTo(44,h*0.25).lineTo(44,h*0.75);
  }
  if (/^route[012]$/.test(id) && teal) {
    g.lineStyle(2,0xade3c9).moveTo(w-23,h/2).lineTo(w-19,h/2+4).lineTo(w-11,h/2-5);
  }
  g.lineStyle(0);
}
