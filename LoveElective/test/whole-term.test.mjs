// A full route through the normal semester rules. Every action goes through
// its eligibility check. No clock, relationship, currency or stat fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.mjs';
import { HEROINES, HEROINE_IDS } from '../src/data/cast.mjs';
import { DAYS_IN_TERM, SLOTS_OF_DAY } from '../src/data/places.mjs';
import { SHOPS } from '../src/data/items.mjs';
import { TOGETHER } from '../src/data/together.mjs';
import { CHAPTERS_SCRIPT } from '../src/story/chapters.mjs';
import { qinggeChapterFour } from '../src/screens/qingge-festival.mjs';
import { qinggeFestivalRoute } from '../src/story/qingge-festival.mjs';
import { bailuMainChapter } from '../src/story/bailu-zero.mjs';
import { completeDate, dateScript } from '../src/story/keepsake-dates.mjs';
import { threadScript } from '../src/story/after-class.mjs';
import { futureScript } from '../src/story/future.mjs';
import { respond, thread } from '../src/bonds.mjs';
import { plan, offerMeeting, meetingAction, moment } from '../src/life.mjs';
import { closeness, confession, decide } from '../src/romance.mjs';
import { celebrate, chapterScript, diary, direction, nextDate } from '../src/partners.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import { finishTerm } from '../src/term-receipt.mjs';

const training = {
  intellect: ['library','study'], fitness: ['field','train'], art: ['artroom','sketch'],
  eq: ['rooftop','gaze'], charm: ['musicroom','sing'],
};

// Only effects declared by the chosen story option can affect the student.
function read(s,id,script,answer=0) {
  let picked;
  for(const [op,arg,yes,no] of script) {
    if(op==='branch')read(s,id,sim.bailuZeroMatches(s,arg)?yes:no);
    if(op!=='pick')continue;
    const option=arg[answer];
    assert.ok(option?.t, id+' missing choice '+answer);
    picked=answer;
    if(option.fx)sim.applyEffect(s,id,option.fx);
    if(option.then)read(s,id,option.then);
  }
  return picked;
}

function visit(s,place) {
  assert.ok(sim.placeOpen(s,place),place+' is closed');
  sim.enter(s,place);
  for(const id of sim.girlsAt(s,place)){
    const no=sim.chapterAt(s,id,place);
    if(!no)continue;
    assert.equal(no,s.girls[id].chapter+1);
    let script=CHAPTERS_SCRIPT[id][no];
    if(id==='bailu')script=bailuMainChapter(s,no)??script;
    if(id==='qingge'&&no===4)script=qinggeChapterFour(s);
    assert.ok(script.length);
    read(s,id,script);
    sim.finishChapter(s,id,no);
  }
  const ev=sim.rollEvent(s,place);
  if(ev)read(s,ev.girl??null,ev.script);
}

function court(s,id) {
  const g=s.girls[id], profile=HEROINES[id];
  const place=sim.whereIs(s,id);
  if(!place||!sim.placeOpen(s,place))return;
  if(!g.met&&place!==profile.home)return;
  const present=profile.gifts.love.find(item=>SHOPS.giftshop.stock.includes(item));
  if(g.met&&present&&!s.bag[present]&&g.giftDay!==s.day&&g.aff<70&&
    sim.placeOpen(s,'street')&&s.money>=sim.priceOf('gifts',present)){
    visit(s,'street');
    assert.ok(sim.buy(s,'giftshop',present));
  }
  visit(s,place);
  if(!g.met)return;
  if(sim.canChat(s,id)){
    const [lo,hi]=profile.pace, delta=(lo+hi)/2-g.pull;
    sim.chat(s,id,delta>7?'closer':delta< -7?'space':'steady');
  }
  if(present&&s.bag[present]&&sim.canGift(s,id))sim.give(s,id,present);
  if(g.aff>=70||s.slot===3||!sim.canDate(s,id))return;
  const day=s.day,light=SLOTS_OF_DAY[s.slot].light;
  const date=sim.date(s,id,'gate');
  assert.ok(date);
  const script=dateScript(s,id,'gate');
  if(script.length){
    read(s,id,script);
    completeDate(s,id,'gate',light,day);
  }
}

function afterClass(s,id,answer){
  const g=s.girls[id];
  if(!g.met)return;
  const note=thread(s,id);
  if(['post','call','secret','week','missed','jealous'].includes(note)){
    const choice=read(s,id,threadScript(s,id,note),note==='call'?1:0);
    assert.ok(respond(s,id,note,choice));
  }
  if(!plan(s,id)&&s.day<DAYS_IN_TERM)assert.ok(offerMeeting(s,id));
  if(plan(s,id)?.status==='invited')assert.ok(meetingAction(s,id,'yes'));
  const meeting=plan(s,id);
  if(meeting?.status==='yes'&&meeting.due) {
    const choice=read(s,id,moment(s,id),1);
    assert.ok(meetingAction(s,id,'meet',choice));
    sim.enter(s,meeting.place);
    sim.advance(s);
    return;
  }
  const feelings=closeness(s,id);
  if(!s.partner&&feelings.ready){
    assert.ok(['tell','answer'].includes(feelings.action));
    for(const action of [feelings.action,'confirm']){
      assert.equal(closeness(s,id).action,action);
      const choice=read(s,id,confession(id,action,s));
      assert.ok(decide(s,id,action,choice));
    }
    assert.equal(s.partner,id);
    assert.equal(closeness(s,id).stage,6);
  }
  if(closeness(s,id).action!=='together')return;
  const n=nextDate(s,id);
  if(!Number.isInteger(n))return;
  const script=chapterScript(TOGETHER[id][n],id,diary(s,id));
  const choice=read(s,id,script,answer(n));
  assert.ok(celebrate(s,id,n,choice,sim.advance));
  assert.equal(diary(s,id).length,n+1);
  assert.equal(celebrate(s,id,n,choice,sim.advance),false);
}

function spendSlot(s,id){
  if(s.slot===3){
    visit(s,'dorm');
    sim.sleep(s);
    return;
  }
  const [place,act]=s.energy<25?['dorm','nap']:s.money<95?
    ['cafe','barista']:training[HEROINES[id].stat];
  visit(s,place);
  assert.ok(sim.act(s,place,act),place+' / '+act);
}

function runTerm(id,index){
  let s=sim.newGame({seed:20261216});
  const answer=n=>[0,1,n%2][index%3];
  for(let t=0;t<DAYS_IN_TERM*4&&!s.finale;t++){
    const before=sim.clock(s).absolute;
    afterClass(s,id,answer);
    if(!s.finale&&sim.clock(s).absolute===before)court(s,id);
    if(!s.finale&&sim.clock(s).absolute===before)spendSlot(s,id);
    if(!s.finale)assert.equal(sim.clock(s).absolute,before+1);
    const progress=diary(s,id);
    const reloaded=sim.deserialize(sim.serialize(s));
    assert.ok(reloaded);
    assert.equal(reloaded.partner,s.partner);
    assert.deepEqual(diary(reloaded,id),progress);
    s=reloaded;
  }
  assert.ok(s.finale);
  assert.equal(s.day,DAYS_IN_TERM);
  assert.equal(s.partner,id,JSON.stringify(closeness(s,id)));
  assert.equal(s.girls[id].chapter,4);
  assert.equal(s.girls[id].meeting.status,'met');
  assert.equal(diary(s,id).length,6);
  assert.equal(new Set(diary(s,id).map(page=>page.day)).size,6);
  const home=direction(diary(s,id));
  assert.equal(home,index%3+1);
  const backgrounds=futureScript(s,id).filter(op=>op[0]==='bg').map(op=>op[1]);
  assert.ok(backgrounds.includes('future-'+id));
  assert.ok(backgrounds.includes('room-'+home));
  assert.ok(backgrounds.includes('after-home'));
  return s;
}

function graduate(s,id){
  // Exercise the real album, receipt, save/reload and graduation unlocks.
  const db=new Map();
  const write=(key,text)=>{db.set(key,text);return true;};
  const album=()=>createMemoryScenes(key=>db.get(key),write);
  const game={
    state:s,memories:sim.newMemories(),memoryScenes:album(),
    save:()=>write('term',sim.serialize(s)),
    saveMemories:m=>write('memories',JSON.stringify(m)),
    clearSave:()=>db.delete('term'),
  };
  const required=['future-'+id,'highlight-'+id+'-6','highlight-'+id+'-7'];
  if(id==='qingge')required.push('qingge-'+qinggeFestivalRoute(s));
  const result=s.partner?'love':sim.confess(s,id);
  assert.deepEqual(finishTerm(game,id,result,required).endings,[id+':love']);
  assert.equal(db.has('term'),false);
  const saved=sim.readMemories(db.get('memories'));
  assert.equal(saved.terms,1);
  assert.equal(saved.endings[id+':love'],1);
  const scenes=album();
  for(const key of required)assert.ok(scenes.contains(key),key);
  assert.deepEqual(diary(scenes.read('future-'+id),id),diary(s,id));
  assert.deepEqual(finishTerm(game,id,result,required).endings,[]);
  assert.equal(game.memories.terms,1);
}

HEROINE_IDS.forEach((id,i)=>test('whole term / '+id+': meet, confirm, six days together and graduate',t=>{
  const s=runTerm(id,i);
  graduate(s,id);
  const g=s.girls[id];
  t.diagnostic('Partner on day '+g.heart.day+', diary days '+diary(s,id).map(item=>item.day).join(', ')+
    ', chapter '+g.chapter+', affection '+g.aff+', home '+direction(diary(s,id)));
}));
