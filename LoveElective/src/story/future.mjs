import { HEROINE_IDS } from '../data/cast.mjs';
import { NOTES } from '../data/close-notes.mjs';
import { bond } from '../bonds.mjs';
import { trips } from '../data/trips.mjs';

export function futureGirl(id) {
  return HEROINE_IDS.find(girl=>'future-'+girl === id);
}

// A love ending always has an epilogue. The rehearsal, invitation and private
// reply alter its details without changing the requirements for confession.
import { comingHome } from '../partners.mjs';
export function futureScript(s,id) {
  const n=NOTES[id], b=bond(s,id), stamps=Object.entries(s.girls[id].trips??{});
  const favorite=stamps.sort(([,a],[,b])=>Number(b.extra)-Number(a.extra)||b.day-a.day)[0];
  const script=[['music','heart-'+id],['out'],['bg','commencement','day'],
    ['n','後來，她畢業的那一天。','Much later, on her graduation day.'],
    ['in',id,'smile']];
  if (favorite) {
    const [key,record]=favorite, place=trips[key];
    const [zh,en]=place.choices[record.reply][0];
    script.push(['n',`她還記得那一次「${place.name[0]}」。那天，我的答案是「${zh}」`,
      `She remembers our outing, ${place.name[1]}, and my answer that day. “${en}”`]);
  }
  if (b.week) script.push([id,'joy',...(b.anniversary ?
    ['今天換你看著我，記得嗎？','Your turn to look at me today, remember?']:
    ['那個每週見面的約定，畢業後也算數喔。','That weekly date still counts after graduation.'])]);
  else if (b.repaired) script.push([id,'shy','幸好那次我們有把話說開。不然我今天，可能還不敢找你。','I’m glad we talked it out. Otherwise I might not have come looking for you.']);
  if (b.nickname) script.push(['me',`今天也讓妳的「${n.nickname[0]}」送妳回家嗎？`,`Can your “${n.nickname[1]}” walk you home today?`]);
  script.push(['voice','heart-'+id+'-future'],[id,'shy',...n.future],
    ['me',...(b.spark>b.ease
      ? ['這一次，換我先牽妳的手。','This time I’ll be the one to reach for your hand.']
      : ['好啊。走慢一點也沒關係，我會等妳。','Yes. Go at your own pace. I’ll be there.'])],
    ['out'],['bg','future-'+id,'day'],['n',...n.ink]);
  if(stamps.length===8)script.push(['n','八張小小的紀念券排成一列。第九張，寫著我們新家的地址。','Eight little tickets lie in a row. Our new address is written on the ninth.']);
  return [...script,...comingHome(s,id)];
}
