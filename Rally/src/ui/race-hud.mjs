// Native 2D race HUD. Static geometry and a single bilingual glyph atlas are
// retained; the race updates only changing label meshes, transforms and visibility.
import { DisplayObjectContainer, Shape, Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { DRIVE, ITEMS, ITEM_KEYS, TEXT } from '../data.mjs';
import { createRaceFont } from './race-font.mjs';
import { createRaceMinimap } from './race-map.mjs';
import { bindRaceAction } from './race-touch.mjs';
import { createTrialReadout, TRIAL_TEXT } from './race-trial.mjs';
import { GOLD, MINT, PAPER, RED, plaque, pennant, lantern, coin, drawKey } from './race-art.mjs';

const TIER=[0x6cdcff,0xffb453,0xf0a6ff], RANK=[GOLD,0xdfe5ee,0xe6a26a];
const TOUCH=['left','right','brake','item','drift'];
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const pos=(node,x,y)=>{node.x=x;node.y=y;};
const show=(node,visible)=>{node.visible=Boolean(visible);};
const fade=(node,value)=>{node.alpha=clamp(value);show(node,value>0);};
const rect=(x,y,width,height)=>({x,y,width,height});
const controlBounds=(node,size)=>{const p=node.localToGlobal(0,0),q=node.localToGlobal(size,size);return rect(p.x,p.y,q.x-p.x,q.y-p.y);};
export const raceClock=seconds=>{
  const n=Math.max(0,Math.round((seconds||0)*100));
  return String(Math.floor(n/6000))+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
};

// Retain generous thumb targets at each edge. CSS minimums use the
// engine's actual safe-area scale, including split-screen and rotation.
export function drivingLayout({safe,scale,trial=false}){
  const {x,y,width:w,height:h}=safe, margin=w<400?7:12;
  const min=Math.ceil(44/scale),gap=clamp(Math.floor((w-2*margin-5*min)/6),0,9);
  const standard=Math.max(min,Math.min(w<520?63:76,Math.floor((w-2*margin-5*gap)/5)));
  const secondary=Math.max(min,Math.floor(standard*.86));
  const lower=h<440||w<520?44:55;
  const bottom=y+h-lower-18, edge=x+w-margin;
  const spec=(left,size)=>rect(left,bottom-size,size,size);
  const drift=spec(edge-standard,standard),item=spec(drift.x-gap-secondary,secondary);
  return {lower,upper:bottom-standard,margin,
    left:spec(x+margin,standard),right:spec(x+margin+standard+gap,standard),
    brake:spec((trial?drift:item).x-gap-secondary,secondary),item,drift};
}

export async function createRaceHud(host,track,{language='zh',device=()=>host.metrics().touch?'touch':'keyboard',onTouch=()=>{},onPause=()=>{}}={}){
  const font=await createRaceFont(host),scope=host.scope,root=host.raceLayer;
  let lang=language==='en'?'en':'zh',touchRequested=false,pauseRequested=false,suspended=false;
  let now=0,tick=-1,bannerUntil=0,bannerStart=0,bannerData,rankAt=-10,lastRank=0;
  let turboUntil=0,turboLevel=0,hurtAlpha=0,lastPublish=0,lastGame,lastView,driftWidth=226,rankW=110,rankH=48;
  let itemName='',displayLevel=0,apexUntil=0,trial=false,shownSector=0;
  const t=()=>TEXT[lang],own=value=>scope.use(value);
  const group=parent=>{const item=own(new DisplayObjectContainer());parent.addChild(item);return item;};
  const shape=parent=>{const item=own(new Shape());parent.addChild(item);return item;};
  const sprite=parent=>{const item=own(new Sprite());parent.addChild(item);return item;};
  const panel=(parent,kind)=>{
    const node=shape(parent);let pw,ph;
    return {node,rect(x,y,w,h){
      pos(node,x,y);
      if(w===pw&&h===ph)return;pw=w;ph=h;
      plaque(node.graphics,w,h,kind);
    }};
  };
  const slab=(parent,color,alpha=1)=>{
    const node=shape(parent);
    node.graphics.beginFill(color,alpha).drawRect(0,0,1,1).endFill();
    return {node,rect(x,y,w,h){pos(node,x,y);node.scaleX=w;node.scaleY=h;}};
  };
  const fx=group(root);
  // All visual effects live in the same engine stage, behind the information
  // and buttons. Their paths never change after creation.
  const speedLines=shape(fx);
  {
    const g=speedLines.graphics;
    g.beginFill(0xfff5cc,.55);
    for(let i=0;i<32;i++){
      const a=i/32*Math.PI*2+.039,ux=Math.cos(a),uy=Math.sin(a),
        r0=.39+(i%4)*.025,r1=.72+(i%3)*.08,d=.0027+(i%3)*.0015;
      g.moveTo(.5+ux*r0,.5+uy*r0).lineTo(.5+ux*r1-uy*d,.5+uy*r1+ux*d)
        .lineTo(.5+ux*r1+uy*d,.5+uy*r1-ux*d).lineTo(.5+ux*r0,.5+uy*r0);
    }
    g.endFill();
  }
  const hurt=shape(fx);
  hurt.graphics.beginRadialGradientFill(.5,.5,.72,[
    {offset:0,color:RED,alpha:0},{offset:.54,color:RED,alpha:0},
    {offset:.83,color:RED,alpha:.72},{offset:1,color:RED,alpha:1}
  ]).drawRect(0,0,1,1).endFill();
  const ink=group(fx),inkNodes=[[18,30,34],[62,22,40],[40,58,46],[78,62,30],[12,70,26],[52,36,22]].map(([x,y,size],i)=>{
    const node=shape(ink),g=node.graphics;
    g.beginRadialGradientFill(0,0,.52,[
      {offset:0,color:0x12141b,alpha:1},{offset:.68,color:0x181a20,alpha:.98},
      {offset:.86,color:0x2f2b30,alpha:.92},{offset:1,color:0x4b444a,alpha:0}
    ]);
    for(let j=0;j<=20;j++){
      const a=j/20*Math.PI*2,r=.45+Math.sin(j*2.2+i)*.045+Math.cos(j*1.7-i)*.025;
      const xx=Math.cos(a)*r,yy=Math.sin(a)*r;
      if(j===0)g.moveTo(xx,yy);else g.lineTo(xx,yy);
    }
    g.endFill();
    return {node,x,y,size};
  });
  const flash=slab(fx,0xffffff);
  const placeGroup=group(root),rankPanel=panel(placeGroup),flag=shape(placeGroup),place=font.label(placeGroup,'',GOLD);
  pennant(flag.graphics);
  const comparison=createTrialReadout({group,root,panel,font,clock:raceClock});
  const sectorMarks=[0,1,2].map(()=>slab(placeGroup,MINT));
  const timing=group(root),timingPanel=panel(timing),timingDivider=shape(timing);
  const lap=font.label(timing,'',GOLD),time=font.label(timing,'',PAPER);
  const itemGroup=group(root),itemPanel=panel(itemGroup),itemPulse=panel(itemGroup,'seal'),empty=shape(itemGroup);
  lantern(empty.graphics,MINT);empty.alpha=.58;
  const itemIcon=font.label(itemGroup,'',0xffffff),itemCount=font.label(itemGroup,'',GOLD);
  const useGroup=group(root),usePanel=panel(useGroup),useName=font.label(useGroup,'',GOLD),useHint=font.label(useGroup,'',PAPER);
  const coinsGroup=group(root),coinsPanel=panel(coinsGroup),coinGlyph=shape(coinsGroup),coins=font.label(coinsGroup,'',GOLD);
  coin(coinGlyph.graphics);
  const speedGroup=group(root),speedPanel=panel(speedGroup),speed=font.label(speedGroup),speedUnit=font.label(speedGroup,'',MINT);
  const speedBack=slab(speedGroup,0x678d84,.52),speedFill=slab(speedGroup,MINT),speedBoost=slab(speedGroup,0xff8856);
  const speedTicks=shape(speedGroup);
  let speedBarW=105;
  const minimap=createRaceMinimap(root,scope,track);
  const driftGroup=group(root),driftPanel=panel(driftGroup),driftTitle=font.label(driftGroup,'',TIER[0]),driftHint=font.label(driftGroup,'',PAPER);
  const driftBars=TIER.map(color=>{
    const back=slab(driftGroup,0x777b80,.45), fill=slab(driftGroup,color);
    // Each full segment has a bright cap. Keep the cap at the release
    // threshold as the fraction grows, including the short turbo replay.
    back.node.graphics.beginLinearGradientFill(0,0,1,0,[
      {offset:0,color,alpha:0},{offset:.94,color,alpha:0},
      {offset:.94,color,alpha:.75},{offset:1,color,alpha:.75}
    ]).drawRect(0,0,1,1).endFill();
    fill.node.graphics.beginLinearGradientFill(0,0,0,1,[
      {offset:0,color:PAPER,alpha:.6},{offset:.25,color:PAPER,alpha:0}
    ]).drawRect(0,0,1,1).endFill();
    return {back,fill};
  });
  let driftBarW=64;
  const apexGroup=group(root),apexPlate=panel(apexGroup,'seal'),apex=font.label(apexGroup,'',PAPER);
  const popups=Array.from({length:4},()=>({label:font.label(root),start:-99,data:undefined}));
  const banner=font.label(root),wrong=font.label(root,'',0xff5b48);
  const controls=new Map();
  host.addSemantic({id:'race-hud',role:'group',describe:()=>({name:lang==='zh'?'比赛信息':'Race information',hidden:!root.visible,bounds:host.metrics().safe})});
  const controlLabel=name=>name==='pause'?t().pause:t().touchControls[name];
  for(const name of [...TOUCH,'pause']){
    const node=sprite(root);node.touchChildren=false;
    const icon=shape(node);
    const item={node,icon,name,size:48,x:0,y:0,binding:undefined,iconSize:0};
    const paint=held=>drawKey(item,held);
    item.paint=paint;
    item.binding=bindRaceAction(host,node,{name,pause:name==='pause',onHeld:onTouch,onActivate:name==='pause'?onPause:undefined,onPaint:paint});
    controls.set(name,item);paint(false);
    host.addSemantic({id:'race-hud:'+name,parent:'race-hud',role:'button',
      describe:()=>({name:controlLabel(name),hidden:!root.visible||!item.binding.available,
        disabled:!item.binding.available,bounds:controlBounds(node,item.size)}),
      onActivate:()=>item.binding.activate()});
  }
  const armedIcon=font.label(controls.get('item').node);
  const semanticText=(id,label,{role='status',name=()=>label.text,active=()=>Boolean(label.root.visible&&label.text)}={})=>host.addSemantic({id:'race-hud:'+id,parent:'race-hud',role,
    describe:()=>({name:name(),hidden:!root.visible||!active(),bounds:semanticBoundsOf(label.root)})});
  // The race clock and speed change many times per second. They remain discoverable text instead of repeatedly announcing live regions.
  semanticText('place',place,{active:()=>!trial&&Boolean(place.text)});
  semanticText('sector',place,{active:()=>trial&&Boolean(place.text)});
  semanticText('comparison',comparison.value,{active:()=>trial&&Boolean(comparison.value.text),
    name:()=>comparison.caption.text+' '+comparison.value.text});
  semanticText('lap',lap);
  semanticText('clock',time,{role:'text',name:()=>t().time+' '+time.text});
  semanticText('coins',coins,{role:'text',name:()=>t().coins+' '+coins.text});
  semanticText('speed',speed,{role:'text',name:()=>speed.text+' '+t().kmh});
  semanticText('drift-status',driftTitle,{name:()=>[driftTitle.text,driftHint.text].filter(Boolean).join(' · '),active:()=>driftGroup.visible&&Boolean(driftTitle.text)});
  semanticText('apex',apex,{active:()=>apexGroup.visible});
  semanticText('banner',banner);semanticText('wrong-way',wrong);
  host.addSemantic({id:'race-hud:item-status',parent:'race-hud',role:'status',describe:()=>({
    name:useGroup.visible?itemName+' · '+useHint.text:itemName,hidden:!root.visible||!itemName,bounds:semanticBoundsOf(itemGroup)})});

  let popupArea={x:0,y:0,w:1,h:1},bannerArea={x:0,y:0,w:1,h:1},rankCenter={x:0,y:0},controlY=0;
  function syncControls(){
    for(const c of controls.values()){
      const offered=root.visible&&!suspended&&!(trial&&c.name==='item')&&(c.name==='pause'?pauseRequested:host.metrics().touch&&touchRequested);
      c.binding.setAvailable(offered);
    }
    host.requestPublish();
  }
  function layout(){
    const {screen,safe,scale,touch}=host.metrics(),{x:sx,y:sy,width:w,height:h}=safe,
      right=sx+w,bottom=sy+h,mid=sx+w*.5,compact=h<440||w<520,portrait=h>w;
    const buttons=drivingLayout({safe,scale,trial}),{lower,margin}=buttons;
    const minTarget=Math.ceil(44/scale);
    const fxW=screen?.width??w,fxH=screen?.height??h;
    speedLines.scaleX=hurt.scaleX=fxW;speedLines.scaleY=hurt.scaleY=fxH;
    flash.rect(0,0,fxW,fxH);
    for(const {node,x,y,size} of inkNodes){pos(node,x/100*fxW,y/100*fxH);node.scaleX=node.scaleY=Math.min(fxW,fxH)*size/100;}
    const itemSize=compact?57:68,itemX=sx+margin,itemY=sy+9,
      mapSize=Math.min(portrait?116:170,Math.floor(w*.27),Math.floor(h*.31));
    rankW=compact?103:125;rankH=lower;
    rankCenter={x:sx+margin+rankW/2,y:bottom-9-rankH/2};
    pos(placeGroup,rankCenter.x-rankW/2,rankCenter.y-rankH/2);
    rankPanel.rect(0,0,rankW,rankH);pos(flag,11,1);flag.scaleX=flag.scaleY=rankH/49;
    const textX=15+24*flag.scaleX;
    show(flag,!trial);
    for(const [index,mark] of sectorMarks.entries()){
      const width=(rankW-28)/3;
      mark.rect(10+index*(width+4),rankH-12,width,5);
      show(mark.node,trial);
    }
    if(trial)place.rect(8,2,rankW-16,rankH-15,compact?17:21);
    else place.rect(textX,1,rankW-textX-8,rankH-3,compact?25:32);
    const sw=compact?122:145,sh=lower;
    pos(speedGroup,right-margin-sw,bottom-9-sh);
    speedPanel.rect(0,0,sw,sh);speed.rect(6,0,sw*.56,sh-11,compact?27:35);
    speedUnit.rect(sw*.59,3,sw*.41-8,sh-14,compact?13:15);
    speedBarW=sw-21;
    speedBack.rect(10,sh-12,speedBarW,5);speedFill.rect(10,sh-12,0,5);speedBoost.rect(10,sh-12,0,5);
    const ticks=speedTicks.graphics.clear().beginFill(0x092624);
    for(let i=1;i<12;i++)ticks.drawRect(10+i*speedBarW/12,sh-12,1.75,5);
    ticks.endFill();
    const cw=trial?(compact?94:116):(compact?72:84),ch=compact?27:31;
    show(itemGroup,!trial);show(comparison.node,trial);
    comparison.layout(itemX,itemY,cw,itemSize);
    pos(itemGroup,itemX+(cw-itemSize)/2,itemY);
    itemPanel.rect(0,0,itemSize,itemSize);itemPulse.rect(0,0,itemSize,itemSize);
    empty.scaleX=empty.scaleY=itemSize/100;
    itemIcon.rect(4,1,itemSize-8,itemSize-6,itemSize*.62);
    itemCount.rect(4,itemSize-21,itemSize-10,20,19,'right');
    pos(coinsGroup,itemX,itemY+itemSize+4);coinsPanel.rect(0,0,cw,ch);
    const useW=compact?113:141;
    pos(useGroup,itemX,itemY+itemSize+ch+9);
    usePanel.rect(0,0,useW,45);
    useName.rect(6,2,useW-12,20,16);useHint.rect(6,21,useW-12,22,16);
    const itemTarget=buttons.item.width;
    armedIcon.rect(6,4,itemTarget-12,itemTarget-8,itemTarget*.58);
    pos(coinGlyph,14,ch/2);coins.rect(26,0,cw-31,ch-1,compact?16:18,'left');
    minimap.rect(right-margin-mapSize,sy+3,mapSize);

    const centerW=w-2*(margin+Math.max(mapSize,cw)+5),stack=centerW<220;
    const tw=Math.min(stack?142:252,Math.max(98,centerW)),th=stack?59:43;
    pos(timing,mid-tw/2,sy+8);timingPanel.rect(0,0,tw,th);
    const divider=timingDivider.graphics.clear().lineStyle(1,GOLD,.55);
    if(stack){
      divider.moveTo(16,28).lineTo(tw-16,28);
      lap.rect(4,3,tw-8,24,17);time.rect(4,28,tw-8,27,20);
    }else{
      const split=tw*.43;
      divider.moveTo(split,9).lineTo(split,th-9);
      lap.rect(5,2,split-10,th-4,21);time.rect(split+4,2,tw-split-10,th-4,24);
    }
    divider.lineStyle(0);
    controlY=buttons.upper;
    function moveControl(name,box){
      const c=controls.get(name),size=box.width;
      c.x=box.x;c.y=box.y;c.size=size;pos(c.node,c.x,c.y);
      c.node.hitArea=rect(0,0,size,size);c.node.name=controlLabel(name);c.paint(c.binding.held);
    }
    for(const name of TOUCH)moveControl(name,buttons[name]);
    const pauseSize=Math.max(48,minTarget);
    moveControl('pause',rect(right-margin-pauseSize,sy+mapSize+4,pauseSize,pauseSize));

    // On wide screens put charge between rank and speed, below the
    // wheels. On a phone in portrait reserve the top of the thumb row.
    const room=w-2*(sw+margin+10),inline=room>=225;
    const driftHeight=Math.min(lower,48);
    driftWidth=inline?Math.min(room,286):Math.min(w-2*margin,242);
    const driftX=mid-driftWidth/2;
    const driftY=inline?bottom-9-(lower+driftHeight)/2:
      (touch&&touchRequested?controlY:bottom-lower-9)-driftHeight-9;
    pos(driftGroup,driftX,driftY);driftPanel.rect(0,0,driftWidth,driftHeight);
    driftTitle.rect(11,4,driftWidth*.42,24,18,'left');
    driftHint.rect(driftWidth*.46,4,driftWidth*.54-10,24,15,'right');
    driftBarW=(driftWidth-32)/3;
    driftBars.forEach(({back,fill},i)=>{const x=11+i*(driftBarW+5);back.rect(x,30,driftBarW,8);fill.rect(x,30,0,8);});
    const aw=Math.min(tw,compact?149:177),ah=compact?34:40;
    pos(apexGroup,mid-aw/2,sy+Math.max(8+th+6,h*.17));
    apexPlate.rect(0,0,aw,ah);apex.rect(8,0,aw-16,ah,compact?18:22);
    bannerArea={x:sx+Math.max(12,w*.12),y:sy+h*.26,w:w-Math.max(24,w*.24),h:Math.min(100,h*.23)};
    popupArea={x:mid-Math.min(188,w*.41),y:sy+h*.48,w:Math.min(376,w*.82),h:31};
    wrong.rect(mid-Math.min(170,w*.4),sy+Math.max(8+th+7,h*.16),Math.min(340,w*.8),37,compact?24:31);
    syncControls();
    // Apply the last known transforms after a safe-area/orientation change.
    if(lastGame&&root.visible)refresh(lastGame,lastView??{},0,undefined,false);
  }
  function textFor(data){
    if(!data)return '';
    if(data.type==='count')return String(data.n);
    if(data.type==='split')return TRIAL_TEXT[lang].sector+' '+data.sector+'   '+raceClock(data.time);
    if(data.type==='lap')return t().lap+' '+data.lap+'/'+data.laps;
    if(data.type==='item')return ITEMS[data.item]?.effect[lang]??'';
    if(data.type==='overtake')return t().popups.overtake+' '+(t().place[data.place-1]??'');
    if(data.type==='popup')return t().popups[data.key]??'';
    return t()[data.type]??'';
  }
  const announce=(data,seconds,kind='')=>{
    bannerData={...data,kind};bannerStart=now;bannerUntil=now+seconds;banner.setText(textFor(data));show(banner.root,true);
  };
  const popup=(data,color)=>{
    const entry=popups.find(p=>!p.data||now-p.start>=1.25)??popups.reduce((a,b)=>a.start<b.start?a:b);
    entry.start=now;entry.data=data;entry.label.setText(textFor(data));entry.label.setColor(color);show(entry.label.root,true);
  };
  const animPopups=reduced=>{
    let i=0;
    for(const p of popups){
      const age=now-p.start;
      if(!p.data||age>=1.25){p.data=undefined;show(p.label.root,false);continue;}
      const a=clamp(1-(age-.76)/.49),s=reduced?1:(.87+Math.min(1,age/.13)*.13),r=popupArea;
      p.label.rect(r.x,r.y-i*27-(reduced?0:age*26),r.w,r.h,26*s);
      fade(p.label.root,a);i++;
    }
  };
  function refresh(game,view,dt,audio,advance=true){
    if(!game?.human)return;
    if(trial!==Boolean(game.trial)){
      trial=Boolean(game.trial);shownSector=0;
      lastGame=undefined;
      layout();
    }
    lastGame=game;lastView=view;
    if(advance)now+=dt;
    const kart=game.human;
    if(trial){
      const data=game.trialData;
      if(data){
        comparison.update(data,lang);
        if(shownSector!==data.sector){
          shownSector=data.sector;
          place.setText(TRIAL_TEXT[lang].sector+' '+shownSector+'/3');place.setColor(PAPER);
          for(let i=0;i<sectorMarks.length;i++)sectorMarks[i].node.alpha=i<shownSector?1:.25;
        }
      }
      lap.setText(TRIAL_TEXT[lang].mode);
      placeGroup.scaleX=placeGroup.scaleY=1;
    }else{
      if(kart.place!==lastRank){lastRank=kart.place;rankAt=now;}
      place.setText(t().place[kart.place-1]??'');place.setColor(RANK[kart.place-1]??PAPER);
      const bump=view.reducedMotion?1:1+.065*Math.sin(clamp((now-rankAt)/.38)*Math.PI);
      pos(placeGroup,rankCenter.x-rankW*bump/2,rankCenter.y-rankH*bump/2);placeGroup.scaleX=placeGroup.scaleY=bump;
      lap.setText(t().lap+' '+Math.max(1,kart.lap)+'/'+game.laps);
    }
    time.setText(raceClock(kart.finished?kart.finishTime:game.time));
    coins.setText(kart.coins+'/'+DRIVE.coinLimit);coins.setColor(kart.coins>=DRIVE.coinLimit?GOLD:PAPER);
    speed.setText(Math.round(Math.abs(kart.speed)*3.6));speedUnit.setText(t().kmh);
    const sf=clamp(Math.abs(kart.speed)/55);speedFill.node.scaleX=speedBarW*sf;speedBoost.node.scaleX=speedBarW*sf;
    show(speedFill.node,kart.boost<=0);show(speedBoost.node,kart.boost>0);
    itemName='';
    if(!trial&&kart.roulette>0){
      const next=Math.floor(now*12);if(advance&&next!==tick){tick=next;audio?.play('roulette',{tick});}
      const item=ITEMS[ITEM_KEYS[Math.max(0,tick)%ITEM_KEYS.length]];
      itemIcon.setText(item.icon);itemCount.setText('');itemName=item.name[lang];fade(itemPulse.node,view.reducedMotion ? .8 : .6+.35*Math.sin(now*15));
    }else if(!trial&&kart.item&&ITEMS[kart.item]){
      const item=ITEMS[kart.item];itemIcon.setText(item.icon);itemCount.setText(kart.itemCount>1?'×'+kart.itemCount:'');
      itemName=item.name[lang];fade(itemPulse.node,.82);
    }else{itemIcon.setText('');itemCount.setText('');fade(itemPulse.node,0);}
    show(empty,!itemName);
    const itemKey=controls.get('item'),armed=!trial&&!!kart.item&&kart.roulette<=0;
    if(armed!==itemKey.armed){itemKey.armed=armed;itemKey.paint(itemKey.binding.held);}
    const hints=t().driveHints,source=device();
    show(useGroup,armed&&!kart.finished);
    useHint.setText(armed?hints[source+'Item']:'');useName.setText(armed?itemName:'');
    show(itemKey.icon,!armed);armedIcon.setText(armed?itemIcon.text:'');
    const turbo=!kart.drifting&&now<turboUntil,level=turbo?turboLevel:kart.driftLevel;
    const showDrift=kart.drifting||turbo||(game.state==='race'&&!kart.finished);
    const boosting=!kart.drifting&&kart.boost>0;
    displayLevel=level;show(driftGroup,showDrift);
    if(showDrift){
      driftTitle.setText(turbo?t().popups.turbo[level-1]:boosting?hints.boosting:t().driftTiers[level-1]??t().driftBuild);
      driftTitle.setColor(TIER[level-1]??PAPER);
      const readyHint=kart.speed>DRIVE.driftMinSpeed?hints.armed:hints.speed;
      driftHint.setText(kart.drifting?(level?t().driftRelease:''):boosting?hints.remaining:
        turbo?'':kart.driftReady?readyHint:hints[source]);
      driftBars.forEach(({fill},i)=>{
        const from=DRIVE.driftLevels[i-1]??0,to=DRIVE.driftLevels[i];
        const fraction=boosting?clamp(3*kart.boost/kart.boostDuration-i):
          turbo?Number(i<level):clamp((kart.driftCharge-from)/(to-from));
        fill.node.scaleX=driftBarW*fraction;
      });
    }
    if(advance)hurtAlpha=Math.max(0,hurtAlpha-dt*1.6);
    fade(hurt,hurtAlpha);fade(ink,Math.min(1,(kart.inked||0)/.8));
    fade(flash.node,(view.reducedMotion ? .3 : 1)*(view.flash||0));
    fade(speedLines,kart.boost>0||kart.cloud>0 ? .6 : kart.draft>.3 ? .25 : 0);
    wrong.setText(kart.wrongWay?t().wrongWay:'');fade(wrong.root,kart.wrongWay?(view.reducedMotion?1:.68+.32*Math.sin(now*10)):0);
    if(bannerUntil&&now>=bannerUntil){bannerData=undefined;bannerUntil=0;banner.setText('');}
    show(banner.root,Boolean(bannerData));
    if(bannerData){
      const age=now-bannerStart,kind=bannerData.kind,base=kind==='count'?88:kind==='small'?32:56;
      const swell=view.reducedMotion?1:1+.2*Math.sin(clamp(age/.35)*Math.PI),r=bannerArea;
      const start=kind==='count'||kind==='start-go';
      banner.setColor(kind==='count'?PAPER:GOLD);
      banner.rect(r.x,start?r.y-r.h*.78:r.y,r.w,r.h,start?base*.83*swell:base*swell);
    }
    const showApex=now<apexUntil&&!kart.wrongWay&&!kart.finished;
    fade(apexGroup,showApex?(view.reducedMotion?1:(apexUntil-now)/.2):0);
    animPopups(view.reducedMotion);minimap.update(game);
    if(now-lastPublish>=.25||!advance){host.requestPublish();lastPublish=now;}
  }
  function releaseTouch(){for(const c of controls.values())c.binding.release();}
  root.visible=false;show(apexGroup,false);
  show(driftGroup,false);show(banner.root,false);show(wrong.root,false);fade(hurt,0);fade(ink,0);fade(flash.node,0);fade(speedLines,0);
  for(const p of popups)show(p.label.root,false);
  scope.use({dispose:host.registerLayout(layout)});
  layout();host.requestPublish();
  return {
    setTrack(next){
      if(next===track)return;
      track=next;minimap.setTrack(next);
    },
    startRace(){
      releaseTouch();lastGame=lastView=undefined;now=0;tick=-1;bannerUntil=turboUntil=hurtAlpha=0;turboLevel=0;bannerData=undefined;rankAt=-10;lastRank=0;lastPublish=0;
      apexUntil=0;shownSector=0;show(apexGroup,false);
      for(const p of popups){p.data=undefined;show(p.label.root,false);}
      minimap.reset();for(const l of [place,lap,time,speed,coins,itemIcon,itemCount,driftTitle,driftHint,banner,wrong])l.setText('');
      show(driftGroup,false);show(banner.root,false);show(wrong.root,false);fade(hurt,0);fade(ink,0);fade(flash.node,0);fade(speedLines,0);fade(itemPulse.node,0);
      show(useGroup,false);armedIcon.setText('');show(controls.get('item').icon,true);
      speedFill.node.scaleX=speedBoost.node.scaleX=0;itemName='';displayLevel=0;show(empty,true);root.visible=true;suspended=false;layout();host.requestPublish();
    },
    endRace(){releaseTouch();root.visible=false;syncControls();lastGame=lastView=undefined;host.requestPublish();},
    update(game,view,dt,audio){if(root.visible&&!suspended)refresh(game,view,dt,audio);},
    consume(events,game){
      if(!root.visible||suspended)return;
      const mine=game.human?.index;
      for(const event of events){
        if(event.type==='count')announce({type:'count',n:event.n},.9,'count');
        else if(event.type==='go')announce({type:'go'},.39,'start-go');
        else if(event.kart!==mine)continue;
        else if(event.type==='lap'&&event.final)announce({type:'finalLap'},2.2,'final');
        else if(event.type==='lap')announce({type:'lap',lap:event.lap,laps:game.laps},1.6);
        else if(event.type==='finish')announce({type:'finish'},3,'go');
        else if(event.type==='split'&&event.sector<3)popup({type:'split',sector:event.sector,time:event.time},MINT);
        else if(event.type==='item'&&!trial)announce({type:'item',item:event.item},1.1,'small');
        else if(event.type==='turbo'){turboLevel=event.level;turboUntil=now+.8;}
        // A clean exit also awards a boost in this tick. Announce it once.
        else if(event.type==='apex'){apexUntil=now+1.15;apex.setText(t().popups.apex);}
        else if(event.type==='boost'&&event.source!=='apex'&&t().popups[event.source])popup({type:'popup',key:event.source},GOLD);
        else if(event.type==='overtake')popup({type:'overtake',place:event.place},0x87efb0);
        else if(event.type==='coin'&&event.full)popup({type:'popup',key:'purse'},GOLD);
        else if(event.type==='blocked')popup({type:'popup',key:'blocked'},0x87efb0);
        else if(event.type==='mud')popup({type:'popup',key:'mud'},0xe4b78d);
        else if(event.type==='hit')hurtAlpha=1;
      }
      if(events.length)host.requestPublish();
    },
    setTouchAvailable(value){value=Boolean(value);if(touchRequested!==value){touchRequested=value;layout();}},
    setRacePauseAvailable(value){pauseRequested=Boolean(value);syncControls();},
    setSuspended(value){value=Boolean(value);if(suspended!==value){suspended=value;if(value)releaseTouch();syncControls();}},
    setLanguage(value){
      const next=value==='en'?'en':'zh';if(next===lang)return;lang=next;shownSector=0;speedUnit.setText(t().kmh);
      for(const c of controls.values())c.node.name=controlLabel(c.name);
      if(apexUntil>now)apex.setText(t().popups.apex);
      if(bannerData)banner.setText(textFor(bannerData));
      for(const p of popups)if(p.data)p.label.setText(textFor(p.data));
      if(root.visible&&lastGame)refresh(lastGame,lastView??{},0,undefined,false);
      host.requestPublish();
    },
    releaseTouch,
    // The tester reads snapshots on demand. Do not allocate diagnostic
    // structures and popup arrays on every rendered frame.
    snapshot:()=>({visible:root.visible,language:lang,suspended,track:track.id,trial,
      sector:trial?lastGame?.trialData?.sector:undefined,
      comparison:trial?{caption:comparison.caption.text,value:comparison.value.text}:undefined,
      place:place.text,lap:lap.text,time:time.text,speed:speed.text,coins:coins.text,
      itemIcon:itemIcon.text,itemCount:itemCount.text,itemName,itemHint:useGroup.visible?useHint.text:'',
      drift:{visible:driftGroup.visible,level:displayLevel,charge:lastGame?.human?.driftCharge??0,title:driftTitle.text,hint:driftHint.text},
      banner:bannerData?banner.text:'',wrong:wrong.text,ink:ink.alpha,
      apex:apexGroup.visible?apex.text:'',popups:popups.filter(x=>x.data).map(x=>x.label.text),
      touchControls:Object.fromEntries([...controls].map(([name,c])=>[name,{name:controlLabel(name),held:c.binding.held,available:c.binding.available,
        ...rect(c.x,c.y,c.size,c.size)}])),font:font.info(),map:minimap.info()})
  };
}
