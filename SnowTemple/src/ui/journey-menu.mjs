// All ink, scenery, targets and text live in the native Egret overlay.
// The controller supplies the saved progress and the already localized story.
import { BOONS } from '../rules/boons.mjs';
import { INK, clamp, fontScript, rect } from './kit.mjs';

const chapters = {
  2: ['驿火留书', "The Courier's Lamp"],
  3: ['芦汀夜渡', 'Reed Ferry'],
  4: ['雪尽天明', 'Dawn Pass']
};
const ivory = { family:fontScript, color:INK.ivory, weight:600, align:'center' };
const brass = { color:INK.gold, weight:600, align:'center' };
const stamp = {
  map:['续篇','STORY'], brief:['立誓','VOW'], won:['得胜','CLEAR'], lost:['失利','FALL'],
  ending:['尾声','FINALE'], loading:['行路','ROAD'], error:['受阻','HALT']
};

function seal(k, box, text, container) {
  const options = container ? {container} : {};
  k.panel(box,{...options,fill:INK.red,alpha:1,border:INK.gold,radius:0});
  k.panel(rect(box.x+3,box.y+3,box.width-6,box.height-6),{...options,alpha:0,border:0xda8b64,radius:0});
  k.label(text,rect(box.x+4,box.y+2,box.width-8,box.height-4),
    {...ivory,...options,size:17,min:10,wrap:false,role:null});
}

export function drawJourneyEntry(ctx,k,box,result=false) {
  const name = result ? ctx.t('续写后篇','Continue the story') : ctx.t('续篇·雪夜上梁山','Journey to Liangshan');
  k.button({id:'journey',name,box,disabled:!result&&!ctx.startReady,onActivate:()=>ctx.journey('open'),
    decorate:node=>{
      const {width:w,height:h} = box, marked = !result && w>=147 && ctx.locale?.lang!=='en';
      if(marked)seal(k,rect(9,(h-32)/2,42,32),'续篇',node);
      const x = marked ? 55 : 6;
      k.label((marked?'雪夜上梁山':name)+' ›',rect(x,4,w-x-5,h-8),
        {...ivory,size:marked?19:16,min:12,wrap:false,role:null,container:node});
      return ({held,hovered,focus,disabled})=>{
        const g=node.graphics;
        g.clear();
        g.beginLinearGradientFill(0,0,w,h,[{offset:0,color:held?INK.redLight:hovered?0x745036:0x473329},
          {offset:1,color:INK.panel}]).drawRect(0,0,w,h).endFill();
        g.lineStyle(focus?2:1,focus?INK.ivory:INK.gold).drawRect(1,1,w-2,h-2);
        node.alpha=disabled?.55:1;
      };
    }});
}

// Three original miniature landscapes on the same 120-unit circular plate.
// Each silhouette stays within the rim, without a mask or an external texture.
function landscape(g,chapter) {
  const sky = {2:[0x10233c,0xa55531],3:[0x0d213a,0x428289],4:[0x361d3a,0xe39c50]}[chapter];
  g.smoothing=.65;
  g.beginLinearGradientFill(0,9,0,93,[{offset:0,color:sky[0]},{offset:1,color:sky[1]}]).drawCircle(60,60,54).endFill();
  for(const [x,y] of [[24,34],[39,24],[70,19],[92,30],[100,46],[18,52]])g.beginFill(INK.ivory,.85).drawCircle(x,y,.9).endFill();
  const sx=chapter===4?57:76,sy=chapter===4?52:36,r=chapter===4?16:10;
  g.beginFill(INK.ivory,.13).drawCircle(sx,sy,r+6).endFill();
  g.beginFill(chapter===3?0xddf8ff:0xffdf96).drawCircle(sx,sy,r).endFill();
  g.beginFill(0x36435b,.72).moveTo(9,67).lineTo(26,43).lineTo(44,57).lineTo(57,49)
    .lineTo(75,59).lineTo(91,45).lineTo(111,68).lineTo(60,96).endFill();
  g.beginFill(0x17253a).moveTo(8,62).lineTo(33,72).lineTo(48,61).lineTo(71,72).lineTo(101,53)
    .lineTo(112,62).lineTo(102,84).lineTo(62,105).lineTo(28,92).endFill();
  if(chapter===2){
    // Snow on the roof of the post house. A single lamp still burns.
    g.beginFill(INK.ink).drawRect(32,62,54,25).endFill();
    g.beginFill(INK.ink).moveTo(19,53).curveTo(34,63,55,37).lineTo(59,37)
      .curveTo(83,60,100,53).lineTo(87,64).lineTo(32,67).endFill();
    g.lineStyle(2,INK.snow).moveTo(20,52).curveTo(34,61,55,36).lineTo(59,36)
      .curveTo(83,58,99,52).lineStyle(0);
    for(const x of [37,43,63,69])g.beginFill(0xfbc26a).drawRect(x,69,4,8).endFill();
    g.lineStyle(1,INK.gold).moveTo(89,62).lineTo(89,83).lineStyle(0);
    g.beginFill(0xff6430,.22).drawCircle(89,72,13).endFill();
    g.beginFill(0xe65524).drawRoundRect(83,65,12,14,7).endFill();
    g.beginFill(0xffec99).drawRoundRect(86,65,6,14,5).endFill();
    g.lineStyle(2,INK.snow,.85).moveTo(18,88).lineTo(49,83).lineTo(81,86).lineTo(98,84).lineStyle(0);
  }else if(chapter===3){
    // A reed boat, its mast and the broken reflection of the moon.
    g.beginFill(0x507f88).moveTo(9,72).lineTo(111,72).lineTo(96,93).lineTo(62,109).lineTo(31,98).endFill();
    g.lineStyle(1.4,0xaed7da).moveTo(68,76).lineTo(90,76).moveTo(64,80).lineTo(84,80)
      .moveTo(74,85).lineTo(96,85).moveTo(49,93).lineTo(77,93).lineStyle(0);
    g.beginFill(INK.ink).moveTo(28,79).curveTo(47,85,78,76).lineTo(67,87).lineTo(39,88).endFill();
    g.lineStyle(2,INK.ink).moveTo(51,82).lineTo(51,37).lineStyle(0);
    g.beginFill(INK.paper).moveTo(53,40).curveTo(70,58,68,70).lineTo(53,73).endFill();
    g.beginFill(INK.ivory).moveTo(48,49).lineTo(34,72).lineTo(48,72).endFill();
    for(const x of [19,24,29,91,96]){
      const y=52+x%9;
      g.lineStyle(1.5,INK.ink).moveTo(x+5,86).curveTo(x+4,68,x,y).lineStyle(0);
      g.lineStyle(3,INK.paper).moveTo(x,y).lineTo(x-3,y-7).lineStyle(0);
    }
  }else{
    // Snow ridge on the pass, a path beyond and a pair of birds.
    g.beginFill(INK.ink).moveTo(9,61).lineTo(34,33).lineTo(61,77).lineTo(86,47)
      .lineTo(111,71).lineTo(94,95).lineTo(60,109).lineTo(25,94).endFill();
    g.beginFill(INK.snow).moveTo(15,55).lineTo(34,33).lineTo(48,56).lineTo(34,45)
      .lineTo(36,52).lineTo(29,45).endFill();
    g.beginFill(INK.paper).moveTo(67,70).lineTo(86,47).lineTo(104,64)
      .lineTo(86,55).lineTo(88,61).lineTo(83,56).endFill();
    g.beginFill(0xffcb77).moveTo(60,74).curveTo(91,76,63,85).curveTo(42,92,70,100)
      .lineTo(50,100).curveTo(33,92,59,83).curveTo(85,77,60,74).endFill();
    for(const [x,y] of [[64,25],[77,32]])g.lineStyle(1.6,INK.ivory).moveTo(x-6,y-2)
      .curveTo(x-2,y-2,x,y+2).curveTo(x+2,y-2,x+6,y-2).lineStyle(0);
  }
  g.lineStyle(1.6,INK.gold).drawCircle(60,60,54).lineStyle(0);
  g.lineStyle(1,INK.ivory,.85).drawArc(60,60,51,3.4,5.2).lineStyle(0);
}

function plate(k,box,chapter,container) {
  const art=k.shape(box,container);
  art.scaleX=art.scaleY=box.width/120;
  k.medallion(art,chapter===1?'hero':'chapter'+chapter,()=>landscape(art.graphics,chapter===1?4:chapter));
  return art;
}

function route(ctx,k,entry,box,stacked) {
  const {t}=ctx,{cleared,letters,open}=entry.journey;
  const gap=stacked?4:8;
  const w=stacked?box.width:(box.width-gap*2)/3,h=stacked?(box.height-gap*2)/3:box.height;
  const d=stacked?Math.min(h,w*.35,150):Math.min(h*.66,w*.73,193);
  const x=stacked?4:(w-d)/2,y=stacked?(h-d)/2:Math.max(0,(h-d-68)/2);
  const ink=k.shape(box).graphics;
  const cx=x+d/2,cy=y+d/2;
  for(const i of [0,1]){
    const dx=stacked?0:w+gap,dy=stacked?h+gap:0;
    ink.lineStyle(1.5,i+3<=open?INK.gold:INK.dim,.7).moveTo(cx+dx*i,cy+dy*i)
      .lineTo(cx+dx*(i+1),cy+dy*(i+1)).lineStyle(0);
  }
  for(const id of [2,3,4]){
    const i=id-2,disabled=id>open,done=cleared.includes(id),saved=letters.includes(id);
    const target=rect(box.x+(stacked?0:i*(w+gap)),box.y+(stacked?i*(h+gap):0),w,h);
    const name=t(...chapters[id]);
    const hunted=entry.journey.hunted?.includes(id);
    const status=disabled?t('尚未解锁','Locked'):hunted?t('追缉已破','Hunt cleared'):done?t('已过关','Cleared'):t('可启程','Open');
    const letter=saved?t('已收信','Letter saved'):t('未收信','No letter');
    const decorate=node=>{
      const art=plate(k,rect(x,y,d,d),id,node);
      art.alpha=disabled?.5:1;
      const side=clamp(Math.floor(d*.24),20,32);
      seal(k,rect(x+d*.81-side*.5,y+d*.82-side*.5,side,side),t('一二三四'[id-1],String(id)),node);
      const tx=stacked?x+d+12:0,tw=w-tx;
      const top=stacked?Math.max(0,(h-68)/2):y+d+2;
      const room=Math.min(75,h-top),align=stacked?'left':'center';
      k.label(name,rect(tx,top,tw,room*.59),{...ivory,align,container:node,role:null,wrap:false,
        color:disabled?INK.dim:INK.ivory,size:28,min:13});
      k.label(disabled?status:status+' · '+letter,rect(tx,top+room*.59,tw,room*.41),
        {align,container:node,size:16,min:11,wrap:false,color:saved?INK.gold:INK.dim,weight:500});
      return ({held,hovered,focus})=>{
        const g=node.graphics;
        g.clear();
        if(held||hovered||focus){
          g.beginFill(held?INK.redLight:INK.gold,held?.24:.08).drawRoundRect(1,1,w-2,h-2,5).endFill();
          g.lineStyle(focus?2:1,focus?INK.ivory:INK.gold,.92).drawRoundRect(1,1,w-2,h-2,5);
        }
      };
    };
    const action=k.button({id:'chapter-'+id,name,box:target,decorate,disabled,onActivate:()=>ctx.journey('select',id)});
    if(id===open)entry.primary=action.id;
  }
}

// A continuous wash of layered mountain ridges anchors the chapter sheet.
function frame(k,box) {
  const {width:w,height:h}=box,g=k.shape(box).graphics;
  g.beginLinearGradientFill(0,0,0,h,[{offset:0,color:0x1d3047,alpha:.96},{offset:.7,color:0x101b2a,alpha:.93},
    {offset:1,color:0x0b111d,alpha:.97}]).drawRect(0,0,w,h).endFill();
  for(const [base,color,alpha] of [[.73,0x465874,.24],[.8,0x18283b,.78],[.88,0x0b1321,.88]]){
    g.beginFill(color,alpha).moveTo(0,h);
    const ridge=[-.11,-.19,-.08,-.12,-.04,.04,-.02,.07,.04,.08,.06,-.08,-.02,-.15,-.21,-.09,-.15];
    ridge.forEach((step,i)=>g.lineTo(w*i/16,h*(base+step*(1.8-base))));
    g.lineTo(w,h).endFill();
  }
  g.lineStyle(1,INK.line).drawRect(.5,.5,w-1,h-1).lineStyle(0);
  for(const x of [4,w-4])for(const y of [4,h-4]){
    const a=x===4?1:-1,b=y===4?1:-1;
    g.lineStyle(1.5,INK.gold).moveTo(x+a*25,y).lineTo(x,y).lineTo(x,y+b*25)
      .moveTo(x+a*8,y).lineTo(x+a*8,y+b*8).lineTo(x,y+b*8).lineStyle(0);
  }
}

function heading(ctx,k,data,box) {
  const {x,y,width:w,height:h}=box,sw=ctx.locale?.lang==='en'?62:48,sh=Math.min(34,h-4);
  seal(k,rect(x,y+(h-sh)/2,sw,sh),ctx.t(...stamp[data.page]));
  const side=w>470?sw+10:0;
  k.label(data.heading,rect(x+sw+8,y,w-sw-8-side,h),{...ivory,size:Math.min(40,Math.floor(h*.72)),
    min:16,role:'heading',wrap:false});
}

function map(ctx,k,entry,box,footer,stacked) {
  const {t}=ctx,{body,note,letters,cleared}=entry.journey;
  const {x,y,width:w}=box;
  const ending=cleared.includes(4);
  const extra=ending&&w<510&&box.height>=268?52:0;
  const h=box.height-extra;
  const introH=Math.min(stacked?90:60,h*.25,h-(stacked?152:116));
  k.label(body,rect(x,y,w,introH),{...ivory,size:19,min:12,weight:400,color:INK.snow});
  route(ctx,k,entry,rect(x,y+introH,w,h-introH),stacked);
  const bw=extra?(w-8)/2:Math.min(178,w*(ending?.26:.36));
  const tw=extra?w:w-(bw+8)*(ending?2:1),ty=footer.y-extra;
  const progress=tw<155?t('关 '+cleared.length+'/3 · 信 '+letters.length+'/3','Letters '+letters.length+'/3')
    :t('过关 '+cleared.length+'/3　书信 '+letters.length+'/3','Cleared '+cleared.length+'/3 · Letters '+letters.length+'/3');
  const align=extra?'center':'left';
  k.label(progress,rect(x,ty,tw,footer.height*.43),{size:16,min:11,color:INK.gold,align,wrap:false});
  k.label(note,rect(x,ty+footer.height*.43,tw,footer.height*.57),{size:14,min:11,color:INK.dim,align,weight:500});
  if(ending)k.button({id:'ending',text:t('重读尾声','Read ending'),box:rect(x+w-2*bw-8,footer.y,bw,footer.height),
    size:17,onActivate:()=>ctx.journey('ending')});
  k.button({id:'title',text:t('回到卷首','Title'),box:rect(x+w-bw,footer.y,bw,footer.height),size:17,
    onActivate:()=>ctx.journey('title')});
}

function vows(ctx,k,data,box) {
  const {t}=ctx,{x,y,width:w,height:h}=box;
  const col=(w-8)/2;
  const options=[
    ['guard',t('护生','Guard'),t('弹反回复 8 气血','Parry for +8 HP')],
    ['pursuit',t('追锋','Pursuit'),t('击倒敌人得 12 枪意','Defeat a foe for +12 resolve')]
  ];
  const description=options.map(([,name,detail])=>name+' · '+detail).join(' / ');
  k.selection({id:'vow',name:t('本回誓愿','Choose your vow')+' · '+description,value:data.vow,
    items:options.map(([key,name,detail],i)=>({key,name,text:name+'\n'+detail,box:rect(x+i*(col+8),y,col,h)})),
    onChange:value=>ctx.journey('vow',value)});
}

function actions(ctx,k,entry,footer) {
  const {t}=ctx,{page,chapter,unlockedHunt,hunt}=entry.journey;
  const {x,y,width:w,height:h}=footer;
  const main={
    brief:['start',t('启程','Set out')],won:['next',chapter===4?t('读尾声','Epilogue'):t('下一回','Next chapter')],
    lost:['retry',t('再战','Retry')],error:['retry',t('重试','Retry')],ending:['map',t('重走雪路','Replay chapters')]
  }[page];
  const back=page==='ending'?['title',t('回到卷首','Title')]:['map',t('返回选关','Chapter map')];
  const canHunt=page==='brief'&&unlockedHunt;
  const space=canHunt?Math.min(w*.42,285)+8:0,bw=(w-space-8)/2;
  entry.primary=k.button({id:main[0],text:main[1]+' ›',name:main[1],box:rect(x,y,bw,h),
    primary:true,size:20,onActivate:()=>ctx.journey(main[0])}).id;
  if(canHunt){
    const name=t('追缉令 · 精英伏兵','Hunt · Elite patrols');
    k.button({id:'hunt',text:name,detail:hunt?t('已开启','On'):t('未开启','Off'),name:name+' · '+(hunt?t('开','On'):t('关','Off')),
      size:15,box:rect(x+bw+8,y,space-8,h),primary:hunt,onActivate:()=>ctx.journey('hunt')});
  }
  k.button({id:back[0],text:back[1],size:17,box:rect(x+bw+8+space,y,bw,h),onActivate:()=>ctx.journey(back[0])});
}

function summary(ctx,data) {
  const {t}=ctx,{chapter,letters,collected,kills,time,hp}=data;
  const seconds=Math.floor(time),clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const status=letters.includes(chapter)?t('已收信','Letter saved'):
    collected?t('信未带出','Letter lost'):t('未收信','No letter');
  return [t(...chapters[chapter]),clock,t('击倒 ','Defeated ')+kills,t('气血 ','HP ')+Math.max(0,Math.ceil(hp)),status].join(' · ');
}

function reading(ctx,k,data,box) {
  const {t}=ctx,{page,chapter,letters,body,task,reward,note,boons,nextBoon}=data;
  const {x,y,width:w,height:h}=box;
  const rows=[];
  const add=(text,color,size,weight=500)=>{if(text)rows.push({text,color,size,weight});};
  if(page==='won'||page==='lost')add(summary(ctx,data),INK.gold,18,650);
  if(page==='ending')add(t('书信 ','Letters ')+letters.length+'/3',INK.gold,19);
  add(body,INK.ivory,page==='ending'?25:21);
  if(page==='brief'){
    add(task,INK.gold,18,650);
    const skills=reward||boons.map(id=>t(BOONS[id].name)).join(' · ');
    if(skills)add(t('已习 · ','Learned · ')+skills,INK.frost,16);
  }else if(nextBoon){
    add((reward||t(BOONS[nextBoon].name))+' · '+t(BOONS[nextBoon].text),INK.gold,17,600);
  }else add(reward,INK.gold,17,600);
  add(note,INK.dim,16);
  // Reserve more lines for long passages, including English and wrapped skill lists.
  const side=w>=680&&h>=212;
  const d=side?Math.min(h*.91,w*.26,240):0;
  const tx=side?x+d+18:x,tw=w-(tx-x);
  const scene=page==='ending'?1:chapter;
  if(side)plate(k,rect(x,y+(h-d)/2,d,d),scene);
  const lines=rows.map(({text,size})=>Math.max(1,Math.ceil(text.length*size*(ctx.locale?.lang==='en'?.55:1)/tw)));
  const units=lines.map((n,i)=>n*rows[i].size*1.27+8);
  const total=units.reduce((a,b)=>a+b,0);
  const room=h-total*1.15;
  const above=!side&&room>86?Math.min(w*.56,room,200):0;
  const factor=Math.min(1.5,(h-above)/total);
  let top=y+(h-above-total*factor)/2;
  if(above){plate(k,rect(x+(w-above)/2,top,above,above),scene);top+=above;}
  rows.forEach(({text,color,size,weight},index)=>{
    const rh=units[index]*factor;
    k.label(text,rect(tx,top,tw,rh),{size,min:12,weight,color,align:side?'left':'center',
      family:text===body?fontScript:undefined,role:page==='loading'?'status':'text'});
    top+=rh;
  });
}

export function drawJourney(ctx,k,entry,{width,height}) {
  const data=entry.journey,{page}=data;
  const stacked=width<570||height>width;
  const w=Math.min(width-12,stacked?620:936);
  const h=Math.min(height-12,stacked?788:550);
  const pad=clamp(Math.floor(Math.min(w,h)*.041),10,24);
  const x=(width-w)/2,y=(height-h)/2;
  const head=clamp(Math.floor(h*.13),36,70);
  const gap=h<410?5:11,actionH=clamp(Math.floor(h*.11),48,56);
  const inner=w-pad*2;
  frame(k,rect(x,y,w,h));
  heading(ctx,k,data,rect(x+pad,y+pad,inner,head));
  const top=y+pad+head;
  const footer=rect(x+pad,y+h-pad-actionH,inner,actionH);
  const area=rect(x+pad,top,inner,footer.y-gap-top);
  if(page==='map'){map(ctx,k,entry,area,footer,stacked);return;}
  if(page==='brief'){
    const vowH=clamp(Math.floor(h*.126),50,68);
    vows(ctx,k,data,rect(x+pad,footer.y-gap-vowH,inner,vowH));
    area.height-=vowH+gap;
  }
  if(page==='loading')area.height+=actionH+gap;
  reading(ctx,k,data,area);
  if(page!=='loading')actions(ctx,k,entry,footer);
}
