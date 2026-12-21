import { riteView, retreatView } from '../core/rites.mjs';
import { RESOURCE_NAMES } from '../data/places.mjs';
import { SECT_BY_ID } from '../data/sects.mjs';
import { DATA_TERMS } from './locale-data.mjs';
import { COLORS as C, TITLE_FONT, row, col, text, button } from './native-kit.mjs';

const amount=n=>Number(n.toFixed(2));
const copy=(value,lines=1,style={})=>text(value,{lines,height:lines*22,size:15,color:C.ink,...style});
const mark=(value,lit)=>copy(value,1,{fontFamily:TITLE_FONT,bold:true,width:'fill',align:'center',color:lit?C.goldLight:C.cream,height:34});
const band=items=>row(items,{gap:3,padding:6,height:46,color:C.deep,border:{color:C.bronzeLine,width:1}});
const act=(name,action,data={},kind='paper')=>button(name,action,data,{kind,height:48,size:15});
const rules={
  balance:['三次调节，每次可加二或减一。','Three turns. Add two or subtract one.'],
  crossing:['三段路。快行依次走二、三、四步，缓行只走一步。','Fast steps cover 2, 3, then 4. A slow step covers 1.'],
  gear:['七格循环。三次转动依次走一、二、三格。','Seven positions, 0–6. Turn by 1, then 2, then 3.'],
  echo:['记下三声顺序，首声过后，余下两声将隐去。','Memorize the order. The notes fade after the first move.']
};
export function riteSheet({world,ui}){
  const v=riteView(world),en=ui.language==='en',data=ui.sheet;
  const title=en?'School trials':'山门会课',back=act(en?'Close':'合上','close',{},'outline');
  if(!v)return {title,children:[copy(en?'The courtyard is closed.':'会课已散。')],footer:[back]};
  const {season,rite}=v;
  const name=rite[en?1:0],modes=[rite[en?5:4],rite[en?7:6]];
  const guest=SECT_BY_ID[v.author??v.guest]?.name;
  const school=guest?(en?DATA_TERMS[guest]??guest:guest):'';
  const items=[],foot=[];
  if(v.phase==='offer'){
    items.push(band([mark(name,true),mark(en?'Season '+(season+1):'第 '+(season+1)+' 季'),mark(en?'Wins '+v.record:'胜课 '+v.record)]));
    if(v.list.length<2)items.push(copy(en?'Two healthy disciples are needed.':'需两名未受伤的同门弟子方可开课。',2));
    else{
      const lead=v.list.find(p=>p.id===data.lead)??v.list[0];
      const mate=v.list.find(p=>p.id===data.mate&&p.id!==lead.id)??v.list.find(p=>p.id!==lead.id);
      items.push(copy(rite[en?3:2],2));
      for(const [role,person,other] of [['lead',lead,mate],['mate',mate,lead]]){
        const list=v.list.filter(p=>p!==other);
        const to=list[(list.indexOf(person)+1)%list.length];
        const who=role==='lead'?(en?'Lead':'领课'):(en?'Partner':'应课');
        const next=button(en?'Swap':'换人','rite-pick',{lead:role==='lead'?to.id:lead.id,mate:role==='mate'?to.id:mate.id},
          {kind:'paper',width:74,height:46,size:15,disabled:list.length<2});
        items.push(row([copy(who,1,{color:C.gold,width:56,bold:true}),copy(person.name,1,{width:'fill',size:16}),
          copy(String(person.apt[rite[8]]),1,{width:39,color:C.jade,bold:true}),next],{color:C.foam,height:54,align:'center',gap:4,padding:4}));
      }
      const affinity=lead.apt[rite[8]]+mate.apt[rite[8]];
      const tie=v.bonds.find(x=>x.key===[lead.id,mate.id].sort((a,b)=>a-b).join('/'));
      const level=tie?(tie.style==='friends'?(en?'Friends':'知己'):(en?'Rivals':'对手'))+' '+tie.depth:(en?'First lesson':'初次合作');
      items.push(copy(level+'　'+(en?'Aptitude ':'合计资质 ')+affinity+'/134'+(affinity>=134?(en?'  +5 XP':'  经验 +5'):''),1,{color:C.jade}));
      items.push(copy(en?'Both earn XP and supplies. Success brings renown'+(guest?' and closer ties with '+school:'')+'.':
        '两人都有经验与物资。胜课增威望'+(guest?'，与来访的'+school+'交好':'')+'。',en?3:2));
      foot.push(act(en?'Begin':'开课','rite-begin',{season,lead:lead.id,mate:mate.id},'primary'));
    }
  }else if(v.phase==='play'){
    const step=v.steps.length;
    const echo=v.mode==='echo';
    items.push(band([mark(name,true),mark((en?'Turn ':'第 ')+(step+1)+'/3')]));
    if(echo){
      items.push(copy(en?'Bell order':'钟声先后',1,{color:C.gold}));
      items.push(band(v.code.map((n,i)=>mark(!step||i<step?modes[n]:'◇',step===i))));
    }else items.push(band([mark((en?'Now  ':'当前  ')+v.score),mark('→'),mark((en?'Goal  ':'目标  ')+v.target,true)]));
    items.push(copy(rules[v.mode][en?1:0],2));
    if(v.tie){
      const friends=v.tie.style==='friends',choice=friends?'revise':'pledge';
      const label=friends?(en?'Friends · Change turn two':'知己 · 商量改第二招'):(en?'Rivals · No takebacks':'对手 · 约定不悔招');
      const junior=world.persons[v.pair[v.junior]].name;
      const note=friends?(v.choice?(en?'Second move changed.':'已改第二招，本季仅此一次。'):(en?'After turn two you can change that move once.':'第二招后，知己可以商量改招一次。')):
        (v.choice||!step?(en?(v.choice?'Pledged. ':'')+'Win to give '+junior+' a third of the senior’s XP.':(v.choice?'已约定。':'')+'若胜，资历较浅的'+junior+'可分得同伴三分之一经验。'):(en?'Playing without a pledge.':'未立约，照常分得经验。'));
      items.push(copy(note,2,{color:C.jade}));
      if(!v.choice&&step===(friends?2:0))items.push(act(label+(friends?' → '+modes[1-v.steps[1]]:''),'rite-confer',
        {season,lead:v.pair[0],mate:v.pair[1],choice},'scene'));
    }
    foot.push(...v.moves.map((n,k)=>act(modes[k]+(echo?'':'   →   '+n),'rite-play',
      {season,step,lead:v.pair[0],mate:v.pair[1],move:k},k?'scene':'primary')));
    items.push(copy((en?'Played  ':'已行  ')+(step?v.steps.map(n=>modes[n]).join('  ·  '):'—'),2,{color:C.muted}));
  }else{
    const f=v.receipt,item=RESOURCE_NAMES[rite[10]];
    items.push(band([mark(name,true),mark(f.won?(en?'Success':'会课有成'):(en?'Keep trying':'相约再比'))]));
    items.push(copy(f.names.join('  ·  '),1,{bold:true,size:17}));
    const bond=f.won?(en?'Friends':'知己'):(en?'Rivals':'对手');
    items.push(copy(bond+' '+f.depth+'　'+(f.awards?(en?'XP +':'经验 +')+f.awards.join(' / +'):(en?'XP each +':'各得经验 +')+f.xp),1,{color:C.jade}));
    const [lead,mate]=world.rites.pair.map(id=>world.persons[id]);
    if(lead?.school===world.playerSect&&mate?.school===world.playerSect&&lead.place===mate.place)
      items.push(act(en?'Watch the pair':'回山门看两人对练','find-pupil',{id:lead.id,peer:mate.id},'scene'));
    if(rite[9]!=='echo')items.push(copy((en?'Result ':'结果 ')+f.score+(en?'  /  Goal ':'　目标 ')+f.target));
    else items.push(copy((en?'Your notes  ':'应声  ')+world.rites.steps.map(n=>modes[n]).join(' · '),2));
    items.push(copy((en?DATA_TERMS[item]:item)+' +'+f.amount+(en?'   Renown +':'　威望 +')+amount(f.fame),1,{bold:true,color:C.vermillion}));
    if(f.pact&&school)items.push(copy((en?'Closer ties with ':'增进交情 · ')+school,2));
    if(f.bonus)items.push(copy(en?'Three wins in a row!':'三季连捷，额外威望已入账。',2));
    if(v.request&&!f.reply)items.unshift(copy(en?'A visitor awaits your reply below.':'收到来帖，向下翻阅可选择救急或探秘。',1,{color:C.jade,bold:true}));
    items.push(copy(en?'Next meeting in '+v.next+' days.':'距下季会课 '+v.next+' 日。',1,{color:C.muted}));
    if(v.request){
      const {index,need,reward,aid,explore}=v.request;
      const term=key=>en?DATA_TERMS[RESOURCE_NAMES[key]]:RESOURCE_NAMES[key];
      const news=(en?['Spring fever','Flooded ferry','Fallen pass','Winter storm']:['春疫求援','夏汛断桥','秋岭塌方','冬雪封关'])[index];
      items.push(band([mark(school,true),mark(news)]));
      const books=world.sects[world.playerSect];
      const ties=amount(f.reply==='aid'?f.gain:Math.min(12,100-books.relations[v.guest]));
      const fame=amount(f.reply==='explore'?f.gain:Math.min(3,1000-books.renown));
      const costs=[en?term(need)+' −5, ties +'+ties+'. No raids from this guest for 90 days.':
        term(need)+' −5，交情 +'+ties+'，对方九十日内不主动来攻。',
        en?'Grain −5, '+term(reward)+' +4, renown +'+fame+'.':'粮食 −5，'+term(reward)+' +4，威望 +'+fame+'。'];
      if(!f.reply){
        items.push(copy((en?'Aid • ':'救急 · ')+costs[0],2),copy((en?'Expedition • ':'探秘 · ')+costs[1],2));
        items.push(row(['aid','explore'].map((choice,i)=>button((en?['Send aid','Explore together']:['驰援山门','共探秘境'])[i],
          'rite-reply',{choice,guest:v.guest,season},{disabled:!(i?explore:aid),kind:i?'scene':'paper',height:46,size:15})),{height:46,gap:6}));
        if(!aid||!explore)items.push(copy(en?'Unavailable if either school lacks supplies.':'任一派物资不足时，相应选项暂不可用。',2,{color:C.muted}));
      }else items.push(copy((en?'Settled • ':'已回帖 · ')+costs[Number(f.reply==='explore')],2,{color:C.jade}));
    }
    if(v.guest)foot.push(act(f.reply==='explore'&&!f.discovery?(en?'Enter retreat':'前往秘境'):(en?'Visit map':'看访客驻地'),'rite-map',{season,guest:v.guest},'primary'));
  }
  return {title,section:v.phase,children:items,footer:[...foot,back]};
}

export function bondRows(world,person,en){
  const ties=(world.rites?.bonds??[]).filter(b=>b.key.split('/').includes(String(person.id)));
  return ties.slice(0,3).flatMap(b=>{
    const peer=world.persons[b.key.split('/').find(id=>Number(id)!==person.id)];
    if(!peer)return [];
    const bond=b.style==='friends'?(en?'Friend':'知己'):(en?'Rival':'对手');
    return [col([copy(bond+' '+b.depth+'  ·  '+peer.name,1,{color:C.jade,bold:true})],{padding:6,color:C.foam})];
  });
}

const retreats={
  shaolin:['塔林地宫','Crypt of the pagodas'],wudang:['听泉石室','Grotto of springs'],
  emei:['云外莲台','Lotus in the clouds'],tangmen:['地底机坊','Hidden gearworks'],
  kunlun:['冰湖遗宫','Palace under the ice'],caobang:['沉舟暗舱','The sunken hold'],
  yaowang:['药泉石窟','Grotto of healing'],mingjiao:['焰底石坛','Altar of embers'],
  gaibang:['老街义仓','Old charity granary'],huashan:['栈道绝壁','Beyond the cliff path'],
  chongsheng:['倒影密塔','The reflected shrine'],quanzhen:['星图遗址','Ruins of the star chart']
};
export function retreatRows(world,place,en){
  const v=retreatView(world,place);
  if(!v)return [];
  const {season,guest,history}=v;
  const heading=band([mark((en?'Discovery · ':'秘境 · ')+retreats[guest][en?1:0],true)]);
  if(history){
    const gain=history.choice==='share'?(en?'Shared the scroll • ties +':'归还残卷 · 交情 +'):(en?'Made a rubbing • each gained XP +':'合拓残卷 · 各得经验 +');
    return [heading,copy(gain+amount(history.value),2,{color:C.jade,bold:true})];
  }
  const rows=[heading,copy(en?'You found a fragile scroll. There is time to make one rubbing or return it intact.':
    '残卷遇风即散。趁字迹未褪，合拓一份，或将原卷封存归还？',en?3:2)];
  if(v.eligible)rows.push(act((en?'Make a rubbing • XP each +':'同门合拓 · 各得经验 +')+v.xp,'rite-site',{season,guest,place,choice:'study'},'primary'));
  else rows.push(copy(en?'Both students must be present and well to make a rubbing.':'原来的两名弟子都在门下且未负伤方可合拓。',2));
  rows.push(act((en?'Return intact • ties +':'封卷相赠 · 交情 +')+amount(v.warmth),'rite-site',{season,guest,place,choice:'share'}));
  return rows;
}
