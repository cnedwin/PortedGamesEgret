import { skin, displayFont, drawIcon, fitDecoration } from './theme.mjs';

import {lozenge} from './inkwork.mjs';

const ink=0x0b1013, ivory=0xfff7e7, gold=0xe6c994;
const text=(name,size,extra={})=>({type:'text',name,text:'',width:'fill',height:size+8,size,color:ivory,align:'left',...extra});
const card=(name,children,extra={})=>({type:'panel',name,children,...extra});
const layout=(upright,tablet=false)=>({type:'panel',width:'fill',height:'fill',children:[
 card('scene-card',[
   text('scene-location',tablet?21:18,{fontFamily:displayFont,bold:true,anchor:'left',x:43,width:tablet?172:148}),
   text('coordinates',14,{semantic:false,visible:false})
 ],{anchor:'top-left',width:tablet?222:196,height:tablet?62:54}),
 card('notice-card',[text('scene-notice',17,{align:'center',anchor:'center'})],
   {anchor:'top',y:65,width:upright?'94%':'76%',height:42}),
 card('context-card',[
   card('hint-ribbon',[text('scene-hint',15,{align:'center',height:24,anchor:'center'})],
     {anchor:'bottom',width:'fill',height:38}),
   text('scene-event',14,{anchor:'top',align:'center',color:gold,height:22})
 ],{anchor:'bottom',y:upright?216:9,width:upright?'92%':tablet?280:240,height:60})
]});
function wash(g,width,height) {
 const x=width/2,y=height/2;
 g.beginRadialGradientFill(x,y,x+14,[
   {offset:0,color:ink,alpha:.88},{offset:.63,color:ink,alpha:.62},{offset:1,color:ink,alpha:0}
 ],height*.76).drawEllipse(-14,-height*.26,width+28,height*1.52).endFill();
}
function decorateHud(view) {
 fitDecoration(view,'scene-card',(g,w,h)=>{
   g.beginLinearGradientFill(0,0,w,0,[
     {offset:0,color:ink,alpha:.96},{offset:.57,color:0x192c2c,alpha:.88},{offset:1,color:ink,alpha:0}
   ]).drawRect(0,5,w,h-10).endFill();
   for(const y of [7,h-7])g.beginLinearGradientFill(0,0,w*.87,0,[
     {offset:0,color:gold,alpha:.72},{offset:1,color:gold,alpha:0}
   ]).drawRect(0,y,w*.87,1).endFill();
   g.beginFill(0x873625).drawCircle(23,h/2,14).endFill();
   drawIcon(g,'compass',23,h/2,22,gold,1.55);
   lozenge(g,23,h/2-14,2,gold);
 });
 fitDecoration(view,'hint-ribbon',wash);
 fitDecoration(view,'notice-card',wash);
}
const staticUi = Object.freeze({
 "點選移動、武學或其他回合指令":"Choose movement, skill or another command",
 "選擇移動、武學或其他指令 · 滑鼠選格，或用方向鍵與 Enter":"Choose a command · point or use arrow keys and Enter",
 "這格不在可選範圍 · 請選高亮格":"Outside range · select a highlighted tile",
 "點高亮格選擇 · 預覽後點「確定」":"Tap a highlighted tile, then Confirm",
 "點選高亮格子 · 方向鍵選格 · Enter 確認 · Esc 取消":"Select a highlighted tile · Enter confirms · Esc cancels",
 "自動戰鬥中 · 再點「自動」恢復手動":"Automatic · tap Auto to resume manual play",
 "自動戰鬥中 · Tab 恢復手動":"Automatic · Tab resumes manual play",
 "等待行動完成":"Waiting for the action to complete",
 '江湖大地图':'World map', '江湖大地圖':'World map',
 '劇情完成 · 在江湖選單可返回主選單':'Story complete · return through the travel menu',
 '黑帝斯 · 點「對話」可開始試煉':'黑帝斯 · Tap Talk to begin training',
 '黑帝斯 · 按 Enter 開始試煉':'黑帝斯 · Enter to begin training',
 '面向黑帝斯，對話可開始試煉':'Face 黑帝斯 and talk to begin training',
 '點「對話」與面前人物交談':'Tap Talk to speak', 'Enter / 空格與 NPC 對話':'Enter / Space to talk',
 '已到达原作出口':'Reached the exit', '點選地圖尋路，或使用方向鍵移動':'Tap terrain or use the arrows',
 '點擊「繼續」或按 Enter / 空格':'Tap Continue or press Enter / Space',
 '選擇是否邀請加入':'Decide whether to invite the companion', '選擇藥品或暗器':'Choose an item',
 '原作動畫播放中':'Animation playing', '正在寫入自動存檔…':'Saving progress…',
 '正在讀取原作戰場與人物動畫…':'Loading battlefield and character animation…',
 '正在读取原作地图与贴图…':'Loading map and textures…', '正在切换原作场景…':'Changing scene…',
 '正在载入原作地形、建筑和人物贴图…':'Loading terrain, buildings and character art…',
 '經典回合制':'Classic turn-based combat', '點選隊友，再點「確定出戰」':'Select companions and confirm team',
 '選擇出戰隊友 · O 確認':'Select companions · O confirms',
});
export function mapHudWords(name,source,language){
 if(language!=='en')return source;
 if(staticUi[source])return staticUi[source];
 if(name==='coordinates')return source.replace(/^格[點点]\s*/u,'Tile ').replace(/^第 (\d+) 回合 · 剩餘敵人 (\d+\/\d+)/u,'Round $1 · Remaining enemies $2').replace(' · 自動戰鬥',' · Auto');
 if(name==='notice')return source.replace(/^正在載入(.+)的 3D 場景…$/u,'Loading $1 in 3D…').replace(/^遊戲暫停 · /u,'Game paused · ');
 if(name==='hint')return source.replace(/^無法通行 · /u,'Blocked · ').replace(/^點畫面或按繼續 · /u,'Tap or press Continue · ').replace(/^點擊畫面 \/ Enter 繼續 · /u,'Tap or Enter to continue · ');
 if(name==='marker')return source.replace(/^事件 (\d+) 暫停$/u,'Event $1 paused').replace(/^经过事件 (\d+)$/u,'Event $1');
 return source;
}
export function createMapHud(game,{signal,language=()=> 'zh',initial={}}={}) {
 let closed=false,view,covered=false,battleMode=false,walked=false;
 const firstStep=()=>/^(?:點選地圖尋路|Tap terrain|方向鍵|Move with arrows)/u.test(fields.hint.textContent);
 const fields={};
 const update=()=>{if(!closed&&view){view.refresh();game.invalidate?.();}};
 function slot(name,defaultHidden=false){
  let value=String(initial[name]?.textContent??initial[name]??'');
  let hidden=initial[name]?.hidden??defaultHidden;
  return Object.freeze({
   get textContent(){return value},
   set textContent(next){
    const s=String(next??'');
    if(s===value)return;
    if(name==='coordinates'){
      // The runtime and diagnostics still read this value. Only the first
      // real step changes the on-screen map hint.
      const changed=!walked&&/^(?:格[點点]|Tile) /u.test(value)&&/^(?:格[點点]|Tile) /u.test(s);
      value=s;
      if(changed){walked=true;update();}
    }else{value=s;update();}
   },
   get hidden(){return hidden},
   set hidden(next){const v=Boolean(next);if(v!==hidden){hidden=v;update();}}
  });
 }
 for(const name of ['sceneName','coordinates','hint','notice','marker'])fields[name]=slot(name,name==='notice'&&initial.notice===undefined);
 const shown=name=>()=>!fields[name].hidden&&Boolean(fields[name].textContent);
 const words=(name)=>()=>{
  const source=fields[name].textContent;
  // Dynamic source names and narrative are never translated by the UI layer.
  const en=language()==='en';
  if(name==='hint'&&/^(?:點選地圖尋路|Tap terrain)/u.test(source))return en?'Drag to move · Tap to walk':'拖動搖桿 · 輕點尋路';
  if(name==='hint'&&/^(?:無法通行|Blocked) · /u.test(source))return en?'Path blocked':'此路不通';
  if(name==='sceneName'&&!en&&source==='江湖大地图')return '江湖大地圖';
  return mapHudWords(name,source,language());
 };
 const hasHint=()=>shown('hint')()&&!(walked&&firstStep());
 const hasMarker=()=>shown('marker')()&&!/^(?:经过事件|經過事件|Event) \d+$/u.test(fields.marker.textContent);
 const bind={
  'scene-card':{visible:()=>!battleMode&&!covered&&shown('sceneName')()},
  'scene-location':{visible:shown('sceneName'),text:words('sceneName')},coordinates:{visible:()=>false,text:words('coordinates')},
  'notice-card':{visible:shown('notice')},'scene-notice':{text:words('notice')},
  'context-card':{visible:()=>!battleMode&&!covered&&(hasHint()||hasMarker())},'hint-ribbon':{visible:hasHint},'scene-hint':{text:words('hint')},'scene-event':{visible:hasMarker,text:words('marker')}
 };
 view=game.show({label:'Travel status',area:'safe',skin,root:layout(false),portrait:layout(true),tablet:layout(false,true),tabletPortrait:layout(true,true)},{bind,built:decorateHud});
 const close=()=>{if(!closed){closed=true;view.close();signal?.removeEventListener('abort',close);}};
 if(signal?.aborted)close();else signal?.addEventListener('abort',close,{once:true});
 return Object.freeze({...fields,close,refresh:update,setBattleMode(value){const next=Boolean(value);if(next!==battleMode){battleMode=next;update();}},setCovered(value){const next=Boolean(value);if(next!==covered){covered=next;update();}}});
}
