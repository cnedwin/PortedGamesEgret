// The native page descriptions do not own simulation state; every control invokes
// the same command used by the world controller. All layouts use the safe view box.
import { retreatRows } from './rite-ui.mjs';
import { currentVisit } from '../core/rites.mjs';
import { ART_BY_ID, ARTS, CLASSES, CLASS_KEYS, levelOf, unmetNeeds } from '../data/arts.mjs';
import { DIFFICULTIES, FOCUSES, RELICS, SCENARIOS } from '../data/extras.mjs';
import { BUILDINGS, ECONOMY } from '../data/goods.mjs';
import { HOUSE_RULES, TALENTS, WANDERERS } from '../data/jianghu.mjs';
import { PLACES, PLACE_BY_ID, RESOURCE_NAMES, RESOURCES } from '../data/places.mjs';
import { RANKS, SECTS, SECT_BY_ID } from '../data/sects.mjs';
import { chronicleEntries } from '../core/extras.mjs';
import { APT_NAMES, STAT_NAMES, prowess } from '../core/persons.mjs';
import { QUALITIES, RANKINGS, qualityOf, rankingLabel, rankingValue } from '../core/disciples.mjs';
import { TOURNEY, eligible as tourneyEligible, nextTourney } from '../core/tourney.mjs';
import { BOOK_LEVEL, TEACH_LEVEL, bookOffers, commonArts, heldArts } from '../core/library.mjs';
import { SEAT_PLOTS } from '../core/seat-layout.mjs';
import { SHOP_LIMIT, beds, ledger, membersOf, openingPeaceYears, openingProtection, placesOf, residents, strength, upgradeAvailability, usedCells } from '../core/world.mjs';
import { seatCamera } from '../view/camera-mode.mjs';
import { journeyLink, journeyRows } from './journey-ui.mjs';
import { prologue } from './opening.mjs';
import { text, button, row, col, scroll, image, ink, space, bar, field, choice, COLORS, TITLE_FONT } from './native-kit.mjs';

const C={...COLORS,red:COLORS.vermillion,green:COLORS.jade,line:COLORS.edge,night:COLORS.deep};
const SERIF=TITLE_FONT;
const n = value => Math.round(value ?? 0).toLocaleString('en-US');
const heading = (title, props={}) => text(title,{size:24,height:34,bold:true,fontFamily:SERIF,color:C.ink,...props});
const caption = (value, props={}) => text(value,{size:15,height:46,lines:2,color:C.muted,...props});
const copy = (value, lines=2, props={}) => text(value,{size:17,height:Math.max(30,Math.ceil((props.size??17)*1.5)*lines+2),lines,color:C.ink,...props});
const action = (label,act,data={},props={}) => button(label, act, data, {kind:'paper',height:48, ...props});
const tab = (label,act,data,active,props={}) => action(label,act,data,{role:'tab',selected:active,...props});
const inkTab=(label,act,data,active,props={})=>tab(label,act,data,active,{kind:'scene',border:{color:active?C.goldLight:C.sea,width:1},...props});
const sceneAction=(label,act,data={},props={})=>action(label,act,data,{kind:'scene',...props});
const primary = (label,act,data={},props={}) => action(label,act,data,{kind:'primary',...props});
const warn = (label,act,data={},props={}) => action(label,act,data,{kind:'danger',color:C.red,textColor:C.cream,...props});
const facts = (label,value) => row([text(label,{size:15,width:'38%',height:'fill',color:C.muted}),text(String(value),{width:'fill',height:'fill',bold:true,align:'right'})],{height:34,gap:8,padding:4});
const listRows = (items, empty='暂无记录。') => items.length?items:[caption(empty)];
const transparent = (children, props={}) => col(children,{layout:'free',width:'100%',height:'100%',...props});
const batches = (items, columns) => {
  const rows = [];
  for(let i=0;i<items.length;i+=columns) { const children=items.slice(i,i+columns); rows.push(row(children,{height:48,gap:6,...(children.every(item=>item.role==='tab')?{role:'tablist'}:{})})); }
  return rows;
};
const strip = (items, columns=2) => batches(items,columns);
// Images in a native view are aspect-fit. Supply a covering frame so a
// tall safe area keeps the gate and the courier in the visible part of the art.
const backdrop=(ctx,name,mode)=>{
  const src=ctx.helpers.sceneUrl(name);
  if(!src)return col([],{width:'100%',height:'100%',anchor:'center',color:C.dark});
  const {width:w,height:h}=ctx.viewport??{width:1280,height:800};
  const height=Math.ceil(Math.max(h,w*9/16))+2,width=Math.ceil(height*16/9);
  return image(src,{name:'scene-backdrop',width,height,anchor:'center',x:name==='title'&&upright(mode)?-Math.round((width-w)*.34):0});
};
const portrait = (ctx,p,view='bust',props={}) => {
  const url=ctx.helpers.faceUrl(p,view);
  return url?image(url,{label:p?.name??'',width:72,height:96,...props}):
    text(ctx.ui.language==='en'?'◇':p?.name?.slice(0,1)??'？',{size:30,fontFamily:SERIF,color:C.goldLight,width:64,height:64,...props});
};
const choiceRows=(label,change,value,options,props={}) => choice(label,change,{},value,options,{height:48,...props});
const qName=p=>QUALITIES[qualityOf(p)]?.name??'—';
const secNames=['全部','掌门','长老','亲传','内门','外门','杂役'];
const plotLabel=i=>'第 '+(i+1)+' 块地 · '+(SEAT_PLOTS[i].x<0?'西侧':'东侧');
function layouts(build){return {root:build('wide'),portrait:build('portrait'),tablet:build('tablet'),tabletPortrait:build('tabletPortrait')};}
const upright=mode=>mode==='portrait'||mode==='tabletPortrait';
const large=mode=>mode==='tablet'||mode==='tabletPortrait';
function framedHeading(part){
  return row([ink('seal',25),{...part,width:'fill',height:36,color:C.cream,bold:true,fontWeight:700},
    ink('world',26)],{height:44,padding:4,gap:9,align:'center',color:C.deep});
}
function windowPanel(children, mode, {staged=false}={}) {
  const [first,...rest]=children;
  const content=first?.type==='text'?[framedHeading(first),...rest]:children;
  return col(content,{card:true,color:C.paper,alpha:.98,border:{color:C.bronzeLine,width:1},padding:7,gap:6,
    width:staged?(upright(mode)?'96%':large(mode)?394:334):upright(mode)?'96%':'91%',
    height:staged?(upright(mode)?'42%':large(mode)?'69%':'60%'):(large(mode)||upright(mode)?'74%':'61%'),
    anchor:staged&&!upright(mode)?'bottom-right':'bottom',y:62,x:staged&&!upright(mode)?10:0});
}
function scrollBody(children){return scroll(children,{width:'100%',height:'fill',name:'page-rows',gap:7,padding:3});}
function pageHeader(title,description,body,mode,{actions=[]}={}) {
  return windowPanel([heading(title),scrollBody([copy(description,2),...actions,...body])],mode);
}

function title(ctx,mode) {
  const {ui,music}=ctx, narrow=upright(mode), short=mode==='wide',en=ui.language==='en';
  const depth=Math.ceil((ctx.viewport?.height??800)*(narrow?.8:1.02));
  const language=(word,id)=>inkTab(word,'language',{language:id},(en?'en':'zh')===id,
    {height:44,size:14,kind:'scene',color:(en?'en':'zh')===id?C.jade:C.deep,
      border:{color:(en?'en':'zh')===id?C.goldLight:C.deep,width:1}});
  const height=short?272:narrow?364:396;
  const titleHeight=short?82:narrow?90:116;
  const logo=en?text('Wulin',{size:short?66:86,height:titleHeight,color:C.cream,fontFamily:SERIF,bold:true,align:'center'}):
    ink('wulin','fill',{height:titleHeight,label:'武林天下',semantic:undefined});
  return transparent([backdrop(ctx,'title',mode),
    ink('mist',depth,{visible:!narrow,anchor:'left'}),ink('dusk',depth,{visible:narrow,anchor:'bottom'}),
    col([
      row([ink('seal',short?20:25),text('大昭 · 承和元年',{size:short?14:16,height:26,color:C.goldLight,fontFamily:SERIF,width:en?234:114,bold:true})],
        {height:26,gap:10,justify:'center',align:'center'}),
      logo,ink('line','fill',{height:18}),
      text(en?'The edict falls. The gate stands.':'禁武令已下。山门未闭。',{size:short?16:18,height:30,color:C.paper,fontFamily:SERIF,align:'center'}),
      space({height:'fill'}),
      row([primary('开创新局','page',{page:'prologue'},{name:'start-story',height:short?48:56,size:short?18:21,fontFamily:SERIF}),
        sceneAction('载入存档','sheet',{kind:'load'},{height:short?48:56,size:short?17:19,fontFamily:SERIF,border:{color:C.bronzeLine,width:1}})],
        {height:short?48:56,gap:10}),
      row([sceneAction(music.on&&music.unlocked?'静音背景音乐':'开启背景音乐','title-music',{}, {height:44,size:14,color:C.deep,border:{color:C.deep,width:1}}),
        row([language('中文','zh'),language('English','en')],{height:44,gap:2,role:'tablist',width:'fill'})],{height:44,gap:8}),
    ],{width:narrow?'88%':short?320:396,height,anchor:narrow?'bottom':'left',
      x:narrow?0:short?26:Math.round((ctx.viewport?.width??1280)*.065),y:narrow?30:0,gap:short?3:9})
  ]);
}
function prologuePage(ctx,mode) {
  const {ui}=ctx,chapter=prologue[ui.prologue],last=ui.prologue===prologue.length-1;
  const english=ui.language==='en',compact=upright(mode),short=mode==='wide';
  const p={portraitId:chapter.portrait,name:chapter.speaker};
  const lines=english?(compact?11:5):compact?6:3;
  const size=compact?16:18;
  return transparent([backdrop(ctx,chapter.scene,mode),
    col([
      row([ink('seal',28),heading(chapter.chapter,{size:compact?22:26,color:C.goldLight,height:34}),
        text('第 '+(ui.prologue+1)+' 幕 / '+prologue.length,{size:15,color:C.goldLight,width:96,height:34,align:'right'})],
        {height:36,gap:10,align:'center'}),
      bar((ui.prologue+1)/prologue.length,{height:2,color:C.vermillion}),
      scrollBody([row([portrait(ctx,p,'bust',{width:compact?65:100,height:compact?94:128}),
        col([text(chapter.speaker,{size:17,bold:true,color:C.goldLight,height:25}),copy(chapter.line,lines,{size,color:C.paper})],
          {width:'fill',height:'fill',gap:5})],{height:Math.max(128,lines*Math.ceil(size*1.5)+34),gap:12})]),
      row([sceneAction('返回标题','page',{page:'title'},{size:14}),sceneAction('跳过序章','skip-prologue',{}, {size:14}),
        primary(last?'踏入江湖':'继续','prologue-next',{}, {size:17})],{height:48,gap:8})
    ],{card:true,color:C.deep,alpha:.94,border:{color:C.bronzeLine,width:1},padding:short?9:14,gap:short?4:8,
      width:compact?'96%':large(mode)?'82%':'95%',height:compact?(english?446:340):short?'78%':english?320:278,anchor:'bottom',y:short?8:18})
  ]);
}

function sectPage(ctx,mode) {
  const {ui,helpers:h}=ctx;
  const sect=SECT_BY_ID[ui.chosen], seat=PLACE_BY_ID[sect.seat], own=ui.founding;
  const tall=upright(mode), spacious=large(mode)&&!tall;
  const en=ui.language==='en',tight=mode==='wide';
  const selections=SECTS.map(s=>tab((own?PLACE_BY_ID[s.seat].name:s.name)+(en?'':' · '+(own?CLASSES[s.main].name:PLACE_BY_ID[s.seat].name)),'choose-sect',{sect:s.id},s.id===sect.id,{
    size:tall?14:16,fontFamily:SERIF}));
  const founder=own?{portraitId:'founder-male',name:'开山掌门'}:h.founder(sect);
  const info=col([
    heading(own?seat.name:sect.name,{color:C.goldLight,height:32,size:23}),
    caption(seat.name+' · '+(own?'立派之地':'总舵'),{color:C.goldLight,height:22,lines:1,size:14}),
    copy(own?'以此地的山门和武学为基础，另立门派。':'掌门 · '+sect.leader.name+'（'+sect.leader.age+' 岁）',2,{color:C.paper,size:15}),
    copy(sect.role+' · 主修'+CLASSES[sect.main].name+'，兼修'+CLASSES[sect.second].name,3,{color:C.paper,size:14})
  ],{width:'fill',height:spacious?190:184,gap:3,color:C.deep,alpha:.94,padding:7});
  const summary=col([
    portrait(ctx,founder,'full',{width:spacious?'100%':tall?100:84,height:spacious?'fill':'100%'}),
    info
  ],{layout:spacious?'column':'row',width:tall?'100%':'41%',height:tall?190:'fill',gap:4,
    color:C.deep,alpha:spacious?.48:.93,name:'sect-profile'});
  const chooser=col([
    row([ink('seal',26),heading('立足江湖',{size:tight?22:26,height:32})],{height:32,align:'center',gap:9}),
    row([tab('接掌门派','choose-founding',{own:'false'},!own),tab('自立门户','choose-founding',{own:'true'},own)],{height:48,gap:8,role:'tablist'}),
    scroll([
      ...(own?[field('门派名号','own-name',ui.ownName,{maxLength:6}),field('掌门姓名','own-leader',ui.ownLeader,{maxLength:6}),caption('择一处山门作为起点',{height:26,lines:1})]:[]),
      ...strip(selections,2)
    ],{name:'sect-selection',height:'fill',padding:1,gap:spacious?10:5})
  ],{width:'fill',height:'fill',color:C.paper,alpha:.97,padding:tight?6:12,gap:spacious?14:6});
  return transparent([backdrop(ctx,'world',mode),
    col([
      row([chooser,summary],{layout:tall?'column':'row',width:'fill',height:'fill',gap:8}),
      row([sceneAction('返回序章','page',{page:'prologue'}),primary('定下传承','sect-next')],{height:48,gap:8})
    ],{color:C.deep,alpha:.7,border:{color:C.goldLight,width:1},padding:8,gap:8,
      width:tall?'96%':spacious?'81%':'94%',height:spacious?Math.min(628,(ctx.viewport?.height??800)*.94):'95%',anchor:'center'})
  ]);
}
function legacyPage(ctx,mode) {
  const {ui}=ctx,sect=SECT_BY_ID[ui.chosen],en=ui.language==='en',tall=upright(mode),short=mode==='wide';
  const founder=ui.founding?{portraitId:'founder-male',name:'开山掌门'}:ctx.helpers.founder(sect);
  const seat=[ui.founding?ui.ownName.trim():sect.name,ui.founding?ui.ownLeader.trim():sect.leader.name,PLACE_BY_ID[sect.seat].name].join(' · ');
  const option=(enabled,title,desc)=>col([
    tab(title,'succession',{enabled:String(enabled)},ui.succession===enabled,{size:en?14:17,fontFamily:SERIF}),
    caption(desc,{lines:tall?4:3,height:tall?92:70,size:15})
  ],{width:'fill',height:'fill',gap:8});
  const rules=[
    row([option(false,'一代宗师','人物年龄照常增长，年迈不会导致离世。'),
      option(true,'世代传承','年迈的门人可能离世，掌门离世后由门中后继者继任。')],{height:tall?148:126,gap:12}),
    heading('天下局势与对手',{size:19,height:30}),
    choiceRows('开局局势','scenario',ui.scenario,Object.entries(SCENARIOS).map(([id,sc])=>[id,sc.name])),
    copy(SCENARIOS[ui.scenario].does,en?3:2,{size:15,color:C.muted}),
    choiceRows('对手强弱','difficulty',ui.difficulty,DIFFICULTIES.map((d,i)=>[i,d.name])),
    copy('开局有 '+openingPeaceYears(ui.difficulty)+' 年立足期。若先对某派出兵，对方可反击。',3,{size:15,color:C.muted})
  ];
  return transparent([backdrop(ctx,'seat',mode),col([
    row([portrait(ctx,founder,'bust',{width:short?54:85,height:short?52:80}),
      col([heading('山门传承',{size:short?21:25,height:short?28:36,color:C.goldLight}),
        caption(seat,{height:short?24:34,lines:1,color:C.paper})],{width:'fill',gap:0})],
      {height:short?58:88,align:'center',padding:3,color:C.deep,gap:10}),
    scrollBody(rules),row([action('重择门派','sect-back'),primary(ui.founding?'开山立派':'入主山门','new')],{height:48,gap:7})
  ],{card:true,color:C.paper,alpha:.98,border:{color:C.bronzeLine,width:1},padding:10,gap:10,width:tall?'96%':large(mode)?526:'79%',
    height:large(mode)?Math.min(630,(ctx.viewport?.height??800)*.94):'94%',anchor:tall||short?'center':'right',x:tall||short?0:40})]);
}
function zoomLine(act='zoom') {
  return row([sceneAction('＋',''+act,{dir:'in'},{label:'拉近',width:48}),sceneAction('−',act,{dir:'out'},{label:'拉远',width:48}),sceneAction('全景',act,{dir:'reset'},{width:60})],{height:48,gap:5});
}
function zoomTools(ui, mode, act) {
  const position=ui.commandCollapsed ? {anchor:'bottom-right',x:8,y:8}
    : {anchor:upright(mode)?'top-left':'bottom-left',x:8,y:upright(mode)?160:64};
  return col([zoomLine(act)],{width:166,height:48,...position});
}
function sceneTools(ctx,mode,label,children=[]) {
  if(ctx.ui.commandCollapsed){
    // Keep the horizon clear, with a real touch target back to the command card.
    const names=children.find(c=>c._action==='tags');
    const back=sceneAction(ctx.ui.language==='en'?'Back':label,'command-toggle',{},{
      width:92,size:14,color:C.jade,textColor:C.cream,border:{color:C.goldLight,width:1}});
    return row([back,...(names?[{...names,width:108,color:C.deep,textColor:C.cream}]:[])],
      {width:names?204:92,height:48,anchor:'top-left',x:8,y:8,gap:4});
  }
  // The safe width shrinks on a notched landscape display; command cards
  // occupy its right side. Keep all left controls inside that remaining strip.
  const beside = !upright(mode);
  const buttons=children.map(child=>({...child,color:C.deep,textColor:C.cream,border:{color:C.sea,width:1},width:'fill'}));
  return col([row([sceneAction('观景','command-toggle',{}, {width:upright(mode)?88:94,size:14,color:C.jade,textColor:C.cream,border:{color:C.goldLight,width:1}}),...buttons],{height:48,gap:4})],
    {width:upright(mode)?'96%':large(mode)?(children.length>1?346:220):beside?(children.length>1?'46%':'34%'):332,height:48,anchor:'top-left',x:8,y:upright(mode)?106:111});
}
const landmarkNames={
  shaolin:['塔林','Pagodas'],wudang:['太极台','Taiji'],emei:['金顶钟楼','Belfry'],
  huashan:['剑冢','Swords'],gaibang:['义营','Camp'],mingjiao:['圣火坛','Altar'],
  kunlun:['白塔','Stupa'],caobang:['码头','Wharf'],yaowang:['药庐','Herbs'],
  chongsheng:['三塔','Towers'],quanzhen:['碑林','Steles'],tangmen:['机关台','Gears']
};
function scenicTools({ui,picture},mode,school){
  const en=ui.language==='en';
  const light=(en?['Sunset','Night','Dawn','Live time']:['看夕照','看夜灯','看晨曦','随时辰'])[ui.scenicLight??0];
  const sky=(en?['Mist','Rain','After rain','Snow','Clear','Local sky']:['看山雾','看细雨','看雨霁','看飞雪','看晴空','随节气'])[ui.weather??0];
  const hasSubject=!!picture.seat?.subject;
  const next=!ui.scenicFrame||ui.scenicFrame===3?0:ui.scenicFrame===1&&hasSubject?1:2;
  const destination=ui.scenicFrame===3 ? (en?'Return':'回原景') : (landmarkNames[school]??['后院','Garden'])[en?1:0];
  const label=(en?['Hall','Close up','Return']:['看正殿','看人物','回原景'])[next];
  const narrow=upright(mode);
  const options={width:84,size:14,color:C.deep,textColor:C.goldLight,border:{color:C.bronzeLine,width:1}};
  return (narrow?col:row)([sceneAction(light,'scenic-light',{},options),sceneAction(label,'scenic-frame',{},options),sceneAction(destination,'scenic-place',{},options),sceneAction(sky,'scenic-sky',{},options)],
    {width:narrow?84:348,height:narrow?204:48,gap:4,anchor:'bottom-left',x:8,y:8});
}
function seatScreen(ctx,mode) {
  const {world,ui,picture,helpers:h}=ctx, me=h.me(), b=h.books();
  const placeId=ui.place, place=world.places[placeId], spec=PLACE_BY_ID[placeId], sect=SECT_BY_ID[me];
  const here=residents(world,placeId), leader=h.leaderOf(me), accounting=ledger(world,me), mine=placesOf(world,me);
  ui.building=Math.max(0,Math.min(ui.building,place.buildings.length-1));
  const picked=place.buildings[ui.building], kind=BUILDINGS[picked?.kind]??BUILDINGS.hall;
  const expansion=upgradeAvailability(world,me,placeId,ui.building), protection=openingProtection(world);
  const lodging=Math.min(beds(world,placeId),ECONOMY.headcountCap);
  const seat=spec.id===sect.seat?'总舵':'分舵';
  const tabs=[['build','建筑'],['recruit','招贤'+(place.applicants.length?' '+place.applicants.length:'')],['here','此地'],['affairs','事务']].filter(([id])=>h.open(id));
  if(!tabs.some(([id])=>id===ui.seatTab))ui.seatTab='build';
  const build=()=>{
    const cost=kind.cost*((picked?.level??0)+1);
    return [
      col([row([text(kind.name+' · '+(ui.language==='en'?'Lv. '+(picked?.level??0):(picked?.level??0)+' 级'),{width:'fill',height:46,size:17,bold:true,fontFamily:SERIF}),
        picked?.level<kind.max?primary(ui.language==='en'?'Lv. '+(picked.level+1)+' · '+n(cost)+' silver':'升至 '+(picked.level+1)+' 级 '+n(cost)+' 两','upgrade',{index:ui.building},{disabled:!expansion.ok,width:'55%',size:14,height:46}):caption('已满级',{width:'40%',height:46})],{height:46,gap:5}),
        caption(kind.does+' · 占地 '+kind.cells+' 格',{lines:ui.language==='en'?2:1,height:ui.language==='en'?43:24,size:14}),
      ],{padding:7,gap:4,color:C.panel,border:{color:C.edge,width:1}}),
      row([sceneAction('兴建建筑','sheet',{kind:'build'},{color:C.jade}),
        primary(ui.language==='en'?'School trials':'山门会课','sheet',{kind:'rites'},{size:15})],{gap:6,height:48}),
      ...journeyLink(ctx),
      ...(!expansion.ok&&picked?.level<kind.max?[copy(expansion.why,2,{color:C.red})]:[]),
      ...(!['hall','gate'].includes(picked?.kind)?[choiceRows('迁建','plot',picked?.plot??'',[['','由管事安排'],...SEAT_PLOTS.map((_,i)=>[i,plotLabel(i)])])]:[]),
      caption(picture.stage?'点建筑可扩建，点空地上的「＋」可兴建。':'现有建筑',{height:ui.language==='en'?42:24,lines:ui.language==='en'?2:1,size:14}),
      ...strip(place.buildings.map((item,i)=>tab(BUILDINGS[item.kind].name+' '+item.level,'building',{index:i},i===ui.building,{size:14})),ui.language==='en'?2:3),
    ];
  };
  const recruit=()=>[
    copy(ui.language==='en'?
      (leader?leader.name+(leader.place===placeId?' · available to interview':' · '+(PLACE_BY_ID[leader.place]?.name??'Away')):'No leader')+' · '+Math.max(0,lodging-here.length)+' free beds':
      (leader?'你是掌门「'+leader.name+'」'+(leader.place===placeId?'，可在此面试':'，现驻 '+(PLACE_BY_ID[leader.place]?.name??'外地')):'掌门暂缺')+' · 空铺 '+Math.max(0,lodging-here.length)+' 张',2,{size:15}),
    ...listRows(place.applicants.slice(0,4).map((p,i)=>{
      const [apt,score]=Object.entries(p.apt).sort((a,b)=>b[1]-a[1])[0];
      return row([portrait(ctx,p,'bust',{width:62,height:80}),col([
        text(p.name+' · '+qName(p),{height:27,size:18,bold:true}),caption(p.origin+' · '+p.age+'岁 · '+APT_NAMES[apt]+' '+score,{height:43})
      ],{width:'fill',height:'fill',gap:2}),primary('会见','sheet',{kind:'applicant',index:i},{width:68})],{height:96,align:'center',gap:8,card:true,color:C.panel,padding:7,border:{color:C.edge,width:1}});
    }),'榜前无人。威望越高，来投的人越多、资质越好。')
  ];
  const local=()=>[
    heading('此地'),action('驻此 '+here.length+' 人 · 全派 '+accounting.members+' 人','page',{page:'disciples'}),
    facts('建筑用地',usedCells(world,placeId)+' / '+spec.cells),
    facts('厢房床位',here.length+' / '+beds(world,placeId)),
    facts('山下店铺',place.shops+' / '+SHOP_LIMIT),
    facts('掌门',leader?.place===placeId?'在此':PLACE_BY_ID[leader?.place]?.name??'在外'),
    ...RESOURCES.map(key=>facts(RESOURCE_NAMES[key],'●'.repeat(spec.resources[key])+'○'.repeat(3-spec.resources[key]))),
    ...strip([...here].sort((a,b)=>b.rank-a.rank||b.level-a.level).slice(0,14).map(p=>action(p.name,'person',{id:p.id})),2),
    ...(here.length>14?[action('其余 '+(here.length-14)+' 人','page',{page:'disciples'})]:[]),
    choiceRows('此处专精','focus',place.focus??'none',Object.entries(FOCUSES).map(([id,f])=>[id,f.name+'：'+f.does])),
    caption('每间每旬入银 '+ECONOMY.shopIncome.join('–')+' 两，并代售门中出产'),
    primary('开设店铺 '+n(ECONOMY.shopCost)+' 两','shop',{}, {disabled:place.shops>=SHOP_LIMIT})
  ];
  const affairs=()=>[
    heading('门派事务 · 每旬结算'),facts('全派薪俸',accounting.wages+' 两'),facts('商路进项',accounting.trade+' 两'),
    facts('上旬售货',n(b.sold?.goods)+' 两'),facts('朝廷关系',Math.round(b.court)),
    copy('库存　'+RESOURCES.map(key=>RESOURCE_NAMES[key]+' '+Math.round(b.res[key])).join(' · '),3),
    choiceRows('门规','rule',b.rule??'plain',Object.entries(HOUSE_RULES).map(([id,rule])=>[id,rule.name+'：'+rule.does])),
    action('职位 · 任命','sheet',{kind:'offices'}),action('丹房 · 炼药、服药','sheet',{kind:'pills'}),
    copy('散银 '+n(ECONOMY.donation)+' 两，威望 +'+ECONOMY.donationRenown+'（至 '+ECONOMY.donationCeiling+' 为止）',2),
    primary('布施','donate')
  ];
  const location=row([ink('seat',26),heading(spec.name+' · '+seat,{size:ui.language==='en'?15:18,height:38,color:C.cream}),
    text([h.b_status(place,here),h.hourText?.()].filter(Boolean).join(' · '),{size:13,height:38,color:C.goldLight,width:'52%',align:'right'})],
    {height:44,align:'center',padding:5,gap:7,color:C.deep});
  const categories=row(tabs.map(([id,label])=>tab(label,'seat-tab',{tab:id},ui.seatTab===id,{size:ui.language==='en'?13:15,height:44})),
    {height:44,gap:4,role:'tablist'});
  const page=[
    ...strip(mine.length>1?mine.map(id=>tab(PLACE_BY_ID[id].name,'look',{place:id},id===placeId)):[],2),
    ...({build,recruit,here:local,affairs}[ui.seatTab]??build)(),
    ...(protection?.active?[caption('立足期余 '+n(protection.daysLeft)+' 日',{color:C.green,height:25,lines:1})]:[])
  ];
  return transparent([
    ...(!picture.stage&&!picture.loading?[backdrop(ctx,'seat')]:[]),sceneTools(ctx,mode,'山门指令',[...(picture.stage?[action(seatCamera(ui).tags?'隐藏建筑名':'显示建筑名','tags',{},{width:'fill',size:15})]:[]),action(ui.language==='en'?'Handbook':'掌门手札','guide-open',{},{label:'掌门手札',width:'fill',size:15})]),
    ...(picture.stage?[zoomTools(ui,mode)]:[]),
    ...(ui.commandCollapsed&&ui.scenicFrame===2&&ui.watchPair?[col([sceneAction(ui.watchPair.label+(ui.language==='en'?' · Trial':' · 会课'),
      'sheet',{kind:'rites'},{height:46,size:14,color:C.deep,textColor:C.goldLight,border:{color:C.bronzeLine,width:1}})],
      {width:158,height:46,anchor:'top-right',x:8,y:62})]:[]),
    ...(picture.stage&&ui.commandCollapsed?[scenicTools(ctx,mode,place.owner)]:[]),
    ...(!ui.commandCollapsed?[windowPanel([location,categories,scrollBody(page)],mode,{staged:true})]:[])
  ]);
}


/** Keep long lists modest even for a large realm, without hiding any records. */
function paginate(ctx,key,items,make,pageSize=10){
  const count=Math.max(1,Math.ceil(items.length/pageSize));
  const index=Math.min(count-1,Math.max(0,Math.floor(ctx.ui.listPages?.[key]??0)));
  const rendered=items.slice(index*pageSize,(index+1)*pageSize).map((item,i)=>make(item,index*pageSize+i));
  if(count===1)return rendered;
  const nav=()=>row([
    action('上一页','list-page',{key,page:index-1},{disabled:index===0,width:84}),
    text((index+1)+' / '+count,{size:15,height:48,width:'fill',align:'center'}),
    action('下一页','list-page',{key,page:index+1},{disabled:index===count-1,width:84})
  ],{height:48,gap:5});
  return [nav(),...rendered,nav()];
}

const TABLE_KEYS=RANKINGS.map(([key])=>key).filter(key=>!key.startsWith('apt:')&&key!=='age');
function disciples(ctx,mode){
  const {world,ui,helpers:h}=ctx, all=membersOf(world,h.me()), list=h.roster();
  for(const id of ui.batch) if(world.persons[id]?.school!==h.me())ui.batch.delete(id);
  const many=placesOf(world,h.me()).length>1, chips=h.waiting().filter(([, ,people])=>people.length);
  if(ui.only&&!chips.some(([key])=>key===ui.only))ui.only='';
  const ranking=ui.sortKey!=='rank';
  const common=[
    ...(!ui.picking?[row([tab('名牌','roster-view',{view:'cards'},ui.rosterView==='cards'),tab('榜单','roster-view',{view:'table'},ui.rosterView==='table'),action('多选改派','picking')],{height:48,gap:5})]:[]),
    row([primary('一键安排差事','sheet',{kind:'assign'}),action('武学名录','page',{page:'arts'})],{height:48,gap:6}),
    ...strip(chips.map(([key,label,people])=>tab(label+' '+people.length+' 人','only',{only:key},ui.only===key)),2),
    ...(!chips.length?[caption('门中诸事停当，无人待你发落。')]:[]),
    ...(ui.only==='promotable'?[primary('全部晋升','promote-all')]:[]),
    ...(ui.only==='idle'?[primary('为他们安排差事','sheet',{kind:'assign',idle:'true'})]:[]),
    row([field('查找弟子','search-person',ui.search??'',{maxLength:30,width:'56%',size:14}),
      choiceRows('身份','rank-filter',ui.rank,secNames.map(rank=>[rank,rank]),{width:'fill',size:14})],{height:48,gap:6}),
    ...(ui.picking?[
      caption('已选 '+ui.batch.size+' 人 · 点名牌增减'),
      ...strip([action('全选所列','batch-all'),primary('改派差事','sheet',{kind:'batch'},{disabled:!ui.batch.size}),action('清空已选','batch-clear'),action('完成','picking')],2)
    ]:[
      choiceRows('排行','sort',ui.sortKey,[['rank','按身份'],...RANKINGS.map(([key,label])=>[key,'按'+label])]),
      ...(ranking?[action(ui.sortUp?'低 → 高':'高 → 低','sort-dir')]:[]),
      ...(ui.rosterView==='table'?[copy('榜单可按以下指标排行；点击姓名查看完整人物履历。',2,{size:15})]:[])
    ]),
  ];
  const card=(p,i)=>{
    const suffix=(ranking?(i+1)+' · ':'')+p.name+' · '+qName(p)+(p.wounds>.05?' · 伤':'');
    const job=h.jobText(p), art=h.bestArtText(p);
    const line=RANKS[p.rank].name+' · '+p.level+' 级'+(many?' · '+PLACE_BY_ID[p.place].name:'');
    const values=ui.rosterView==='table'&&!ui.picking?TABLE_KEYS.map(key=>rankingLabel(key)+' '+n(rankingValue(p,key))).join(' · '):
      '战力 '+n(prowess(p))+(ranking&&ui.sortKey!=='prowess'?' · '+rankingLabel(ui.sortKey)+' '+n(rankingValue(p,ui.sortKey)):'');
    const selected=ui.picking&&ui.batch.has(p.id),table=ui.rosterView==='table'&&!ui.picking,tall=upright(mode);
    const spacious=large(mode)&&!tall,english=ui.language==='en';
    const detailLines=table?(english?(tall?5:spacious?3:4):(tall?4:spacious?2:3)):(spacious&&!english?1:2);
    const detailHeight=detailLines*23+2,nameHeight=46,summaryHeight=spacious&&!english?28:48,jobHeight=27;
    const cardHeight=nameHeight+summaryHeight+detailHeight+jobHeight+8+4*4+4+12;
    return row([
      col([portrait(ctx,p,'bust',{width:tall?82:122,height:tall?115:140}),
        ...(!ui.picking&&ctx.picture?.stage?[sceneAction('◆ '+p.id+(english?' Find':' 寻人'),'find-pupil',{id:p.id},
          {height:44,size:13,color:C.deep,textColor:C.goldLight,border:{color:C.bronzeLine,width:1}})]:[])],
        {width:tall?82:122,gap:4,align:'center'}),
      col([action((selected?'✓ ':'')+suffix,ui.picking?'batch-toggle':'person',{id:p.id},{name:'disciple-'+p.id,selected,color:selected?C.jade:C.foam,textColor:selected?C.cream:C.ink,border:{color:selected?C.goldLight:C.edge,width:selected?2:1},height:nameHeight,size:17}),
        caption(line+' · '+art,{height:summaryHeight,lines:summaryHeight>28?2:1}),
        copy(values,detailLines,{height:detailHeight,color:C.ink,size:15}),
        caption(job+' · 忠诚 '+n(p.loyalty)+' %',{height:jobHeight,lines:1}),
        bar(Math.max(0,Math.min(1,p.loyalty/100)),{height:8,label:'忠诚',color:p.loyalty<30?C.red:C.green})],
      {width:'fill',height:'fill',gap:4,padding:2})
    ],{height:cardHeight,card:true,color:C.panel,border:{color:C.edge,width:1},align:'center',gap:8,padding:6,name:'disciple-row-'+p.id});
  };
  const filters=scroll([...common],{name:'roster-controls',width:upright(mode)?'100%':'33%',height:upright(mode)?'39%':'100%',gap:6,padding:4,color:C.foam,card:true,border:{color:C.edge,width:1}});
  const entries=scrollBody([text(list.length+' / '+all.length+' 人',{size:16,height:27,bold:true,color:C.gold}),
    ...listRows(paginate(ctx,'roster',list,card,5),'暂无符合条件的弟子。')]);
  return windowPanel([heading('门中弟子',{height:30,size:22}),
    row([filters,{...entries,width:'fill',height:'fill'}],{layout:upright(mode)?'column':'row',height:'fill',gap:8})
  ],mode);
}

function arts(ctx,mode){
  const {world,ui,helpers:h}=ctx, me=h.me(), held=heldArts(world,me), p=h.picked();
  if(!p)return pageHeader('藏经阁','尚无人可修练武学。',[action('返回弟子','page',{page:'disciples'})],mode);
  const shelf=ARTS.filter(a=>held.has(a.id)||p.arts[a.id]>0);
  const list=shelf.filter(a=>ui.artTier==='全部'||a.tier===Number(ui.artTier));
  const chosen=shelf.find(a=>a.id===ui.art)??list[0]??shelf[0];
  const common=commonArts(),got=common.filter(a=>held.has(a.id)).length, offers=bookOffers(world,me);
  const missing=CLASS_KEYS.map(key=>[key,common.filter(a=>a.klass===key&&!held.has(a.id))]).filter(([,entries])=>entries.length);
  const controls=[
    action('返回弟子','page',{page:'disciples'}),
    choiceRows('为谁择艺','arts-person',p.id,membersOf(world,me).sort((a,b)=>b.rank-a.rank||b.level-a.level).map(person=>[person.id,person.name+'（'+RANKS[person.rank].name+'）'])),
    heading('阁中所藏'),
    ...strip(['全部',1,2,3,4,5].map(t=>tab(t==='全部'?t:t+'阶','art-tier',{tier:t},String(ui.artTier)===String(t))),3)
  ];
  const detail=chosen?(()=>{
    const needs=unmetNeeds(p,chosen,held).filter(need=>!(chosen.tier===5&&need==='需闭关领悟'));
    const klass=CLASSES[chosen.klass];
    return [
      heading(chosen.name),facts('阶位',chosen.tier+'阶'),facts('类别',klass.name),
      facts('来历',held.has(chosen.id)?h.artSource(chosen):p.name+'自带，尚不能传授'),
      facts('倚重',klass.attrs.map(key=>STAT_NAMES[key]).join('、')),
      facts(p.name+'已练',levelOf(p.arts[chosen.id]??0)+' 重'),
      ...chosen.moves.map(move=>copy(move.name+'：威力 '+Math.round(move.power)+'，耗内力 '+move.nei+'（'+move.level+' 重解锁）',2)),
      ...(needs.length?[copy(p.name+'尚不能修练：'+needs.join('、'),3,{color:C.red})]:[]),
      primary(chosen.tier===5?'让'+p.name+'闭关领悟':'让'+p.name+'修练','train-art',{id:chosen.id},{disabled:needs.length>0}),
      action('由'+p.name+'著成秘笈','manual',{id:chosen.id},{disabled:levelOf(p.arts[chosen.id]??0)<7}),
      copy((chosen.custom?chosen.founder+'所创。':'')+(h.books().manuals[chosen.id]?'藏经阁有 '+h.books().manuals[chosen.id]+' 重抄本，在有藏经阁之处修练此艺更快。':'练到 '+TEACH_LEVEL+' 重便能传授他人；练至七重可著成秘笈，人不在了书还在。'),4)
    ];
  })():[caption('这一阶阁中尚无所藏。')];
  const offered=offers.map(offer=>{
    const a=ART_BY_ID[offer.id];
    return row([col([text('《'+a.name+'》',{size:18,height:28,bold:true}),caption(CLASSES[a.klass].name+' · '+a.tier+'阶 · 抄本 '+BOOK_LEVEL+' 重',{height:38,size:13,lines:1})],{width:'fill',height:'fill'}),
      action(n(offer.price)+' 两','buy-book',{id:a.id},{width:116,disabled:h.books().silver<offer.price})],{height:76,padding:4,gap:6,card:true,color:C.foam});
  });
  return pageHeader('藏经阁','通用武学已得 '+got+' / '+common.length+' 门，本门绝学 '+ARTS.filter(a=>a.sect===me||a.custom&&held.has(a.id)).length+' 门。未得之艺，要从江湖上寻来。',[
    ...controls,...detail,
    ...listRows(paginate(ctx,'arts',list,a=>tab(a.name+' · '+CLASSES[a.klass].name+' · '+a.tier+'阶','art',{id:a.id},a.id===chosen?.id,{name:'art-'+a.id})),'这一阶阁中尚无所藏。'),
    heading('书贩 · 每季换一批'),...listRows(offered,'这一季书贩手里没有本派用得上的书。'),
    copy('别的门路：友好门派肯代为传授（江湖 · 门派往来 · 求授）；攻下有藏经阁的据点能带走几部；带艺投师的人练到 '+TEACH_LEVEL+' 重即可授徒；江湖奇遇偶有所得。',5),
    heading('未得之艺 · 尚缺 '+(common.length-got)+' 门'),
    ...listRows(missing.map(([key,entries])=>col([text(CLASSES[key].name,{size:18,bold:true,height:28,color:C.gold}),
      ...entries.map(a=>caption(a.tier+'阶 '+a.name,{height:26,lines:1}))],{height:31+entries.length*28,gap:2})), '天下通用的武学，本派已尽数收齐。')
  ],mode);
}

function worldPage(ctx,mode){
  const {world,ui,picture,helpers:h}=ctx,me=h.me();
  const unlocked=h.open('world');
  ui.mapPlace??=SECT_BY_ID[me].seat;
  const spec=PLACE_BY_ID[ui.mapPlace], place=world.places[spec.id], owner=SECT_BY_ID[place.owner], deal=h.placeDeal(spec.id);
  const guard=place.owner?residents(world,spec.id):[], relation=owner&&owner.id!==me?Math.round(h.books().relations[owner.id]):null;
  const actionsFor=unlocked?{
    mine:[primary('前往此处山门','look',{place:spec.id,go:'1'})],
    far:[caption('不与本派据点相邻，鞭长莫及。')],
    open:[primary('开设分舵（'+n(ECONOMY.settleCost??1500)+'两）','sheet',{kind:'settle',place:spec.id})],
    foe:[primary('商议出兵','sheet',{kind:'march',place:spec.id}),action('馈赠 500 两','gift',{sect:place.owner})]
  }[deal.kind]:deal.kind==='mine'?[primary('前往此处山门','look',{place:spec.id,go:'1'})]:[];
  const trial=currentVisit(world);
  const host=owner&&trial?.guest===owner.id&&owner.seat===spec.id;
  const detail=[
    copy(spec.note,ui.language==='en'?2:1,{size:15}),
    ...(host&&trial.receipt?.reply==='explore'?retreatRows(world,spec.id,ui.language==='en'):[]),
    ...journeyRows(ctx),
    ...(host?[action(ui.language==='en'?'Visiting school · Trials':'本季访客 · 山门会课','sheet',{kind:'rites'})]:[]),
    ...actionsFor,
    ...(!unlocked?[copy(ui.language==='en'?'Browse only. Branches, gifts and campaigns unlock after the first 10 days or first objective.':'先观览天下：首旬或完成首项要务后，开放分舵、馈赠和出兵。',ui.language==='en'?4:2,{size:15,color:C.gold})]:[]),
    facts('地块容量',spec.cells+' 格'),facts('物产',RESOURCES.filter(key=>spec.resources[key]>=2).map(key=>RESOURCE_NAMES[key]).join('、')||'平平'),
    ...(owner?[facts('守卫',guard.length+' 人 · 战力 '+n(strength(guard)))]:[]),
    ...(relation!==null?[facts('与本派关系',relation)]:[]),
    facts('与本派',{mine:spec.id===SECT_BY_ID[me].seat?'本派总舵':'本派分舵',far:'未接壤',open:'接壤',foe:'接壤'}[deal.kind]),
    heading('通达据点'),
    ...spec.roads.map(id=>action(PLACE_BY_ID[id].name+' · '+(SECT_BY_ID[world.places[id].owner]?.name??'无主'),'place',{place:id})),
    heading('天下据点'),
    ...paginate(ctx,'strongholds',PLACES,s=>tab(s.name+' · '+(SECT_BY_ID[world.places[s.id].owner]?.name??'无主'),'place',{place:s.id},s.id===ui.mapPlace,{name:'stronghold-'+s.id}))
  ];
  const model=(picture.stage||picture.loading)&&ui.map3d;
  if(!model){
    const url=ctx.helpers.sceneUrl('world');
    const zoom=Math.max(1,Math.min(3,ui.map?.zoom??1));
    const map=url?image(url,{name:'map-painting',width:zoom>1?(upright(mode)?393:large(mode)?1280:873)*zoom:'100%',height:zoom>1?(upright(mode)?852:large(mode)?800:393)*zoom:'100%',anchor:'center',x:ui.map?.x??0,y:ui.map?.y??0}):backdrop(ctx,'world');
    // Picture-based fallback is selectable via the same stronghold controls. The
    // painting itself stays underneath, leaving room for the native commands.
    return transparent([map,sceneTools(ctx,mode,'据点详情',[
      ...(picture.stage?[action('改看沙盘','mapmode',{}, {width:112})]:[]),
      ...(unlocked&&h.open('diplomacy')?[action('门派往来','sheet',{kind:'diplomacy'},{width:112})]:[])
    ]),
    zoomTools(ui,mode,'mapzoom'),
    ...(!ui.commandCollapsed?[windowPanel([heading(spec.name+' · '+(owner?.name??'无主'),{size:20}),scrollBody(detail)],mode,{staged:true})]:[])]);
  }
  return transparent([
    sceneTools(ctx,mode,'据点详情',[action('画卷','mapmode',{},{width:78}),...(unlocked&&h.open('diplomacy')?[action('门派往来','sheet',{kind:'diplomacy'},{width:130})]:[])]),
    zoomTools(ui,mode),
    ...(!ui.commandCollapsed?[windowPanel([heading(spec.name+' · '+(owner?.name??'无主'),{size:20}),scrollBody(detail)],mode,{staged:true})]:[])
  ]);
}

function battlePage(ctx,mode){
  const {world,ui,helpers:h}=ctx, me=h.me();
  if(!ui.fight){
    const targets=PLACES.filter(spec=>h.placeDeal(spec.id).kind==='foe');
    const party=h.marchParty(), next=nextTourney(world), hopeful=tourneyEligible(world,me)[0], last=ui.lastFight;
    const body=[
      heading('可攻之敌'),caption('我方可战 '+party.length+' 人 · 战力 '+n(strength(party))),
      ...listRows(targets.map(spec=>action(spec.name+' · '+SECT_BY_ID[world.places[spec.id].owner].name+' · 守 '+residents(world,spec.id).length+' 人 · 战力 '+n(strength(residents(world,spec.id))),'sheet',{kind:'march',place:spec.id},{size:15})), '四邻皆无他派据点。'),
      heading('擂台 · 每三十日一开'),copy('让一名弟子登擂，与过路的好手单打独斗。胜则扬名，负则带伤。',3),
      primary('选人登擂','duel'),heading('论剑大会 · 每 '+TOURNEY.every+' 年一届'),
      copy('第 '+next.edition+' 届定于'+h.dayText(next.day)+'，还有 '+n(next.day-world.day)+' 日。各派遣一名弟子出战（亲传及以下，掌门、长老与江湖奇人不得下场），夺魁者门派威望 +'+TOURNEY.renown[0]+'、得银 '+n(TOURNEY.silver[0])+' 两，另赠一部本派所缺的秘笈。',6),
      ...(hopeful?[copy('眼下门中最有望者：'+hopeful.name+'（'+RANKS[hopeful.rank].name+' · 战力 '+n(prowess(hopeful))+'）。',3)]:[]),
      ...paginate(ctx,'tourney-history',[...(world.tourneys??[])].reverse(),r=>copy('第 '+r.edition+' 届 · 魁首 '+SECT_BY_ID[r.champion.sect].name+' '+r.champion.name+(r.mine?' · 本派 '+r.mine.name+'：'+r.mine.place:' · 本派未出战'),3),3),
      ...(last?[heading('上一战 · '+last.title),copy(last.verdict,4),...paginate(ctx,'battle-report',last.lines.slice(-8),line=>copy(line,3),4)]:[])
    ];
    return pageHeader('眼下无战事','可出兵攻打与本派据点相邻的他派据点。出战最多十人，伤重者不上阵。',body,mode);
  }
  const {arena,title,heads,lines,side:mine}=ui.fight,battle=arena.battle;
  const army=i=>{
    const units=battle.units.filter(unit=>unit.side===i),left=units.filter(unit=>!unit.down&&!unit.fled);
    const hp=units.reduce((sum,unit)=>sum+(unit.down||unit.fled?0:unit.hp),0),max=units.reduce((sum,unit)=>sum+unit.hpMax,0);
    return row([portrait(ctx,heads[i].person,'bust',{width:44,height:44}),
      col([text(heads[i].name+' '+left.length+' / '+units.length,{size:15,height:23,color:C.paper,bold:true}),bar(max?hp/max:0,{height:10,label:heads[i].name+'兵力',color:i===mine?0x5fad87:0xca5d46})],
      {width:'fill',height:'fill',gap:2})],{width:'fill',height:46,gap:5,padding:2});
  };
  const clock=String(Math.floor(battle.time/60)).padStart(2,'0')+':'+String(Math.floor(battle.time%60)).padStart(2,'0');
  const marked=battle.units.find(u=>u.id===battle.orders[mine].focus&&!u.down);
  const controls=[
    inkTab(arena.paused?'继续':'暂停','fight-pause',{},arena.paused),
    ...[1,2,4].map(s=>inkTab(s+'×','fight-speed',{speed:s},s===arena.speed&&!arena.paused,{width:48})),
    primary(battle.rallied[mine]>0?'号令中':'号令','fight-rally',{}, {disabled:battle.rallied[mine]!==0})
  ];
  const secondary=[
    ...[['attack','攻'],['even','衡'],['defend','守']].map(([id,label])=>inkTab(label,'fight-stance',{stance:id},battle.stances[mine]===id,
      {label:({attack:'攻势加一成，防御减一成',even:'攻守均衡',defend:'防御加一成，攻势减一成'})[id],width:50})),
    sceneAction('速决','fight-skip'),warn('撤退','sheet',{kind:'retreat'},{disabled:battle.orders[mine].retreat})
  ];
  const portraitMode=upright(mode);
  return transparent([
    col([row([army(0),text(clock,{width:58,height:44,size:17,color:C.goldLight,bold:true,align:'center'}),army(1),sceneAction('战报','battle-log',{}, {width:64,height:44,size:14})],{height:46,gap:4}),
      text(title+' · '+(battle.done?'胜负已分':arena.paused?'已暂停':'交战中'),{height:18,size:13,color:C.paper,bold:true,align:'center'})],
      {width:'98%',height:70,anchor:'top',y:4,padding:3,gap:0,color:C.dark,card:true}),
    col([caption(marked?'集火：'+marked.name+'（再点一次取消）':'点选敌人下令集火',{color:C.paper,height:17,lines:1}),
      row([row(controls,{height:48,gap:3,width:'fill'}),row(secondary,{height:48,gap:3,width:'fill'})],{layout:portraitMode?'column':'row',height:portraitMode?100:48,gap:4})],
      {width:'98%',height:portraitMode?130:72,anchor:'bottom',y:4,padding:3,gap:1,color:C.dark,card:true}),
    col([scroll(listRows(lines.slice(-6).reverse().map(line=>copy(line,2,{size:14,color:C.paper})), '两军正在接近。'),{name:'battle-report',width:'100%',height:'fill',gap:4})],
      {width:portraitMode?'92%':large(mode)?'32%':'42%',height:portraitMode?'34%':'43%',anchor:'top-left',x:6,y:79,padding:5,gap:3,color:C.dark,card:true,visible:!!ui.battleLog})
  ]);
}

const LOG_TYPES = { pact: '门派往来', moment: '弟子', tourney: '论剑', 'tourney-call': '论剑', start: '立派', conquer: '征伐', repel: '守御', fallback: '退守', fall: '覆灭', settle: '分舵', death: '讣告', desert: '叛离', insight: '领悟', succession: '传位', summit: '大会', event: '奇遇', intel: '情报', hostilities: '交战', court: '朝廷', join: '来投' };
function chronicle(ctx,mode){
  const {world,ui,helpers:h}=ctx,me=h.me();
  const records=chronicleEntries(world).filter(r=>ui.logFilter==='全部'||(ui.logFilter==='本派')===(r.sect===me||r.type==='start')).slice(-160).reverse();
  const held=heldArts(world,me),shelf=ARTS.filter(a=>!a.sect||a.sect===me||a.custom&&held.has(a.id)),met=world.met??{};
  const relicHome=id=>Object.entries(world.sects).find(([,b])=>b.relics?.includes(id))?.[0];
  const counts={arts:shelf.filter(a=>held.has(a.id)).length+' / '+shelf.length,wanderers:WANDERERS.filter(w=>met[w.id]==='joined').length+' / '+WANDERERS.length,relics:RELICS.filter(r=>relicHome(r.id)===me).length+' / '+RELICS.length};
  const tabs=[['annals','编年'],['arts','武学谱 '+counts.arts],['wanderers','奇人录 '+counts.wanderers],['relics','神兵谱 '+counts.relics]];
  // Short entries need not occupy an entire four-line paragraph. The longer
  // entries retain a real native paragraph and generous room on narrow screens.
  const journalCopy=value=>{
    const units=[...String(value)].reduce((n,ch)=>n+((ch.codePointAt(0)??0)>=0x2e80?1:.55),0);
    const across=upright(mode)?18:large(mode)?56:33;
    const lines=Math.max(ui.language==='en'?2:1,Math.min(6,Math.ceil(units*(ui.language==='en'?1.8:1)/across)));
    return copy(value,lines,{size:16,height:lines*24+3,color:C.ink});
  };
  const entry=(got,title,about)=>{
    const body=journalCopy(about);
    return col([text(got?title:'？？？',{size:18,height:31,bold:true,color:got?C.ink:C.muted}),body],
      {height:31+body.height+18,gap:4,card:true,color:C.wash,border:{color:C.edge,width:1},padding:6});
  };
  let lastYear=null;
  const book={
    annals:()=>[
      ...strip(['全部','本派','江湖'].map(filter=>tab(filter,'log-filter',{filter},ui.logFilter===filter)),3),
      ...listRows(paginate(ctx,'annals',records,r=>{
        const y=1+Math.floor(r.day/360);
        const head=y!==lastYear?'承和 '+y+' 年 · ':'';
        lastYear=y;
        const body=journalCopy(r.text);
        return col([row([col([],{width:4,height:22,color:r.sect===me?C.vermillion:C.jade,semantic:false}),text(head+h.dayText(r.day).replace(/^承和\d+年/,'')+' · '+(LOG_TYPES[r.type]??'江湖'),{size:16,width:'fill',height:28,color:C.ink,bold:true})],{height:30,gap:7}),body],
          {height:30+body.height+15,card:true,color:C.panel,border:{color:C.edge,width:1},padding:6,gap:3});
      }), '暂无记录。')
    ],
    arts:()=>[
      heading('已得 '+counts.arts),
      ...paginate(ctx,'art-book',shelf.slice().sort((a,b)=>CLASS_KEYS.indexOf(a.klass)-CLASS_KEYS.indexOf(b.klass)||a.tier-b.tier),a=>entry(true,CLASSES[a.klass].name+' · '+a.tier+'阶 '+a.name,held.has(a.id)?h.artSource(a):'未得 · '+(a.tier<=3?'书贩、求授、攻下藏经阁、奇遇或论剑夺魁可得':'须有人带艺来投')))
    ],
    wanderers:()=>[
      heading('已入门 '+counts.wanderers),copy('三十位江湖奇人各怀一项惠及全派的天赋。威望越高，来访越勤；以诚相邀或重金延揽，方可留下。',4),
      ...paginate(ctx,'wanderers',WANDERERS,w=>met[w.id]==='joined'?entry(true,w.name,'已入门 · '+TALENTS[w.talent].name+'：'+TALENTS[w.talent].does):met[w.id]?entry(true,w.name,'曾来访，未能留下 · 身负「'+TALENTS[w.talent].name+'」'):entry(false,'','尚未谋面'))
    ],
    relics:()=>[
      heading('本派所藏 '+counts.relics),copy('神兵不可打造，只在江湖事件中现世；得了之后，可赐予所长武学用得上的弟子。',4),
      ...paginate(ctx,'relics',RELICS,r=>{
        const home=relicHome(r.id);
        return home===me?entry(true,r.name,r.tale+' · 攻 '+r.power):home?entry(true,r.name,'已现世，现藏于'+SECT_BY_ID[home].name):entry(false,'','尚未现世');
      })
    ]
  }[ui.book]??(()=>[]);
  return pageHeader('门派纪事','年年岁岁，山门与江湖的大小事；所得的武学、奇人与神兵，也都记在这里。',[
    ...strip(tabs.map(([id,label])=>tab(label,'book',{book:id},ui.book===id)),2),...book()
  ],mode);
}
function savesPage(ctx,mode){
  const {world,slots}=ctx,saved=Object.fromEntries(slots.list().map(s=>[String(s.slot),s]));
  const cards=['1','2','3','auto'].map(slot=>col([heading(slot==='auto'?'自动存档':'存档位 '+slot,{size:22}),
    copy(saved[slot]?.label??'空卷',2),
    row([...(slot!=='auto'?[primary('保存','save',{slot})]:[]),action('读取','load',{slot},{disabled:!saved[slot]})],{height:48,gap:5})],
    {height:159,padding:9,gap:5,color:C.panel,card:true}));
  return pageHeader('江湖卷宗','三个手动存档位和一个自动存档，保存在这个浏览器里。',[
    ...cards,heading('存档文件'),
    copy('清除浏览器数据会一并清掉存档，重要的进度请导出为文件。'+(world.flags.editorUsed?'此存档使用过修改器。':''),4),
    row([action('导出存档','export'),action('导入存档','import')],{height:48,gap:6}),warn('回到标题','quit')
  ],mode);
}
const screens={title,prologue:prologuePage,sects:sectPage,legacy:legacyPage,seat:seatScreen,disciples,arts,world:worldPage,battle:battlePage,chronicle,saves:savesPage};
export function createPage(ctx){
  const screen=screens[ctx.ui.page]??(ctx.world?seatScreen:title);
  return layouts(mode=>screen(ctx,mode));
}
