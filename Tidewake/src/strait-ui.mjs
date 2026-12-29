import { gold, jade, ivory, mist, red } from './ink.mjs';
import { reefs } from './sim/strait.mjs';

// A pilot's strip chart. Distances and obstacles use the battle's own grid.
function straitChart(g, w, h, contract) {
  const px = x => w * (0.5 + x / 94);
  const py = z => h * (0.92 + z / 214);
  g.beginFill(0x0b303a).drawRoundRect(0, 0, w, h, 12, 12).endFill();
  g.lineStyle(1, 0x5aaca9, 0.18);
  for(let i = 1; i < 8; i++) g.moveTo(w*i/8,0).lineTo(w*i/8,h);
  for(let i = 1; i < 12; i++) g.moveTo(0,h*i/12).lineTo(w,h*i/12);
  const beacon = contract === 1 ? [-10, -78] : [0, -70];
  for (const bank of [-1,1]) {
    for (let j=0; j<3; j++) {
      const edge = bank === 1 ? w : 0;
      g.lineStyle(1.1, gold, 0.42-j*0.1).moveTo(edge,5);
      for(let k=1;k<=24;k++) g.lineTo(edge-bank*w*(0.074+0.025*j+
        0.043*Math.sin(0.66*k+bank)+0.022*Math.sin(k*2.91)),h*k/25);
      g.lineTo(edge,h-5);
    }
  }
  const path=[[0,0],[2,-42],beacon,[-6,-112],[1,-144],[0,-180]];
  g.lineStyle(1.7,0x81f9df,0.83);
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1], [dx,dz]=path[i];
    for(let n=0;n<6;n+=2) g.moveTo(px(x+(dx-x)*n/6),py(z+(dz-z)*n/6))
      .lineTo(px(x+(dx-x)*(n+1.5)/6),py(z+(dz-z)*(n+1.5)/6));
  }
  for (const b of reefs) {
    const x=px(b.x), y=py(b.z), r=b.r*w/98;
    g.lineStyle(1,0xeed398,0.36).drawCircle(x,y,r+3);
    g.beginFill(0x866846).drawCircle(x,y,r).endFill();
    g.beginFill(0xeac88e).drawCircle(x-2,y-2,2).endFill();
  }
  function pin(x,z,c,r) {
    const a=px(x), b=py(z);
    g.lineStyle(1,c,0.64).drawCircle(a,b,r*1.86);
    g.beginFill(c).moveTo(a,b-r).lineTo(a+r*0.72,b+r).lineTo(a,b+0.48*r).lineTo(a-r*0.72,b+r).lineTo(a,b-r).endFill();
  }
  pin(0,0,jade,7);
  pin(0,-180,gold,6);
  pin(22,-12,red,5);
  pin(contract===1?21:-19,contract===1?-113:-65,red,8);
  pin(contract===1?-24:16,[-86,-143,-133][contract],red,5);
  if(contract===1) pin(-10,-78,ivory,7);
  if(contract===2) g.lineStyle(2,red,0.9).drawCircle(px(8),py(-113),w*0.09);
}

export function brief(ui,a,screen) {
  const zh = a.c.lang === 'zh', L = (cn,en) => zh ? cn : en;
  const s = screen.safe ?? screen, scale = screen.scale || 1;
  const hit = Math.max(48,Math.ceil(44/scale)), font=Math.max(16,Math.ceil(12/scale));
  const landscape = s.width >= 660 && s.width > s.height;
  const width = Math.min(s.width-20, landscape ? 824 : 462);
  const h=Math.min(s.height-16,Math.max(492, 232+hit*3));
  const x = (s.x||0)+(s.width-width)/2, y=(s.y||0)+(s.height-h)/2;
  const side=landscape ? width*0.32 : 0;
  const left=x+side+17, len=width-side-34;
  const {text,button,block}=ui;
  block(x,y,width,h);
  if(landscape) {
    ui.ornament('strait'+a.contract,x+14,y+15,side-17,h-30,(g,w,h)=>straitChart(g,w,h,a.contract));
  }
  const free=h-3*hit-32, row=free/10;
  let yy=y+14;
  const title=(t,clr,size,space=1,bold=false)=>{
    text(t,left,yy,len,row*space-1,size,clr,0,bold);
    yy+=row*space;
  };
  title(L('水师密令   /   灯塔航道','SAILING ORDERS    /    THE STRAIT'),jade,font-2);
  title(L('黄昏海峡','Dusk Strait'),gold,font*1.83,1.55,true);
  const options=(group,items)=>{
    const span=(len+6)/3;
    items.forEach((label,i)=>button(group+i,label,left+i*span,yy,span-6,hit,()=>{
      a[group]=i;
      a.dirty=true;
    },i===a[group]?1:0,'',font));
    yy+=hit;
  };
  yy+=row*0.27;
  options('contract',zh?['截击','救援','突围']:['Hunt','Rescue','Blockade']);
  yy+=row*0.24;
  const [main,tip,bonus]=[
    [L('击退三舰，循金标入港','Clear all three ships, then dock at gold'),
     L('借礁避炮，绕到焚潮号船尾。','Use cover. Cross Ember Tide’s stern.'),
     L('手瞄命中或纵射 +36 银，夺旗舰改奖 +68','Manual hit or rake +36 S · Capture flagship +68 instead')],
    [L('救出失事商船的船员','Evacuate the stranded crew'),
     L('青标 12 米内，收帆至一半，等 1.25 秒。','Inside 12 m of teal, hold half sail or less for 1.25 s.'),
     L('救人后即可撤离，入港 +62 银','Escape with the crew for +62 S')],
    [L('暴雨中冲过岸炮封锁','Break through the storm battery'),
     L('红线锁定后有 3.2 秒变速转向。','Change course in the 3.2 s after the red line locks.'),
     L('无需全歼，68 秒内抵港 +54 银','Slip past in 68 s for +54 S. No kills required.')],
  ][a.contract];
  title(main,ivory,font+3,1.18,true);
  title(tip,mist,font);title(bonus,gold,font);
  yy+=row*0.24;
  block(left,yy,len,1,0x557270,0);
  title(L('临战整备   /   仅本航次旗舰','FLAGSHIP   /   THIS RUN ONLY'),jade,font-1,1.22);
  options('station',zh?['原装','借重炮','搭钩队']:['Standard','Heavy','Grapples']);
  yy+=row*0.18;
  title([L('保持船厂配置，换舷时抢占射角。','Keep fittings and line up the opposite broadside.'),
    L('短程重炮，转舵慢 14%。','Short-range heavy guns · Helm −14%'),
    L('接舷 13 米，船速 +8%，装填时间 +14%。','Board at 13 m · Speed +8% · Reload time +14%')][a.station],ivory,font);
  title(a.mouseAim ? L('左键拉炮线 · Q/E 舷炮 · 1–4 换弹 · F 接舷','Drag to aim · Q/E fire · 1–4 ammo · F board') :
    L('海面拖炮线 · 点弹种切换 · 破帆后接舷','Drag to aim · Tap ammo · Tear sails to board'),mist,font-1,1);
  const bottom=y+h-hit-15;
  button('close',L('回港','Back'),left,bottom,len*0.31,hit,()=>a.go('home'),0,'',font);
  button('engage',L('升帆迎战','Set sail'),left+len*0.31+8,bottom,len*0.69-8,hit,()=>a.sailStrait(a.contract),1,'',font+2);
}
