// A presentation-only roster. Selection, queued orders and the simulation clock
// remain owned by the battle controller and are never changed here.
import {inlay} from './lacquer.mjs';

export function studyRoster(units,side,selected){
  const ids=units.filter(u=>!u.gone&&u.pos>=0&&u.side===side).map(u=>u.id);
  let at=Math.max(0,ids.indexOf(selected));
  return {get current(){return ids[at]},step(n){
    if(ids.length)at=(at+n+ids.length)%ids.length;
    return ids[at];
  }};
}

export function showStudy(host,roster,title,words,show,leave){
  const {game}=host;
  const skin={panel:0x0c2029,panelAlpha:.96,text:0xffe9ba,button:0x213e40,buttonText:0xffeacf,accent:0xe8ba72,radius:2,size:14};
  let panel,shot=0;
  const lenses=[words('临阵','Ranks'),words('近观','Detail'),words('全军','Group')];
  function step(n){
    show(roster.step(n),shot);
    panel.refresh();
  }
  const bind={'battle-study-lens':{text:()=>lenses[shot],tap:()=>{shot=(shot+1)%lenses.length;step(0);}},
    'battle-study-prev':{tap:()=>step(-1)},'battle-study-next':{tap:()=>step(1)},
    'battle-study-title':{text:()=>title(roster.current)},'battle-overview':{tap:()=>leave(true)},'battle-study-back':{tap:()=>leave(false)}};
  const button=(name,text,width)=>({type:'button',name:'battle-'+name,text,height:46,width,size:14,color:0x213e40});
  const metrics=host.metrics(),available=metrics.safe.width/metrics.uiScale;
  function page(wide,compact=false){
    return {type:'panel',layout:'free',width:'100%',height:'100%',children:[
      {type:'panel',name:'study-bar',layout:'row',anchor:'bottom',height:58,width:wide?600:compact&&available>620?580:'98%',padding:6,y:7,
        gap:3,color:0x0c2029,alpha:.97,children:[
        button('study-prev','‹',46),
        {type:'text',name:'battle-study-title',text:title(roster.current),size:wide?18:14,width:'fill',height:46,bold:true,align:'center',color:0xf5cf8c},
        button('study-next','›',46),
        button('study-lens',lenses[shot],wide?78:60),
        button('overview',words('俯视','Wide'),wide?86:54),
        button('study-back',words('返回','Back'),wide?86:54)
      ]}
    ]};
  }
  panel=game.show({label:words('阅阵 · 暂停','Inspect · Paused'),skin,root:page(false,true),tablet:page(true),tabletPortrait:page(false),portrait:page(false)},{bind,gamepad:true});
  inlay(game,panel,{'study-bar':'board','battle-study-back':'red'});
  return {panel,close(){panel.close();}};
}
