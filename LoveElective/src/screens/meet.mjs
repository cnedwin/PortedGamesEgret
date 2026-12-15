import { days } from '../data/life.mjs';
import { plan, offerMeeting, meetingAction, moment } from '../life.mjs';
import { HEROINES } from '../data/cast.mjs';
import { DAYS_IN_TERM } from '../data/places.mjs';
import { advance } from '../sim.mjs';
import { letter } from './letter.mjs';
import { playScript } from './story.mjs';

export async function meetPage(game,id) {
  const {state:s,L,world}=game, d=days[id];
  const m=plan(s,id),status=m?.status;
  const rows=[], primary=(code,t)=>[code,L(t),'primary'];
  const upcoming=status==='invited'||status==='yes';
  let text=d.life;
  if (status==='invited'){
    text=m.due?['今天，還來得及碰面喔。','There’s still time to meet today.']:d.note;
    rows.push([primary('yes',['答應她','Accept']),['later',L(['這次先不了','Decline'])]]);
  } else if(status==='yes'){
    text=m.due?(m.alt?['你說過，這一次換你等她。','Your turn to wait for her.']:d.life):['已經約好了。記得在約定時段結束前來找我。','It’s a date. Come before the end of our time slot.'];
    rows.push([...(m.due?[primary('meet',s.slot<m.slot?['提早去等她','Wait there early']:['現在赴約','Meet now'])]:[]),
      ['later',L(['先告知改期','Reschedule'])]]);
  } else if(status==='missed'){
    text=['她把訊息收回了。「我還以為你會來。」','She unsent a message. “I thought you’d come.”'];
    rows.push([primary('mend',['打給她，說清楚','Call and apologise'])]);
  } else if(status==='met') {
    text=m.early?['她在手帳上寫了兩行字。「今天，他比我早到。」','Her entry reads, “Today, he was there before I was.”']:d.life;
  } else if (s.day<DAYS_IN_TERM)rows.push([primary('invite',['約她明天見面','Plan for tomorrow'])]);
  rows.push([['back',L(['回到心事','Back to Hearts'])]]);
  const action=await letter(game,{tag:'RENDEZVOUS    /    '+L(HEROINES[id].name),title:L(d.title),
    caption:upcoming?L(m.when):L(status==='missed'?['錯過的約定','Missed meeting']:['她的日常','Her day']),
    body:L(text),hint:upcoming?L(['可提早到 · 見面花一個時段','Early arrival OK · Costs one slot']):'', rows});
  if(action==='back')return;
  if(action==='invite')offerMeeting(s,id);
  else if(action==='meet'||action==='mend'){
    let choice=0;
    await world.hideActor();
    await world.setScene(m.place,m.slot===2?'dusk':'day');
    const result=await playScript(game,moment(s,id),{girl:id,occasion:'date',exitLabel:L(['稍後再讀','Read later']),onPick:i=>{choice=i;}});
    if(!result.completed||!meetingAction(s,id,action,choice))return;
    if(action==='meet'){ s.place=m.place; advance(s); }
    game.audio.play('good');
  }else meetingAction(s,id,action);
  game.save();
  if(!s.finale && ['invite','yes'].includes(action))return meetPage(game,id);
}
