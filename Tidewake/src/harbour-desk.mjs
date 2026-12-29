import { gold, ivory, mist } from './ink.mjs';
import { finalOpen } from './sim/legacy.mjs';
import { nextGoal } from './sim/training.mjs';
import { storyLine } from './sim/tales.mjs';
import { vesselName } from './sim/overseas.mjs';
import { words } from './i18n.mjs';

// A rhumb chart drawn under the title. Only its geometry is cached. The
// crew, cargo, destination and chapter always come from this captain's log.
function rhumbs(g, w, h) {
  const x = w * 0.39, y = h * 0.31, r = Math.min(w * 0.38, h * 0.27);
  g.lineStyle(0.9, gold, 0.19);
  for (const s of [0.52, 0.86, 0.91, 1]) g.drawCircle(x, y, s * r);
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36;
    const point = k => [x + Math.sin(a)*k*r, y + Math.cos(a)*k*r];
    g.lineStyle(i % 9 ? 0.85 : 1.1, gold, 0.17).moveTo(...point(0.91)).lineTo(...point(i % 3 ? 0.94 : 0.99));
    if (i % 3 === 0) g.lineStyle(0.8, gold, 0.067).moveTo(...point(0.06)).lineTo(...point(1.32));
  }
}
function rail(g, w, h, cols, rows) {
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:0x17383a,alpha:0.97},{offset:1,color:0x091b24,alpha:0.99},
  ]).drawRect(0,0,w,h).endFill();
  g.lineStyle(1.5, gold, 0.77).moveTo(0,0).lineTo(w,0);
  g.lineStyle(0.7, gold, 0.43).moveTo(0,4).lineTo(w,4);
  for (let j = 0; j < rows; ++j) {
    const y = (j + 0.5) * h/rows;
    if (j) g.lineStyle(0.8,gold,0.24).moveTo(6,h/rows).lineTo(w-6,h/rows);
    for (let i = 1; i < cols; i++) {
      const x = w * i / cols;
      g.lineStyle(0.9,gold,0.31).moveTo(x,y-18).lineTo(x,y+18);
      g.lineStyle(0).beginFill(0xdda956).moveTo(x,y-4).lineTo(x+2,y).lineTo(x,y+4).lineTo(x-2,y).endFill();
    }
  }
}
function stamp(g,w,h) {
  g.beginFill(0xa43120).drawRect(0,0,w,h).endFill();
  g.lineStyle(1.1,0xffd591,0.86).drawRect(2,2,w-4,h-4);
}
export function harbourDesk(ui, a, screen) {
  const c = a.c, w = words(c.lang), zh = c.lang === 'zh';
  const L = (cn,en) => zh ? cn : en;
  const { text:T, button:K, ornament:O, block:B } = ui;
  const s = screen.safe ?? screen, { width:W, height:H } = s, X = s.x || 0, Y = s.y || 0;
  const wide = W >= 660 && W >= H * 1.12;
  const hit = Math.max(44,Math.ceil(44/(screen.scale||1)));
  const small = Math.max(14,Math.ceil(12/(screen.scale||1)));
  const rows = wide ? 1 : 2, cols = wide ? 7 : 4;
  const height = Math.max(hit,wide ? 75 : 65);
  const bottom = Y+H-rows*height;
  const go = page => () => a.go(page);
  const button = (id, label, x, y, width, h, run, style, size) => K(id,label,x,y,width,h,run,style,'',size);
  const left = X + (wide ? Math.max(30, W * 0.042) : 18);
  const len = wide ? Math.min(W*0.395,Math.max(372,hit*5.7)) : W-36;
  const h1 = Math.max(hit,wide?60:54), h2 = Math.max(hit,46);
  const actionY = bottom - h1 - h2 - (wide ? 30 : 16);
  const book = c.tales.ending
    ? L('卷二   四海归帆','BOOK II     The homecoming')
    : L('卷一   双灯疑云','BOOK I     The twin lights');
  const info = vesselName(c,c.line[0],w.ships) + '    ·    ' + c.gold + L(' 银',' silver');
  const hText = Math.max(small+9,25);
  const chapterY = actionY - hText*3 - 19;
  const titleSpace = wide ? Math.max(0,chapterY-Y-13) : 120;
  const logoH = Math.min(len/3, titleSpace*0.78);
  const logoY = wide ? Y + titleSpace*0.48 - logoH/2 : Y+hit+10;
  if (wide) {
    B(0,0,left+len*1.42,screen.height,'wash',0);
    O('rhumbs',X,Y,len*1.25,Math.min(H*0.8,465),rhumbs);
  } else {
    B(0,chapterY-92,screen.width,screen.height-chapterY+92,'fade',0);
    O('skylight',0,0,screen.width,logoY+logoH+38,(g,width,h) => {
      g.beginLinearGradientFill(0,0,0,h,[{offset:0,color:0x0a202d,alpha:0.9},
        {offset:0.68,color:0x10242f,alpha:0.74},{offset:1,color:0x142332,alpha:0}])
        .drawRect(0,0,width,h).endFill();
    });
  }
  const logoWidth = Math.min(logoH*3,len-27);
  const lx = left+(wide?0:(len-logoWidth-25)/2);
  if (!zh || !ui.masthead(lx,logoY,logoWidth,logoH)) {
    T(L('航海世家','House of Sails'),lx,logoY,logoWidth,logoH,Math.min(64,logoH*0.69),ivory,0,true);
  }
  const sh = Math.min(48, logoH*0.62), sealX = lx+logoWidth+3, sy = logoY+(logoH-sh)*0.62;
  if (zh && sh>=30) {
    O('seal',sealX,sy,22,sh,stamp);
    T('海',sealX+2,sy+2,18,sh/2-2,15,ivory,0.5,true);
    T('印',sealX+2,sy+sh/2,18,sh/2-2,15,ivory,0.5,true);
  }
  const chapterWidth = Math.min(len*0.72,Math.max(148,small*8.5));
  T(book,left,chapterY,chapterWidth,hText,Math.max(18,small),gold,0,true);
  B(left+chapterWidth,chapterY+hText/2,len-chapterWidth-2,1,0xbb9456,0);
  T(storyLine(c,c.lang),left,chapterY+hText,len,hText,Math.max(16,small),ivory);
  T(w.ports[c.port]+'    /    '+info,left,chapterY+hText*2+3,len,hText,small,mist,0,true);
  const half = (len-10)/2, font = Math.max(17,small);
  button('roam',L('自由远航','Open sea'),left,actionY,half,h1,a.roam,21,Math.max(20,small));
  button('chart',L('展开海图','Set course'),left+half+10,actionY,half,h1,go('chart'),22,Math.max(19,small));
  button('globe',L('环球志','World atlas'),left,actionY+h1+5,half,h2,go('globe'),23,font);
  button('legacy',finalOpen(c)?L('决战黑帆','Black Sail'):L('四岛远征','Expedition'),
    left+half+10,actionY+h1+5,half,h2,go('legacy'),23,font);

  const available = c.xp.findIndex((xp, i) => xp>=0 && nextGoal(c,i)?.ready);
  const plan = a.portPlan;
  const outfit = plan == null ? L('改装与驻舱','Outfit')
    : plan === 1 ? L('改装·重炮','Fit guns') : L('改装·新图','New plan');
  const nav = [
    ['portL', L('贸易行','Market'),go('market')],
    ['portR', L('船坞','Shipyard'),go('yard')],
    ['logR', outfit, () => {
      if (plan != null) a.mod = plan;
      a.go('fit');
    }],
    ['logL', (available < 0 ? L('船员志','Crew') : w.names[available] + L(' · 修习 ↑',' ↑')),() => {
      if (available >= 0) a.person = available;
      a.go('crew');
    }],
    ['captains',c.legacy.signed ? L('船长 ','Capt. ')+w.names[c.legacy.captain] : L('选择船长','Captain'),go('captains')],
    ['fleets',L('海上势力','Fleets'),go('fleets')],
    ['journal',L('航海志','Logbook'),go('journal')],
  ];
  if (!wide) nav.push(['lookout',L('观港','Harbour'),go('lookout')]);
  B(0,bottom,screen.width,screen.height-bottom,0x0b2029,0);
  O('dock-'+cols,X,bottom,W,height*rows,(g,width,h)=>rail(g,width,h,cols,rows));
  nav.forEach(([id,label,fn],i) => button(id,label,X+i%cols*(W/cols)+1,bottom+Math.floor(i/cols)*height,
    W/cols-2,height,fn,24,Math.max(small,wide?16:14)));
  const right = X+W-14;
  const tab = Math.max(hit,60);
  const tabY = Y+10;
  const raid = Math.min(right-X-2*tab-18, Math.max(hit,zh?119:136));
  button('strait',L('黄昏海峡','Dusk Strait'),right-2*tab-12-raid,tabY,raid,hit,go('briefing'),22,small);
  button('locale',zh?'EN':'中文',right-2*tab-6,tabY,tab,hit,()=>{c.lang=zh?'en':'zh';a.save()},25,small);
  button('sound',c.sound?L('有声','Sound'):L('静音','Muted'),right-tab,tabY,tab,hit,a.toggleSound,25,small);
  if (wide) {
    const observe = Math.max(104,1.48*hit);
    button('lookout',L('观港','Harbour'),right-observe,bottom-hit-12,observe,hit,go('lookout'),25,small);
  }
}
