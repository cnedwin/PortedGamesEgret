// A reversible visit. Never edit campaign time, ownership, selection, or saves
// while looking around. A deliberate "enter" is the sole navigation commit.
import { NODES,PROVINCES } from '../data/map.mjs';
import { getLanguage,nm,num } from '../i18n.mjs';
import { placeName,factionName } from '../view/names.mjs';
import { cityScenery } from '../view3d/city-scenery.mjs';
import { fairMapInfo } from './native-fair.mjs';
import { inlay } from './lacquer.mjs';
const say=(zh,en)=>getLanguage()==='en'?en:zh;
const all=Object.keys(NODES).filter(id=>NODES[id].kind==='city');
export const atlasOrder=Object.freeze(Array.from(new Set(['luoyang','changan','xuchang','ye','jianye','chengdu','xiangyang','nanpi','wuwei','dunhuang','ji','nanhai',...all])));
const C={ink:0x0b1d24,edge:0xa58453,text:0xffeac5,gold:0xf5c780,soft:0xc7d8cd};
const skin={panel:C.ink,panelAlpha:.95,text:C.text,button:0x213e40,buttonText:C.text,disabled:0x556061,accent:C.gold,track:0x41504d,radius:2,size:15,dim:.55};
const col=(children,props)=>({type:'panel',layout:'column',width:'fill',height:'fill',gap:0,children,...props});
const row=(children,props)=>col(children,{layout:'row',height:46,gap:4,...props});
const txt=(text,size,height,color,extra)=>({type:'text',width:'fill',height,size,color,text,align:'center',...extra});
export function createTour(app,id){
  if(app.screen!=='play'||app.battle||app.lab||app.dialogOpen||app.game.asking)return null;
  if(!all.includes(id))id=[app.sel?.node,app.homeCity(),app.state.factions[app.state.player].capital].find(k=>all.includes(k))??'luoyang';
  const {map,game}=app;
  const previous={...map.rig.view};
  let panel,frame=0,light=0,ended=false,choosing=false;
  function finish(enter=false){
    if(ended)return;
    ended=true;
    panel?.close();panel=null;
    map.frameCity(null);
    app.screen='play';app.tour=null;
    map.setTerritoryVisible(app.settings.territoryMap);
    if(enter){
      app.setMode(null);
      map.jumpTo(id,app.stageSize.width<app.stageSize.height?52:64);
      app.select({node:id});
    }else{
      map.rig.jumpTo(previous.x,previous.z,previous.d);
      Object.assign(map.rig.view,previous);
    }
    app.hud.refresh(true);
  }
  async function choose(){
    if(choosing)return;
    choosing=true;
    try{
      const value=await game.select(atlasOrder.map(value=>({value,text:placeName(value)+' · '+nm(cityScenery(value))})),
        {value:id,title:say('山川图志 · 七十六城','Gazetteer · 76 cities'),cancel:say('返回','Back')});
      if(!ended&&all.includes(value)){id=value;refresh('list');}
    }finally{choosing=false;}
  }
  function cycle(step){
    id=atlasOrder[(atlasOrder.indexOf(id)+step+atlasOrder.length)%atlasOrder.length];
    refresh(step>0?'next':'prev');
  }
  function refresh(focus){
    if(ended)return;
    const city=NODES[id],node=app.state.nodes[id],fair=fairMapInfo(app.state,id);
    const number=String(atlasOrder.indexOf(id)+1).padStart(2,'0');
    const caption=placeName(id)+ ' · ' +nm(cityScenery(id));
    const who=node.owner?factionName(app.state,node.owner):say('无主','Independent');
    const line=say(...PROVINCES[city.prov])+'   /   '+who+'   /   '+(fair?fair.title:say('人口 ','Pop. ')+num(node.people??city.people));
    const lights=[say('夕照','Dusk'),say('晴昼','Day'),say('暮蓝','Twilight')];
    const views=[say('城郭','City'),say('近景','Close'),say('山河','Land'),say('街巷','Street')];
    map.frameCity({kind:'tour',id,frame,light,motion:!app.calm()&&frame!==2});
    const bind={};
    function button(name,text,tap,props={}){
      const key='tour-'+name;bind[key]={tap:()=>{if(!ended&&!choosing)tap();}};
      return {type:'button',name:key,text,width:'fill',height:46,color:0x1b373a,border:{color:C.edge,width:1},size:14,...props};
    }
    const metrics=app.uiHost.metrics(),available=metrics.safe.width/metrics.uiScale;
    const page=(wide,compact=false)=>{
      const header=row([
        button('prev',say('上城','Prev'),()=>cycle(-1),{width:50}),
        col([txt(caption,wide?20:getLanguage()==='en'?13:16,26,C.gold,{bold:true,fontFamily:getLanguage()==='en'?'Georgia':'KaiTi'}),txt(line,12,20,C.soft)],{height:46}),
        button('next',say('下城','Next'),()=>cycle(1),{width:50})
      ],{anchor:'top',name:'tour-heading',width:wide?600:compact&&available>620?580:'98%',height:58,y:8,color:C.ink,alpha:.9,padding:6,border:{color:C.edge,width:1}});
      const footer=row([
        button('list',number+' / 76',choose),
        button('frame',views[frame],()=>{frame=(frame+1)%views.length;refresh('frame');}),
        button('light',lights[light],()=>{light=(light+1)%3;refresh('light');}),
        button('enter',say('入城','Enter'),()=>finish(true),{color:0x913526}),
        button('back',say('返回','Back'),()=>finish())
      ],{anchor:'bottom',name:'tour-bar',width:wide?530:compact&&available>560?530:'98%',height:58,y:8,padding:6,color:C.ink,alpha:.94});
      return {type:'panel',layout:'free',width:'100%',height:'100%',children:[header,footer]};
    };
    panel?.close();
    panel=game.show({label:caption,skin,root:page(false,true),portrait:page(false),tablet:page(true),tabletPortrait:page(false)},{bind,gamepad:true});
    inlay(game,panel,{'tour-heading':'board','tour-enter':'red','tour-bar':'board'});
    if(focus)panel.focus?.('tour-'+focus);
  }
  app.screen='survey';app.destinationPicker?.cancel();
  app.hud.clearTransient();
  map.setTerritoryVisible(false);
  app.hud.refresh(true);
  try{refresh();}catch(error){finish();throw error;}
  return {get city(){return id;},get view(){return panel;},next:cycle,close:()=>finish(),dispose:()=>finish()};
}
