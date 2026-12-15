import { days } from './data/life.mjs';
import { HEROINE_IDS } from './data/cast.mjs';
import { DAYS_IN_TERM, PLACES, SLOTS_OF_DAY } from './data/places.mjs';
import { bond, remember } from './bonds.mjs';

export function restoreLife(s) {
  for(const id of HEROINE_IDS){
    const g=s.girls[id], m=g?.meeting;
    if (!m) continue;
    if(!Number.isInteger(m.day)||m.day<1||m.day>DAYS_IN_TERM||
       !['invited','yes','later','met','mended'].includes(m.status)) delete g.meeting;
    else if(m.alt && !['gate','field','cafe'].includes(m.alt)) delete m.alt;
  }
}
export function plan(s,id) {
  const m=s.girls[id]?.meeting;
  if(!m) return null;
  const spec=days[id], place=m.alt||spec.place;
  const slot=m.alt?1:spec.slot;
  const passed=s.finale||s.day>m.day||s.day===m.day&&s.slot>slot;
  const status=passed&&m.status==='yes'?'missed':passed&&m.status==='invited'?'later':m.status;
  const due=s.day===m.day && s.slot<=slot && !s.finale;
  return { ...m,place,slot,status,due,when:[`第 ${m.day} 天 · ${SLOTS_OF_DAY[slot].name[0]}前（含） · ${PLACES[place].name[0]}`,
    'Day '+m.day+' · by '+SLOTS_OF_DAY[slot].name[1]+' · '+PLACES[place].name[1]] };
}

export function offerMeeting(s,id,alt=null) {
  const g=s.girls[id], m=plan(s,id);
  if(!g?.met || s.finale || s.day>=DAYS_IN_TERM || m && !['later','mended'].includes(m.status)) return false;
  g.meeting={day:s.day+1,status:alt?'yes':'invited',...(alt?{alt}:{})};
  return true;
}

// One incoming note per day. Declining or ignoring an offer is safe.
// Only accepting and then standing someone up creates a repair scene.
export function morningMail(s) {
  if(s.finale || s.day===DAYS_IN_TERM || s.day<2) return;
  const list=HEROINE_IDS.filter(id=>s.girls[id].met && !s.girls[id].meeting);
  list.sort((a,b)=>s.girls[b].aff-s.girls[a].aff);
  if(list.length)offerMeeting(s,list[0]);
}
export function nextMeeting(s) {
  const priority = id=>{
    const m=plan(s,id);
    if (m?.status==='yes' && m.due) return 0;
    return ({missed:1,invited:2,yes:3})[m?.status]??4;
  };
  return HEROINE_IDS.filter(id=>priority(id)<4).sort((a,b)=>priority(a)-priority(b))[0];
}
export function meetingAction(s,id,action,choice=0) {
  const g=s.girls[id], m=plan(s,id);
  if(!m || s.finale) return false;
  if (m.status==='invited'&&['yes','later'].includes(action))g.meeting.status=action;
  else if (m.status==='yes' && action==='later')g.meeting.status='later';
  else if(m.status==='missed' && action==='mend') {
    g.meeting.status='mended';
    remember(s,id,'listen');
    g.bond.repaired=s.day;
  } else if(m.status==='yes' && m.due && action==='meet' && [0,1].includes(choice)){
    g.meeting={...g.meeting,status:'met',early:s.slot<m.slot,choice};
    g.lastDay=s.day;
    remember(s,id,choice?'listen':'closer');
    remember(s,id,'date');
    s.counters.meeting=(s.counters.meeting??0)+1;
  }else return false;
  return true;
}

export function moment(s,id) {
  const d=days[id], m=plan(s,id),b=bond(s,id);
  const first=m?.alt ? d.next : d.start;
  if(m?.status==='missed')return [['in',id,'sad'],[id,'sad','那天我不是在等一個理由。我在等你跟我說一聲。','I wasn’t waiting for a reason. Just a word from you.'],
    ['me','對不起。下次趕不上，我會先跟妳說。','I’m sorry. Next time I’ll call ahead.'],
    [id,'normal','那，下一次你選時間。','Then you pick the time next time.']];
  return [['in',id,'normal'],['n',...d.life],
    ...(m?.slot>s.slot?[['n','我提早到了。她看見我，把手機上的倒數計時按掉。','I arrive early. She sees me and stops the countdown on her phone.']]:[]),
    [id,'smile',...first],
    ...(b.called&&d.echo[b.callReply] ? [[id,'shy',...d.echo[b.callReply]]] : []),
    ['pick',[{t:d.offer,then:[['me',...d.offer],[id,'joy',...d.reply]]},
       {t:['安靜地陪她一下。','Keep her company in silence.'],then:[['n','我把手機調成靜音。','I silence my phone.'],[id,'shy',...d.listen]]}]],
    ['fx','heart']];
}

export function outingCount(s) {
  const old=HEROINE_IDS.reduce((sum,id)=>sum+Object.keys(s.girls[id].trips??{}).length,0);
  return Math.max(old,Number.isInteger(s.counters.outing)?s.counters.outing:0);
}
export function togetherCount(s) {
  return outingCount(s)+(s.counters.date??0)+(s.counters.meeting??0)+(s.girls[s.partner]?.heart?.diary?.length??0);
}
