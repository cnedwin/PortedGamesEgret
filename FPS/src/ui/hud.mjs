// The combat interface is entirely native Play. The rules/view remain authoritative.
import { createHudCounters } from './hud-counters.mjs';
import { projectToViewport3D } from '@egret/engine/world3d';
import { registerScreenOccluder } from '@egret/engine/ui';
import { PLACES } from '../level.mjs';
import { MAP_SCALE, MAP_EXTENT, drawMapPlan, createMapMesh } from './hud-map.mjs';
import { MISSION } from '../data.mjs';
import { TEXT } from '../text.mjs';
import { HUD_COLORS as C, newHudState, refreshHudState, applyHudEvent, advanceHudTimers, edgeMarker, eligibleMapEnemy, wrapHudText } from './hud-state.mjs';

const TOUCH_STATUS_Y=108;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const text=(name,width,height,size,color=C.text,align='left',bold=false)=>({type:'text',name,width,height,size,color,align,bold});
const group=(layout,width,height,children,extras={})=>({type:'panel',layout,width,height,children,...extras});
const card=(name,anchor,x,y,width,height,children,extras={})=>({type:'panel',name,anchor,x,y,width,height,layout:'column',gap:3,padding:8,color:C.panel,alpha:.73,children,...extras});
const bar=(name,width,height,color)=>({type:'bar',name,width,height,color});

// One declarative view for text and bars. Touch uses larger logical lettering;
// portrait retains the same named parts in a narrower native layout.
function describe(touch,portrait=false){
 const compact=touch&&!portrait,m=10,sz=compact?16:touch?21:18,line=compact?20:touch?28:24,small=compact?14:touch?17:14;
 const objW=portrait?'63%':compact?256:270, objH=portrait?137:compact?100:124;
 const upH=line*3+14, mapD=portrait?142:touch?162:170;
 const row=(children,height=line)=>group('row','fill',height,children,{gap:5,align:'center'});
 const objective=card('objective','top-left',m,m,objW,objH,portrait?[
  text('objectiveTitleP','fill',20,16,C.text,'left',true),row([text('objectiveTailP','fill',18,15,C.text,'left',true),text('clock',56,18,15,C.dim,'right')],18),...Array.from({length:3},(_,i)=>text('terminal_'+i,'fill',23,19))
 ]:[row([text('objectiveTitle','fill',line,16,C.text,'left',true),text('clock',54,line,14,C.dim,'right')]),...Array.from({length:3},(_,i)=>text('terminal_'+i,'fill',line,compact?15:sz))],
   compact?{gap:2,padding:7,alpha:.78}:{});
 const uplink=card('uplink','top-left',m,objH+m+5,objW,upH,[row([text('uplinkLabel','fill',line,sz,C.cyan,'left',true),text('uplinkTime',70,line,small,C.text,'right')]),bar('uplinkValue','fill',7,C.cyan),text('uplinkHint','fill',line,small,C.dim)]);
 const vitals=card('vitals','bottom-left',m,8,portrait?'46%':touch?'23%':248,Math.round((touch?76:88)),[
  row([bar('armorBar','fill',8,C.cyan),text('armor',48,18,small,C.cyan,'right',true)],18),row([bar('healthBar','fill',9,C.accent),text('health',48,20,small,C.text,'right',true)],20),
  row([text('bandages','30%',18,small,C.accent),text('grenades','30%',18,small,C.text),text('value','fill',18,small,C.gold,'right')],18)
 ],{padding:6,gap:2});
 const ammo=touch?card('ammo','top-right',64,portrait?235:TOUCH_STATUS_Y,portrait?170:174,62,[
  text('weapon','fill',17,small,C.dim,'right'),row([text('ammoCount','fill',24,26,C.text,'right',true),text('reserve',72,24,sz,C.dim,'right')],24),
  row([text('ammoNote','fill',13,14,C.gold),text('slots',0,0,small,C.dim,'right')],13)
 ],{padding:3,gap:1}):card('ammo','bottom-right',m,8,225,108,[text('weapon','fill',24,small,C.dim,'right'),row([text('ammoCount','fill',37,37,C.text,'right',true),text('reserve',82,24,sz,C.dim,'right')],37),row([text('ammoNote','fill',20,small,C.gold),text('slots',112,20,small,C.dim,'right')],20)],{padding:5,gap:1});
 const centerW=portrait?'90%':touch?'48%':480;
 const progressCard=(name,label,value,y,color)=>portrait?card(name,'bottom-left',m,name==='prompt'?145:87,'46%',52,[text(label+'P0','fill',17,14,C.text,'center',true),text(label+'P1','fill',17,14,C.text,'center',true),bar(value,'fill',6,color)],{padding:4,gap:1}):card(name,'bottom',0,y,centerW,line+14,[text(label,'fill',line,sz,C.text,'center',true),bar(value,'fill',6,color)],{padding:5,gap:2});
 const prompt=progressCard('prompt','promptText','promptValue',touch?133:86,C.gold),busy=progressCard('busy','busyText','busyValue',touch?91:44,C.accent);
 // On a phone, keep captions in the space between the two lower HUD zones.
 // Use the real safe width for wrapping so the scene's center remains clear.
 const comms=touch||portrait?card('comms',portrait?'center':'bottom',0,portrait?65:8,
   portrait?'92%':'48%',portrait?98:80,[
    text('speaker','fill',portrait?17:16,portrait?15:14,C.gold,'left',true),
    ...Array.from({length:4},(_,i)=>text('commsP'+i,'fill',portrait?17:14,portrait?15:14,C.text,'left'))
   ],{alpha:.68,padding:4,gap:portrait?1:0})
   :card('comms','bottom',0,87,'55%',52,[
    row([text('speaker',74,21,15,C.gold,'center',true),text('comms0','fill',21,15,C.text)],21),
    text('comms1','fill',21,15,C.text,'center')],{alpha:.52,padding:4,gap:1});
 const warning=card('warning','top',0,touch?35:54,portrait?'88%':300,line+16,[text('warn','fill',line,sz,C.red,'center',true)],{alpha:.91});
 const feedW=portrait?'72%':touch?300:340;
 const feed=card('feed',touch?'top-left':'top-right',m,touch?objH+upH+17:mapD+22,feedW,5*(line-2)+20,Array.from({length:5},(_,i)=>text('feed_'+i,'fill',line-2,small,C.text)),{padding:4,gap:1,alpha:0});
 const loot=card('loot','left',m,portrait?60:30,portrait?'73%':touch?290:300,9*(line-6)+12,Array.from({length:9},(_,i)=>text('loot_'+i,'fill',line-6,small,C.text)),{padding:3,gap:0,alpha:0});
 // Native variants require the same named part schema. The inactive orientation's
 // text continuations stay explicitly hidden and cannot receive input.
 const spare=portrait?['objectiveTitle','promptText','busyText']:['objectiveTitleP','objectiveTailP','promptTextP0','promptTextP1','busyTextP0','busyTextP1'];
 spare.push(...(touch||portrait?['comms0','comms1']:['commsP0','commsP1','commsP2','commsP3']));
 return {type:'panel',name:'combatHUD',width:'fill',height:'fill',layout:'free',children:[objective,uplink,vitals,ammo,prompt,busy,comms,warning,feed,loot,...spare.map(name=>({...text(name,0,0,12),visible:false}))]};
}
function splitLine(words,limit){const chars=Array.from(words);if(chars.length<=limit)return[words,''];let cut=limit;for(let i=limit-1;i>Math.floor(limit*.65);i--)if(/[\s，。；、！？,.!?;]/.test(chars[i])){cut=i+1;break;}return[chars.slice(0,cut).join('').trim(),chars.slice(cut).join('').trim()];}
function bindings(state){const textKey=key=>({text:s=>s[key]??''});const groupLabel=(zh,en)=>s=>s.lang==='zh'?zh:en;const bind={combatHUD:{label:groupLabel('行动界面','Operation HUD')},objective:{label:groupLabel('任务目标','Mission objective')},vitals:{label:groupLabel('状态','Vitals')},ammo:{label:groupLabel('装备','Equipment')},objectiveTitle:{text:s=>s.landscapeTitle??s.title,label:s=>s.title},objectiveTitleP:{text:s=>s.portraitTitleLines?.[0]??''},objectiveTailP:{text:s=>s.portraitTitleLines?.[1]??''},clock:textKey('clock'),uplink:{visible:s=>s.uplinkVisible,label:groupLabel('终端状态','Terminal status')},uplinkLabel:textKey('uplinkLabel'),uplinkTime:textKey('uplinkTime'),uplinkHint:textKey('uplinkHint'),uplinkValue:{value:s=>s.uplinkValue,color:s=>s.uplinkColor},armorBar:{value:s=>s.armorValue},healthBar:{value:s=>s.healthValue,color:s=>s.healthColor},armor:{text:s=>s.armor,label:s=>(s.lang==='zh'?'护甲 ':'Armor ')+s.armor},health:{text:s=>s.health,label:s=>(s.lang==='zh'?'生命 ':'Health ')+s.health},bandages:textKey('bandages'),grenades:textKey('grenades'),value:textKey('value'),weapon:textKey('weapon'),ammoCount:{text:s=>s.ammo,color:s=>s.ammoColor},reserve:textKey('reserve'),ammoNote:textKey('ammoNote'),slots:{text:s=>s.slots,visible:s=>!s.touch},prompt:{visible:s=>s.promptVisible,label:groupLabel('互动提示','Interaction prompt')},promptText:textKey('promptText'),promptValue:{value:s=>s.promptValue},busy:{visible:s=>s.busyVisible,label:groupLabel('当前进度','Current progress')},busyText:textKey('busyText'),busyValue:{value:s=>s.busyValue,color:s=>s.busyColor},comms:{visible:s=>s.commsLeft>0,label:groupLabel('无线电讯息','Radio message')},speaker:textKey('speaker'),comms0:{text:s=>s.commsLines?.[0]??''},comms1:{text:s=>s.commsLines?.[1]??''},warning:{visible:s=>s.warnLeft>0,label:groupLabel('警示','Warning')},warn:textKey('warnText'),feed:{visible:s=>s.feed.some(r=>r.ttl>0),label:groupLabel('行动记录','Event feed')},loot:{visible:s=>s.loot.some(r=>r.ttl>0),label:groupLabel('获得物资','Collected items')}};
 for(let i=0;i<4;i++)bind['commsP'+i]={text:s=>s.portraitCommsLines?.[i]??''};for(const key of ['promptText','busyText'])for(let i=0;i<2;i++)bind[key+'P'+i]={text:s=>s[key+'Lines']?.[i]??''};
 for(let i=0;i<3;i++)bind['terminal_'+i]={text:s=>s.terminals[i].text,color:s=>s.terminals[i].done?C.accent:s.terminals[i].live?C.gold:C.cyan};
 for(const [name,rows]of [['feed',state.feed],['loot',state.loot]])for(let i=0;i<rows.length;i++)bind[name+'_'+i]={text:s=>s[name][i].text,color:s=>s[name][i].color,visible:s=>s[name][i].ttl>0};return bind;
}
const drawRect=(g,x,y,w,h,c,a=1)=>{g.beginFill(c,a).drawRect(x,y,w,h).endFill();};
const drawRing=(g,x,y,r,c,a=1,w=1.5)=>{g.lineStyle(w,c,a).drawCircle(x,y,r).lineStyle(0);};
const fillCircle=(g,x,y,r,c,a=1)=>g.beginFill(c,a).drawCircle(x,y,r).endFill();
const poly=(g,p,c,a=1)=>{g.beginFill(c,a).moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.lineTo(p[0],p[1]).endFill();};

// Avoid the engine's setter validation in unchanged frames. Exact comparisons
// preserve subpixel motion and small changes in opacity.
function show(node,on){if(node.visible!==on)node.visible=on;}
function place(node,x,y){if(node.x!==x)node.x=x;if(node.y!==y)node.y=y;}
function opacity(node,value){if(node.alpha!==value)node.alpha=value;}

export function createCombatHud(play,{camera,stage,settings,actions={}}){
 const state=newHudState();let lang=settings.lang??'zh',t=TEXT[lang]??TEXT.en,visible=false,touch=false,disposed=false,view,hintKey='';const hints=play.hints([]);state.lang=lang;
 const sprite=(parent=play.ui)=>{const s=play.sprite(undefined,parent);s.touchEnabled=false;s.touchChildren=false;return s;};
 const root=sprite(),vignette=sprite(root),scope=sprite(root),cross=sprite(root),hit=sprite(root),hurtLayer=sprite(root),markerLayer=sprite(root),compass=sprite(root),mapRoot=sprite(root);
 scope.name='marksman-eyepiece';
 root.visible=false;scope.visible=false;hit.visible=false;vignette.visible=false;
 const hurt=state.hurt.map(()=>{const red=sprite(hurtLayer),blue=sprite(hurtLayer);red.visible=blue.visible=false;return{red,blue,active:null};});
 const counters=createHudCounters(play);
 const compassTape=sprite(compass),needle=sprite(compass);
 // Clip one translated strip. Its 15-degree spacing only changes on resize.
 const ticks=sprite(compassTape);
 const dirs={zh:['北','东北','东','东南','南','西南','西','西北'],en:['N','NE','E','SE','S','SW','W','NW']};
 const bearings=(dirs[lang]??dirs.en).map(word=>play.text(word,{x:0,y:13,size:15,color:C.text,bold:true,align:'center',layer:compassTape}));
 const compassDots=sprite(compass);
 const bearingText=counters.create('000°',{x:0,y:46,size:11,color:C.dim,bold:true,align:'center',layer:compass});
 // A static, native vector minimap plan. Circular clip preserves the existing information extent.
 const mapBack=sprite(mapRoot),mapWindow=sprite(mapRoot),mapMask=sprite(mapRoot),mapOrbit=sprite(mapWindow),mapWorld=sprite(mapOrbit),mapRim=sprite(mapRoot),mapNorth=play.text('N',{x:0,y:0,size:16,color:C.accent,bold:true,align:'center',baseline:'middle',layer:mapRoot});
 const plan=sprite(mapWorld),at=v=>v*MAP_SCALE;
 drawMapPlan(plan.graphics);
 const dotPools={};const dotStyles={terminal:[C.cyan,5],relay:[C.gold,6],pad:[C.accent,7],crate:[0xffbf33,2.5],enemy:[C.red,3.5],grenade:[C.text,3]};
 const makeDot=kind=>{const s=sprite(plan),[color,r]=dotStyles[kind];fillCircle(s.graphics,0,0,r,color);s.visible=false;return s;};
 for(const [kind,n]of Object.entries({terminal:3,relay:2,pad:1,crate:PLACES.crates.length,enemy:MISSION.maxAlive,grenade:16}))dotPools[kind]=Array.from({length:n},()=>makeDot(kind));
 const mapMesh=createMapMesh(play,mapWorld,dotStyles,Object.values(dotPools).reduce((n,pool)=>n+pool.length,0));
 const mapCount={},dotKinds=Object.keys(dotPools),previousCount={};let mapAt=-1,mapRadius=84;
 // The orbit maps MAP_EXTENT to the outer radius for all layouts. Keep any
 // circle that can overlap the inner mask, plus a margin for edge sampling.
 // A moving dot wholly outside must not dirty the on-demand UI surface.
 let useMesh=false;
 const reach2={};
 for(const kind of dotKinds)reach2[kind]=((MAP_EXTENT+dotStyles[kind][1]+2)/MAP_SCALE)**2;
 function dot(kind,x,z,p){
  const i=mapCount[kind],pool=dotPools[kind];if(i>=pool.length)return;
  mapCount[kind]=i+1;
  const s=pool[i],dx=x-p.x,dz=z-p.z;
  if(dx*dx+dz*dz>reach2[kind]){if(!useMesh)show(s,false);return;}
  if(useMesh)mapMesh.dot(kind,at(x),at(z));
  else {place(s,at(x),at(z));show(s,true);}
 }
 function drawMap(game,yaw,time,relay){
  // Keep the fallback display list cold while the map mesh has its texture.
  mapMesh.begin();useMesh=mapMesh.ready(mapRadius);
  for(const kind of dotKinds){
   if(!useMesh)previousCount[kind]=plan.visible?(mapCount[kind]??0):dotPools[kind].length;
   mapCount[kind]=0;
  }const p=game.player;
  const rotation=yaw*180/Math.PI;
  if(mapOrbit.rotation!==rotation)mapOrbit.rotation=rotation;
  place(mapWorld,-at(p.x),-at(p.z));
  for(const terminal of game.terminals)if(!terminal.done)dot('terminal',terminal.x,terminal.z,p);
  if(relay)dot('relay',relay.x,relay.z,p);
  if(relay?.fork)dot('relay',relay.fork.x,relay.fork.z,p);
  if(game.terminalsDone===game.terminals.length)dot('pad',PLACES.helipad.x,PLACES.helipad.z,p);
  for(const crate of game.crates)if(!crate.opened)dot('crate',crate.x,crate.z,p);
  for(const enemy of game.enemies)if(eligibleMapEnemy(enemy))dot('enemy',enemy.x,enemy.z,p);
  if(Math.floor(time*8)%2)for(const grenade of game.grenades)dot('grenade',grenade.x,grenade.z,p);
  if(!useMesh)for(const kind of dotKinds)for(let i=mapCount[kind];i<previousCount[kind];i++)show(dotPools[kind][i],false);
  const batched=mapMesh.draw(at(p.x),at(p.z),yaw,mapRadius);
  if(plan.visible===batched){plan.visible=!batched;mapWindow.mask=batched?undefined:mapMask;}
  place(mapNorth,Math.sin(yaw)*(mapRadius-12),-Math.cos(yaw)*(mapRadius-12));
 }
 // Pool world markers and their compass equivalents, preserving only old marker conditions.
 const markers=[],point=[0,0,0],projection={x:0,y:0,depth:0,inFront:false,onScreen:false},edge={};
 const makeMarker=(color,letter,compassOn)=>{const node=sprite(markerLayer),glyph=sprite(node);
  // Plain crate markers have neither a letter nor a distance readout.
  if(letter)play.text(letter,{x:0,y:-2,size:17,color:0x102027,bold:true,align:'center',baseline:'middle',layer:node});
  const distance=compassOn?counters.create('',{x:0,y:18,size:15,color:C.text,bold:true,align:'center',layer:node}):undefined;
  poly(glyph.graphics,[0,-14,14,0,0,14,-14,0],color,.96);node.visible=false;let onCompass;if(compassOn){onCompass=sprite(compassDots);poly(onCompass.graphics,[0,-7,7,0,0,7,-7,0],color);play.text(letter,{x:0,y:-1,size:9,color:0x102027,align:'center',baseline:'middle',bold:true,layer:onCompass});onCompass.visible=false;}const m={node,glyph,distance,onCompass,wasEdge:false,lastMeters:-1};markers.push(m);return m;};
 const terminalMarkers=['A','B','C'].map(letter=>makeMarker(C.cyan,letter,true));
 const forkMarker=makeMarker(C.cyan,'◆',true);
 const relayMarker=makeMarker(C.gold,'◇',true),padMarker=makeMarker(C.accent,'▲',true);
 const crateMarkers=Array.from({length:PLACES.crates.length},()=>makeMarker(0xffbf33,'',false));
 let bearing,compassWidth=340,stamp='',crossGap,hitShapeColor,screen,safe;
 function marker(m,x,y,z,on,eye){
  show(m.node,on);if(!on){if(m.onCompass)show(m.onCompass,false);return;}
  point[0]=x;point[1]=y;point[2]=z;projectToViewport3D(camera,point,screen.width,screen.height,projection);edgeMarker(projection,screen,safe,25,edge);place(m.node,edge.x,edge.y);
  if(edge.edge!==m.wasEdge){m.wasEdge=edge.edge;m.glyph.alpha=edge.edge ? .72 : 1;}
  if(m.onCompass){
   const dx=x-eye.x,dz=z-eye.z,meters=Math.round(Math.hypot(dx,dz));
   if(meters!==m.lastMeters){m.node.scaleX=m.node.scaleY=meters<5?.63:meters<12?.82:1;m.lastMeters=meters;m.distance.text=meters+' m';}
   let turn=Math.atan2(dx,-dz)*180/Math.PI-bearing;turn=((turn+540)%360)-180;
   const shown=Math.abs(turn)<=80;show(m.onCompass,shown);
   if(shown)place(m.onCompass,turn*compassWidth/160,36);
  }
 }
 function layout(){screen=play.screen;safe=play.safe;const portrait=play.orientation==='portrait'||safe.height>safe.width,x=screen.x,y=screen.y,w=screen.width,h=screen.height,cx=x+w/2,cy=y+h/2;
  const uiScale=play.uiScale??1,stageScale=play.browser.screen.scale||1;
  if(stamp&&stamp.uiScale===uiScale&&stamp.stageScale===stageScale&&stamp.x===x&&stamp.y===y&&stamp.w===w&&stamp.h===h&&stamp.sx===safe.x&&stamp.sy===safe.y&&stamp.sw===safe.width&&stamp.sh===safe.height&&stamp.portrait===portrait)return;
  stamp={x,y,w,h,uiScale,stageScale,sx:safe.x,sy:safe.y,sw:safe.width,sh:safe.height,portrait};syncHints();
  cross.x=hit.x=hurtLayer.x=cx;cross.y=hit.y=hurtLayer.y=cy;vignette.x=x;vignette.y=y;const g=vignette.graphics;g.clear();g.beginRadialGradientFill(w/2,h/2,w*.7,[{offset:0,color:0x690e15,alpha:0},{offset:.52,color:0x690e15,alpha:0},{offset:1,color:0x690e15,alpha:.88}],h*.7).drawRect(0,0,w,h).endFill();
  // Retained geometry for the circular scope. No screen-sized raster or texture.
  scope.x=cx;scope.y=cy;const sg=scope.graphics;sg.clear();sg.smoothing=0;
  // The two coincident stops form the edge of the eyepiece. The final
  // colour covers even the far corners on an ultrawide display.
  const r=Math.min(w,h)*.475;
  sg.beginRadialGradientFill(0,0,r,[
   {offset:0,color:0x080b0c,alpha:0},{offset:.88,color:0x080b0c,alpha:0},
   {offset:1,color:0x080b0c,alpha:.24},{offset:1,color:0x080b0c,alpha:.96}
  ]).drawRect(-w/2,-h/2,w,h).endFill();
  sg.smoothing=.5;
  drawRing(sg,0,0,r,0x0a1819,1,3);drawRect(sg,-r,0,r*2,1,0x15201e,.72);drawRect(sg,0,-r,1,r*2,0x15201e,.72);fillCircle(sg,0,0,1.5,C.text,.9);
  const arcR=Math.min(w,h)*.34;for(const q of hurt)for(const [node,color]of [[q.red,C.red],[q.blue,C.cyan]]){const ag=node.graphics;ag.clear();ag.lineStyle(5,color,.78).drawArc(0,0,arcR,-Math.PI*.72,-Math.PI*.28).lineStyle(0);}
  bearing=undefined;compassWidth=Math.min(portrait?safe.width*.64:touch?safe.width*.29:safe.width*.28,340);compass.x=safe.x+safe.width/2;compass.y=safe.y+(portrait?320:8);compassTape.clipRect={x:-compassWidth/2,y:0,width:compassWidth,height:30};needle.graphics.clear();poly(needle.graphics,[-4,-1,4,-1,0,6],C.accent);drawRect(needle.graphics,-.6,3,1.2,24,C.text,.3);
  ticks.graphics.clear();
  for(let i=-6;i<=6;i++)drawRect(ticks.graphics,i*15*compassWidth/160-.7,0,1.4,5,C.dim,.8);
  // Scale the whole map together to preserve its coverage and circular mask.
  mapRadius=portrait?63:touch?78:82;
  const mapFit=touch&&!portrait?Math.min(1,(TOUCH_STATUS_Y-4)*uiScale/(mapRadius*2+10),120/stageScale/(mapRadius*2+10)):1;
  mapRoot.scaleX=mapRoot.scaleY=mapFit;
  mapRoot.x=safe.x+safe.width-(mapRadius+10)*mapFit;
  mapRoot.y=safe.y+(mapRadius+10)*mapFit+(portrait&&touch?72/Math.max(.1,stageScale):0);
  mapOrbit.scaleX=mapOrbit.scaleY=mapRadius/MAP_EXTENT;mapBack.graphics.clear();fillCircle(mapBack.graphics,0,0,mapRadius,0x10181d,.86);mapMask.graphics.clear();fillCircle(mapMask.graphics,0,0,mapRadius-2,0xffffff);mapMask.visible=false;if(plan.visible)mapWindow.mask=mapMask;void mapMesh.prepare(mapRadius);mapAt=-1;mapRim.graphics.clear();drawRing(mapRim.graphics,0,0,mapRadius-1,C.dim,.68,1.7);poly(mapRim.graphics,[0,-8,5,6,0,3,-5,6],C.text);
 }
 // Each retained shape changes only when its own displayed geometry changes.
 // Invisible hit geometry is prepared immediately before it first becomes visible.
 function pattern(){const k=Math.max(3,state.gap);if(k!==crossGap){crossGap=k;const g=cross.graphics;g.clear();for(const [x,y,w,h]of [[-k-7,-.8,6,1.6],[k+1,-.8,6,1.6],[-.8,-k-7,1.6,6],[-.8,k+1,1.6,6]])drawRect(g,x,y,w,h,C.text,.9);fillCircle(g,0,0,1.05,C.text,.96);}
  if(state.hitLeft>0&&state.hitColor!==hitShapeColor){hitShapeColor=state.hitColor;hit.graphics.clear();hit.graphics.lineStyle(2.2,state.hitColor,.94);for(const [sx,sy]of [[-1,-1],[1,-1],[-1,1],[1,1]])hit.graphics.moveTo(sx*5,sy*5).lineTo(sx*11,sy*11);hit.graphics.lineStyle(0);}
 }
 function syncHints(){const allowed=visible&&!touch&&play.safe.width>=720&&play.safe.height>=400, key=allowed?lang:'';if(key===hintKey)return;hintKey=key;hints.set(allowed?[{action:lang==='zh'?'背包':'Backpack',key:'Tab'},{action:lang==='zh'?'暂停':'Pause',key:'Escape'}]:[]);}
 // Name only the actual painted HUD faces. Feed/loot are transparent containers
 // and the minimap/markers/crosshair are not rectangular panels.
 const paintedCards={objective:['任务目标','Mission objective'],uplink:['终端状态','Terminal status'],vitals:['状态','Vitals'],ammo:['装备','Equipment'],prompt:['互动提示','Interaction prompt'],busy:['当前进度','Current progress'],comms:['无线电讯息','Radio message'],warning:['警示','Warning']};
 let paintClaims=[];
 function releasePaintClaims(){for(const claim of paintClaims)claim.dispose();paintClaims=[];}
 function registerPaintedCards(built){
  // A portrait/tablet variant creates new Sprites. The native built callback
  // reconnects each registration to the actual face, not its semantic group.
  releasePaintClaims();
  for(const [name,labels] of Object.entries(paintedCards)){
   const face=built.get(name);
   paintClaims.push(registerScreenOccluder(face,{name:()=>labels[lang==='zh'?0:1],rect:()=>{
    const {width,height}=built.rect(name),inset=Math.min(10,width/4,height/4);
    return{x:inset,y:inset,width:width-2*inset,height:height-2*inset};
   }}));
  }
 }
 // The Play scope may be closed without an explicit HUD.dispose() call.
 play.scope.use({dispose:releasePaintClaims});
 function makeView(){releasePaintClaims();view?.close();view=play.show({label:'Operation HUD',area:'safe',root:describe(touch),portrait:describe(touch,true)},{state,bind:bindings(state),built:registerPaintedCards});if(visible)view.show();else view.hide();}
 makeView();layout();
 return {
  update(game,dt,eye){if(disposed)return;advanceHudTimers(state,dt);if(!visible)return;
   const active=game.transfer()??null,relay=active?.relay;refreshHudState(state,game,t,touch,active);
   layout();
   // Native view plans use UI units, while world markers use stage units.
   const portrait=play.orientation==='portrait',width=safe.width/(play.uiScale??1);
   if(state.commsKey!==state.commsText||state.wrapWidth!==width||state.wrapPortrait!==portrait||state.wrapTouch!==touch){
    state.commsKey=state.commsText;state.wrapWidth=width;state.wrapPortrait=portrait;state.wrapTouch=touch;
    if(portrait||touch)state.portraitCommsLines=wrapHudText(state.commsText,Math.max(120,portrait?width*.92-14:width*.48-10),portrait?15:14);
    else state.commsLines=splitLine(state.commsText,lang==='zh'?34:64);
   }
   if(portrait){
    const key=[width,state.title,state.promptText,state.busyText].join('/');
    if(key!==state.portraitTextKey){
     state.portraitTextKey=key;
     state.portraitTitleLines=wrapHudText(state.title,Math.max(130,width*.63-23),16);
     for(const k of ['promptText','busyText'])state[k+'Lines']=wrapHudText(state[k],Math.max(100,width*.46-13),14);
    }
   }
   pattern();
   opacity(cross,state.crossAlpha);show(cross,state.crossAlpha>.02);show(scope,state.scope);
   show(hit,state.hitLeft>0);opacity(hit,Math.min(1,state.hitLeft*12));
   opacity(vignette,state.vignette);show(vignette,state.vignette>.002);
   for(let i=0;i<hurt.length;i++){
    const a=state.hurt[i],q=hurt[i],node=a.ttl>0?(a.armor?q.blue:q.red):null;
    if(q.active!==node){if(q.active)q.active.visible=false;if(node)node.visible=true;q.active=node;}
    if(node){const angle=-a.bearing*180/Math.PI;if(node.rotation!==angle)node.rotation=angle;opacity(node,Math.min(1,a.ttl/.45));}
   }
   const heading=(((-eye.yaw*180/Math.PI)%360)+360)%360;
   if(heading!==bearing){
    bearing=heading;
    const rounded=Math.round(bearing)%360;
    if(rounded!==state.lastBearing){state.lastBearing=rounded;bearingText.text=String(rounded).padStart(3,'0')+'°';}
    const base=Math.round(bearing/15)*15;
    ticks.x=(base-bearing)*compassWidth/160;
    for(let i=0;i<bearings.length;i++){
     const label=bearings[i],angle=(i*45-base+540)%360-180;
     const shown=Math.abs(angle)<=90;
     show(label,shown);
     if(shown)label.x=(base+angle-bearing)*compassWidth/160;
    }
   }
   if(mapAt<0||game.t-mapAt>=1/24||game.t<mapAt){mapAt=game.t;drawMap(game,eye.yaw,game.t,relay);}
   camera.updateViewMatrices();
   for(let i=0;i<terminalMarkers.length;i++){
    const target=game.terminals[i];
    marker(terminalMarkers[i],target?.x,1.7,target?.z,!!target&&!target.done&&(!active||active===target),eye);
   }
   const fork=relay?.fork;
   marker(forkMarker,fork?.x,1.25,fork?.z,Boolean(fork),eye);
   marker(relayMarker,relay?.x,1.25,relay?.z,Boolean(relay),eye);
   marker(padMarker,PLACES.helipad.x,1.2,PLACES.helipad.z,game.terminalsDone===game.terminals.length,eye);
   for(let i=0;i<crateMarkers.length;i++){
    const c=game.crates[i],p=game.player;
    marker(crateMarkers[i],c?.x,.9,c?.z,!!c&&!c.opened&&Math.hypot(c.x-p.x,c.z-p.z)<13,eye);
   }
  },
  handle(event){if(!disposed)applyHudEvent(state,event,t);},
  reset(){
   // Invalidate derived values while retaining the native binding and object shape.
   for(const key of Object.keys(state))state[key]=undefined;
   Object.assign(state,newHudState(),{touch,lang});mapAt=-1;bearing=undefined;
   for(const m of markers){show(m.node,false);if(m.onCompass)show(m.onCompass,false);}
  },
  setVisible(on){if(visible===!!on)return;visible=!!on;root.visible=visible;visible?view.show():view.hide();syncHints();},setTouch(on){on=!!on;if(touch===on)return;touch=on;state.touch=on;stamp='';makeView();layout();},setLanguage(next){lang=TEXT[next]?next:'en';t=TEXT[lang];state.lang=lang;for(let i=0;i<bearings.length;i++)bearings[i].text=dirs[lang][i];bearing=undefined;state.commsKey='';syncHints();},
  snapshot(){return{visible,touch,lang,objective:state.title,clock:state.clock,health:Number(state.health),armor:Number(state.armor),ammo:Number(state.ammo),reserve:state.reserve,weapon:state.weaponKey,prompt:state.promptVisible,scope:state.scope,mapDots:{...mapCount},markerCount:markers.filter(m=>m.node.visible).length,root:screen&&{...screen},state:{...state,feed:state.feed.map(r=>({...r})),loot:state.loot.map(r=>({...r}))}};},
  dispose(){if(disposed)return;disposed=true;mapMesh.dispose();counters.dispose();releasePaintClaims();hints.dispose();view.close();play.remove(root);}
 };
}
