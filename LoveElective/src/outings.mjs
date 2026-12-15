import { days } from './data/life.mjs';
import { outingCount } from './life.mjs';
import { stops, trips } from './data/trips.mjs';
import { CAPSULES, CLOTHES } from './data/items.mjs';
import { HEROINE_IDS } from './data/cast.mjs';
import { NOTES } from './data/close-notes.mjs';
import { remember, thread, bond } from './bonds.mjs';
import { pieces, advance, applyEffect, chance } from './sim.mjs';

export function forecast(s) {
  const r=chance(s,'after-class',s.day);
  return r<.29 ? 'rain' : r<.58 ? 'cloud' : 'clear';
}
export function passport(s,id) { return s.girls[id]?.trips ?? {}; }
export function obstacle(s,id,key) {
  const t=trips[key],g=s.girls[id];
  if (!g?.met || !t || s.finale) return ['暫時無法出遊','Unavailable'];
  if (thread(s,id)==='missed' || thread(s,id)==='jealous') return ['先回覆她的心事','Talk it out first'];
  const need=t.need-Object.keys(passport(s,id)).length;
  if (need>0 && g.chapter<t.need) return ['再去 '+need+' 處或完成第 '+t.need+' 章','Visit '+need+' more or finish Ch. '+t.need];
  if (s.lastOuting===s.day) return ['今天已出遊，明天再約','One trip per day'];
  if (s.energy<12) return ['體力不足，先休息','Rest first'];
  if (s.money<t.cost) return ['旅費不足','Not enough cash'];
  return null;
}

function matching(s,id,key) {
  const motif=trips[key].motif;
  const wearing=actor=>pieces(actor.wear).some(p=>CLOTHES[p.id]?.motif===motif);
  return Number(wearing(s.hero))+Number(wearing(s.girls[id]));
}

// Each favourite place answers a different detail in the private post.
const favourite = {
  qingge: ['wheel','會議延後七分鐘。嗯，我故意的。摩天輪繞一圈，剛好。','I pushed the meeting back seven minutes. On purpose. Exactly one turn of the wheel.'],
  linxia: ['coast','從這裡跑到海堤，我可以贏你一大段。可是用走的，就能一直並肩了。','I could beat you to that seawall. But if we walk, we get to stay side by side.'],
  wanqing: ['arcade','你別動。這次想畫的不是側臉……是玻璃上靠在一起的我們。','Hold still. This time I want to draw our reflections leaning together in the glass.'],
  xinglan: ['karaoke','聽聽看，前奏那四拍，像不像你每次來接我的腳步聲？','Listen to those first four beats. Hear your footsteps when you come to meet me?'],
  zhiwei: ['springs','今天我沒帶機器人。嗯，想找你的人是我。','I left the robot at home today. Yes, it was me who wanted to see you.'],
  tangmi: ['lanterns','說好一人一口，你怎麼都挑最甜的那面留給我？','We agreed to take turns. How come you keep leaving me the sweetest side?'],
  bailu: ['xmas','我數過了，樹上少一顆星星。你過來一點，這樣就剛好了。','I counted. The tree is missing a star. Come closer… there, just right.'],
};

export function outingStory(s,id,key,score=0) {
  const t=trips[key], pair=matching(s,id,key), b=bond(s,id);
  const extra=pair===2 || score===3 || (key==='arcade' && forecast(s)==='rain') || (b.secret && b.trust+b.ease>=7);
  const [zh,en]=CAPSULES[t.motif];
  const name=b.nickname?NOTES[id].nickname:null;
  const echo=thread(s,id)==='promised'?['說好要見面，你真的來了。','You said we’d meet. You came.']
    :name?[`「${name[0]}」，只有我們的時候，這樣叫可以嗎？`,`“${name[1]}”… can I call you that when we’re alone?`]
    :b.boundary===1?['上次你願意等我，這次換我主動約你。','You gave me time. Today, let me make the first move.']:null;
  const script=[['n',...t.intro],['in',id,'smile']];
  if (echo)script.push([id,'shy',...echo]);
  const [spot, zhAside, enAside] = favourite[id];
  if (spot===key && b.reply!==undefined) script.push([id,'shy',zhAside,enAside]);
  if(pair)script.push([id,'joy',...(pair===2?
    [`連${zh}都選一樣的！等一下要拍照，不能偷偷換掉喔。`,`Matching ${en}! No changing before our photo.`]:
    [`今天的${zh}配這個地方，剛剛好耶。`,`That ${en} piece is perfect for this place.`])]);
  if(key==='lanterns')script.push(['n',score?`紙網撈到了 ${score} 尾小魚。她替我向老闆換了張紀念券。`:'紙網沾了水，我們相視而笑。',score?`We trade our catch of ${score} for a souvenir ticket.`:'The paper is soaked. We grin at each other.']);
  const ask=key==='lanterns'&&!score ? ['沒撈到也可以買一對小魚吊飾。你想掛在哪裡？','We can buy two little fish charms anyway. Where would yours go?'] : t.ask;
  script.push([id,'tease',...ask],['pick',t.choices.map(([t,line],i)=>({t,then:[['me',...t],[id,i?'joy':'shy',...line]]}))]);
  if(extra) script.push(['fx','heart'],['n',...t.extra]);
  return {script,extra};
}

// Charge only after a complete reading. Repeats add no affection or duplicate accessories.
export function finishTrip(s,id,key,reply,score=0) {
  if (obstacle(s,id,key) || ![0,1].includes(reply)) return null;
  s.counters.outing=outingCount(s)+1;
  const g=s.girls[id], t=trips[key], map=g.trips??={}, old=map[key];
  const extra=outingStory(s,id,key,score).extra;
  map[key]={day:s.day,reply,extra:extra||!!old?.extra,score:Math.max(old?.score??0,score)};
  const first=!old;
  if(first) {
    s.hero.owned[t.motif+'-wrap']=true;
    const brooch=t.motif+'-rosette';
    if(!g.gifted.includes(brooch))g.gifted.push(brooch);
  }
  applyEffect(s,id,{energy:-12,money:-t.cost,aff:first?2:0});
  s.lastOuting=s.day;
  g.lastDay=s.day;
  remember(s,id,'excursion');
  const b=bond(s,id), k=reply?'ease':'spark';
  b[k]=Math.min(12,b[k]+1);
  advance(s);
  return { first,extra };
}

export function chanceMeeting(s,place) {
  if (s.encounterDay===s.day || s.finale) return;
  const weather=forecast(s);
  const stop={rain:'gate',cloud:'cafe',clear:'field'}[weather];
  if (place!==stop || s.slot===3) return;
  const list=HEROINE_IDS.filter(id=>s.girls[id].met && s.girls[id].bond?.reply!==undefined);
  if(!list.length) return;
  const girl=list[Math.floor(chance(s,'run-in',s.day)*list.length)];
  const line={
    rain:days[girl].rain,
    cloud:['我剛好點了兩杯。好啦，其實我有猜你會來。','I happened to order two. Okay… I hoped you’d come.'],
    clear:['天氣這麼好，繞操場一圈再回去好不好？','It’s lovely today. One lap together before we head back?'],
  }[weather];
  return {girl, script:[['n',...days[girl].life],[girl,'smile',...line],
    ['pick',[{t:['好，陪妳一會兒。','I have a moment.'],then:[[girl,'shy','嗯，就一會兒。','Just a moment.']]},
      {t:['下次換我等妳。','I’ll wait for you next time.'],then:[[girl,'tease','我記下來囉。','I’ll remember that.']]}]]]};
}
