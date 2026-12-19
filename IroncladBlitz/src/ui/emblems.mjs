// Hard enamel tank badge and stamped lettering, baked once per language for Egret.
import { Bitmap } from '@egret/engine';
import { getLanguage, t } from '../i18n.mjs';
const badges = new WeakMap();

async function bake(game) {
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1160, 316)
    : Object.assign(document.createElement('canvas'), { width: 1160, height: 316 });
  const c = canvas.getContext('2d');
  c.scale(2.5,2.5);
  c.lineJoin = 'round';
  const enamel = (a,b,...inks) => {
    const f = c.createLinearGradient(0,a,0,b);
    inks.forEach((v,i) => f.addColorStop(i/(inks.length-1), v));
    return f;
  };
  const steel = enamel(18,94,'#ffffff','#f5fdff','#c5dded','#89a6b9');
  const gold = enamel(10,105,'#fff6a3','#ffc22c','#ff850b');
  const ink = '#0d1723';
  function plate(path, fill, rim = ink, width = 4) {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.strokeStyle = rim;
    c.lineWidth = width;
    c.stroke(p);
    c.fill(p);
  }
  c.save();
  c.translate(58, 1);
  plate('M0 4L50 20L40 84L0 114L-40 84L-50 20Z',steel);
  plate('M0 11L43 25L34 81L0 106L-34 81L-43 25Z',ink);
  plate('M0 16L38 29L35 54L-35 54L-38 29Z',gold);
  plate('M-31 62L0 77L31 62L30 74L0 90L-30 74Z',gold);
  plate('M-26 80L0 93L26 80L0 101Z',steel);
  plate('M-25 56L-18 42H-9V33H9V42H18L25 56Z',ink);
  plate('M-5 40V16H5V40Z',steel);
  for (const dir of [-1,1]) {
    c.save();
    c.scale(dir,1);
    plate('M7 52L31 47L29 60L7 64Z',steel);
    plate('M14 55L28 52L26 56L14 59Z','#19ccec','#19ccec',1);
    c.restore();
  }
  c.restore();
  c.save();
  c.translate(119,82);
  c.transform(1,0,-0.12,1,0,0);
  const logo = t('logo');
  c.font = '900 81px "Impact", "Arial Black", "Microsoft YaHei UI", "PingFang SC", sans-serif';
  c.scale(323 / c.measureText(logo).width, 1);
  c.strokeStyle = ink;
  c.lineWidth = 6;
  c.strokeText(logo,0,4);
  c.strokeText(logo,0,0);
  c.fillStyle = '#527088';
  c.fillText(logo,0,4);
  c.fillStyle = enamel(-69,2,'#fff','#fff','#e1ecf2','#adbfcc','#effcff');
  c.fillText(logo,0,0);
  c.restore();
  c.fillStyle = gold;
  c.font = '900 22px "Arial Black","Microsoft YaHei UI",sans-serif';
  c.fillText(t('edition'),117,113,194);
  const end = 127 + Math.min(c.measureText(t('edition')).width,194);
  for (let i=end;i<=426;i+=17) {
    plate('M'+i+' 114l9 -18h12l-9 18Z',gold,ink,1);
  }
  return game.textureFromCanvas(canvas);
}

export async function mountBadge(game, root, kit, x, y, width) {
  if (!badges.has(game)) badges.set(game, new Map());
  const table = badges.get(game);
  const lang = getLanguage();
  if (!table.has(lang)) table.set(lang, bake(game));
  const logo = root.addChild(new Bitmap(await table.get(lang)));
  logo.scaleX = logo.scaleY = width / 1160;
  logo.x = x;
  logo.y = y;
  kit.own({ dispose() { logo.parent?.removeChild(logo); logo.dispose(); } });
}

export function cut(g,x,y,w,h,r=8) {
  return g.moveTo(x+r,y).lineTo(x+w,y).lineTo(x+w,y+h-r)
    .lineTo(x+w-r,y+h).lineTo(x,y+h).lineTo(x,y+r).lineTo(x+r,y);
}

export function stencil(g, key, x, y, ink) {
  const path = (...p) => {
    g.moveTo(x+p[0],y+p[1]);
    for(let i=2;i<p.length;i+=2) g.lineTo(x+p[i],y+p[i+1]);
  };
  g.lineStyle(2.5,ink);
  switch (key) {
    case 'modeBoss':
      path(-10,-9,-5,-5,0,-8,5,-5,10,-9,9,3,5,5,4,10,-4,10,-5,5,-9,3,-10,-9);
      for(const d of [-1,1]) path(6*d,-1,2*d,1);
      break;
    case 'modeCoop':
      for(const d of [-1,1]) {
        g.drawCircle(x+6*d,y-4,4);
        path(2*d,9,2*d,5,6*d,3,11*d,5,11*d,9);
      }
      break;
    case 'modeVersus':
      for(const d of [-1,1]) {
        path(d*9,-9,-d*10,10);
        path(-d*10,1,-d*1,10);
      }
      break;
    case 'modeEndless':
      path(0,0,-5,-5,-9,-5,-12,-2,-12,2,-9,5,-5,5,5,-5,9,-5,12,-2,12,2,9,5,5,5,0,0);
      break;
    case 'modeTrial':
      g.drawCircle(x,y,8);
      for(const d of [-1,1]) { path(0,4*d,0,12*d); path(4*d,0,12*d,0); }
      break;
    case 'settings':
      for(const pos of [-7,0,7]) {
        path(-10,pos,10,pos);
        const a=pos===0?-4:4;
        path(a,pos-3,a,pos+3);
      }
      break;
    case 'go':
      for(const pos of [-6,3]) path(pos-4,-9,pos+4,0,pos-4,9);
      break;
  }
  g.lineStyle(0);
}
