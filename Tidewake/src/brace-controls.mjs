import { preferredAngle, trimFactor } from './sim/trim.mjs';

// A brass clinometer. The pale pennant is the actual yard, the blue notch
// is its target. Both slide over one cached scale without rebuilding it.
const gold = 0xf0c47e, paper = 0xfff2dc, jade = 0x86efd6, warning = 0xff9b7d;
const angle = radians => Math.round(radians * 180 / Math.PI);
const sign = n => (n > 0 ? '+' : '') + n;
function ruler(g, w, h) {
  g.lineStyle(1, 0xcca268).beginFill(0x0c2630, 0.95).drawRoundRect(0,0,w,h,6,6).endFill();
  const y = h * 0.76;
  g.lineStyle(1,gold,0.68).moveTo(10,y).lineTo(w-10,y);
  for(let i=0;i<=12;i++){
    const x = 10 + (w-20)*i/12;
    g.moveTo(x,y-h*(i%3?0.05:0.11)).lineTo(x,y+h*0.095);
  }
}
function vane(g, w, h) {
  g.lineStyle(1,0x573826).beginFill(paper)
    .moveTo(0,0).lineTo(w,0).lineTo(w/2,h).lineTo(0,0).endFill();
}
// The other rail already uses Port and Stbd for the guns.
export function yardCaptions(zh, keys, hand = false) {
  const left = zh ? '左旋' : '‹Trim', right = zh ? '右旋' : 'Trim›';
  const mode = hand ? (zh ? '自动' : 'Auto') : (zh ? '锁角' : 'Lock');
  return keys ? [left + ' J', mode + ' K', right + ' L'] : [left, mode, right];
}

export function braceControls(ui, a, box) {
  const { left, bot, wide, k, rx, scale, xCenter } = box;
  const zh = a.c.lang === 'zh', v = a.v, ship = v.ships[v.active];
  const unit = Math.max(1, 1 / scale), key = Math.ceil(44 * unit);
  // The helm and both gun rails must remain usable even at the same time.
  const edge = wide ? xCenter - 166 - left : rx - left - 6;
  const width = Math.min(wide ? 224 * unit : Math.max(3*k+12,key*3+16),edge);
  const x = left;
  const y = bot - key - (2*k+28+8);
  const h = 35*unit, gap = Math.min(4, (width-key*3)/3);
  const side = Math.max(key,Math.min(width*0.265,(width-key-2*gap)/2));
  const mid = width-2*side-2*gap, hand = ship.trimManual;
  const target = preferredAngle(v,ship), actual = ship.sailAngle ?? target;
  const port = v.wind - ship.yaw;
  const windward = Math.cos(port) <= -0.82;
  const gain = Math.round(100 * (trimFactor(v,ship)-1));
  const size = 12*unit, dial = y-h-2;
  const pos = radians => x+10+(width-20)*(0.5+radians*1.5/Math.PI);
  ui.ornament('angle-scale',x,dial,width,h,ruler);
  ui.block(pos(target)-4*unit,dial+0.67*h,8*unit,h*0.21,jade,2);
  ui.ornament('angle-pointer',pos(actual)-4.5*unit,dial+0.56*h,9*unit,h*0.29,vane);
  const label = (zh?'帆角 ':'Yard ') + sign(angle(actual)) + '°';
  const advice = windward ? (zh?'逆风 · 转舵':'Tack') : (zh?'最佳 ':'Aim ') + sign(angle(target)) + '°';
  const effect = windward ? '' : !hand ? (zh?'随风':'Auto') : sign(gain)+'%';
  const lead = width * 0.39;
  ui.text(label,x+3,dial+1,lead-4,h*0.54,size,paper,0.5,true);
  ui.text(advice,x+lead,dial+1,effect?lead:width-lead-4,h*0.54,size,windward?warning:jade,0.5,true);
  if(effect) ui.text(effect,x+2*lead,dial+1,width-2*lead-3,h*0.54,size,gain<0?warning:gold,0.5,true);
  const keys = a.mouseAim && wide && width / unit >= 178;
  const font = (keys ? 15 : 13)*unit;
  const button = (id,caption,bx,bw,press,style,hold) =>
    ui.button(id,caption,bx,y,bw,key,press,style,hold,font);
  const [toPort, mode, toStarboard] = yardCaptions(zh, keys, hand);
  button('braceLeft',toPort,x,side,null,0,'braceLeft');
  button('braceMode',mode,x+side+gap,mid,a.toggleBrace,hand?1:2,'');
  button('braceRight',toStarboard,x+width-side,side,null,0,'braceRight');
  return dial;
}
