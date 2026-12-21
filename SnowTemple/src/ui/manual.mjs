// A page can offer fewer than three techniques late in a run. Screen order,
// digit shortcuts and the original indices in the offer always agree.
import { BOONS } from '../rules/boons.mjs';
import { INK, clamp, fontScript, rect } from './kit.mjs';
import { paintSeal, sealFinishes } from './manual-seals.mjs';

// Compact captions for the selection view. The satchel retains the full prose.
const captions = {
  fiveStars: ['寒星三道变五道', 'Fire 5 stars instead of 3'],
  piercing: ['寒星连穿数敌', 'Stars pierce multiple foes'],
  parryWine: ['弹反回一口酒，每 10 秒一次', 'Parry restores 1 sip\nonce every 10s'],
  parryBreath: ['弹反回满气力', 'Parry to refill stamina'],
  slipBreak: ['闪过来招后 3 秒内\n下一枪打断并重创', 'Within 3s of evading,\nyour next hit interrupts\nand deals heavy damage'],
  fireCut: ['第三击或蓄力劈生火圈', 'Third and charged sweeps\nleave a ring of fire'],
  denseRain: ['枪雨半径 −30%，落枪 +60%', 'Rain radius −30%\nSpears +60%'],
  ram: ['踏雪撞开并撞伤敌人', 'Snow Step hits foes\nand knocks them aside'],
  sharp: ['枪伤 +20%', 'Spear damage +20%'],
  keen: ['枪意增长 +50%', 'Resolve gain +50%']
};

export function manualLayout({ width, height }, count) {
  const rows = width < 560 && height > width * .8 || height > width * 1.15;
  const compact = height < 420;
  const gap = compact ? 6 : 12, pad = compact ? 8 : 16;
  const headerH = clamp(height * .2, 56, 108);
  const room = height - headerH - 2 * pad;
  const w = rows ? Math.min(width-2*pad,530) : Math.min((width-2*pad-gap*(count-1))/count,310);
  const h = rows ? Math.min((room-gap*(count-1))/count,183) : Math.min(room,350);
  const x = (width - (rows ? w : (w+gap)*count-gap))/2;
  const y = (height - headerH - (rows ? (h+gap)*count-gap : h))/2;
  const header = rect(pad,y,width-2*pad,headerH);
  const buttons = Array.from({length:count},(_,i) =>
    rect(x+(rows?0:i*(w+gap)),y+headerH+(rows?i*(h+gap):0),w,h));
  const d = rows ? Math.min(w*.34,h-26,146) : Math.min(w*.80,h*.54,185);
  const seal = rect(rows?8:(w-d)/2,rows?(h-d)/2-4:8,d,d);
  const number = clamp(d*.23,22,32);
  const key = rect(seal.x+(d-number)/2,seal.y+d*.93-number/2,number,number);
  const textX = rows ? seal.x+d+15 : 4;
  const textW = w-textX-4;
  const titleH = clamp(h*(rows ? .21 : .16),25,rows?37:44);
  const top = rows ? h*.20 : key.y+key.height+clamp(h*.025,2,10);
  const title = rect(textX,top,textW,titleH);
  const detailY = top+titleH+3;
  const detail = rect(textX,detailY,textW,Math.min(64,h-detailY-3));
  return { header,buttons,seal,key,title,detail,rows,compact };
}

function heading(ctx, k, {header,compact}, count) {
  const {width:w,height:h} = header, en = ctx.locale?.lang === 'en';
  const font = clamp(Math.floor(h*.43),22,42);
  const width = Math.min(w, en ? font*12.8 : font*4.5);
  const y = Math.round(h*.28), side = (w-width)/2, line = Math.min(side-9,106);
  if (line > 24) {
    const g = k.shape(header).graphics;
    g.smoothing = .65;
    for (const dir of [-1,1]) {
      const x = w/2 + dir*(width/2+6);
      g.beginLinearGradientFill(x,y,x+dir*line,y,[{offset:0,color:INK.gold},{offset:1,color:INK.gold,alpha:0}])
        .drawRect(dir>0?x:x-line,y-1,line,2).endFill();
      g.beginFill(INK.gold).moveTo(x-dir*6,y).lineTo(x+dir*9,y-4).lineTo(x+dir*6,y)
        .lineTo(x+dir*9,y+4).endFill();
    }
  }
  k.label(ctx.t('枪谱残页'),rect(header.x+side,header.y,width,h*.56),
    {size:font,min:18,wrap:false,weight:600,family:fontScript,color:INK.ivory,align:'center',role:'heading',strokeWidth:1});
  const cue = count===1 ? ctx.t('研习此招','Learn this technique') : ctx.t('择一而习','Choose one technique');
  k.label(cue,rect(header.x,header.y+h*.56,w,h*.32),
    {size:compact?15:18,min:12,color:INK.gold,align:'center',strokeWidth:1});
}

export function drawManual(ctx, k, entry, size) {
  const {options} = entry;
  const layout = manualLayout(size,options.length);
  const {buttons,seal,key,title,detail,rows,compact} = layout;
  const tones = sealFinishes(options);
  heading(ctx,k,layout,options.length);
  options.forEach((boon,index)=>{
    const name = ctx.t(BOONS[boon].name), tone = tones[index];
    const decorate = target=>{
      const cx = seal.x+seal.width/2, cy = seal.y+seal.height/2, radius = seal.width*.7;
      // The seal hides the centre. Feather only the glow seen around it.
      for (let j=0; j<10; j++) {
        target.graphics.beginFill(tone.light,.033).drawCircle(cx,cy,radius-j*seal.width*.025).endFill();
      }
      const ring = k.shape(seal,target), r = seal.width/2;
      ring.graphics.smoothing = .7;
      ring.graphics.lineStyle(2,INK.ivory).drawCircle(r,r,r+3).lineStyle(0);
      ring.graphics.beginFill(INK.ivory).moveTo(r-6,-7).lineTo(r+6,-7).lineTo(r,0).endFill();
      const emblem = k.shape(seal,target);
      k.medallion(emblem,boon,()=>paintSeal(emblem.graphics,boon,tone));
      const stamp = k.shape(key,target).graphics, half = key.width/2;
      stamp.smoothing = .65;
      stamp.lineStyle(1.4,INK.gold).beginFill(INK.red).drawCircle(half,half,half).endFill();
      const style = {container:target,role:null,align:'center'};
      k.label(String(index+1),key,{...style,size:Math.round(key.width*.65),weight:750,color:INK.ivory});
      const text = {...style,align:rows?'left':'center',strokeWidth:1};
      k.label(name,title,{...text,size:Math.round(title.height*.78),min:14,wrap:false,
        family:fontScript,weight:600,color:INK.ivory});
      k.label(ctx.t(...captions[boon]),detail,{...text,size:compact?16:18,min:12,wrap:false,weight:500,color:INK.snow});
      // The entire seal and caption are one release-inside action. Its native
      // interaction states only move the emblem and reveal the focus ring.
      return ({held,hovered,focus})=>{
        ring.visible = Boolean(held || hovered || focus);
        const d = seal.width*(held ? .92 : 1);
        emblem.scaleX = emblem.scaleY = d/120;
        emblem.x = seal.x+(seal.width-d)/2;
        emblem.y = seal.y+(seal.height-d)/2;
      };
    };
    const action = k.button({id:'pick-'+index,name,box:buttons[index],decorate,onActivate:()=>ctx.pick(index)});
    if (index===0) entry.primary = action.id;
  });
}
