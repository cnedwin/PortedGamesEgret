import { DAYS_IN_TERM } from './data/places.mjs';
import { NOTES } from './data/close-notes.mjs';
import { HEROINE_IDS } from './data/cast.mjs';

// Relationship history is optional in old saves. A missing history is neutral.
const axes = ['trust','spark','ease','reliance'];
const bounded = x => Number.isInteger(x) ? Math.max(0, Math.min(12, x)) : 0;
export function bond(s, id) {
  return s.girls[id].bond ?? { trust:0, spark:0, ease:0, reliance:0 };
}
export function normalizeBonds(s) {
  for (const id of HEROINE_IDS) {
    const g = s.girls[id], b = g?.bond;
    if (!b || typeof b !== 'object' || Array.isArray(b)) { if (g) delete g.bond; continue; }
    for (const key of axes) b[key] = bounded(b[key]);
    for (const key of ['first','together','promised','kept','called','secret','week','last','repaired','jealous']) {
      if (key in b && !(Number.isInteger(b[key]) && b[key] > 0 && b[key] <= s.day)) delete b[key];
    }
    if (![0,1].includes(b.reply)) delete b.reply;
    if (b.promised && b.kept) delete b.promised;
  }
}
function change(s, id, deltas) {
  const b = s.girls[id].bond ??= bond(s, id);
  b.first ??= s.day;
  b.last = s.day;
  axes.forEach((key,i) => { b[key] = bounded(b[key] + (deltas[i] || 0)); });
  return b;
}
export function remember(s,id,how) {
  const effects = { closer:[0,2,0,0], listen:[1,0,1,1], space:[0,0,2,0], gift:[0,1,0,1],
    crowd:[0,0,-1,0], jealous:[-1,0,-1,0], date:[1,2,1,1], excursion:[2,1,1,2] };
  const b = change(s, id, effects[how] ?? effects.listen);
  if (how === 'jealous') b.jealous = s.day;
  if ((how === 'date' || how === 'excursion') && b.promised && s.day <= b.promised + 1) {
    b.kept = s.day;
    delete b.promised;
    change(s,id,[2,0,1,1]);
  }
  if (['date','excursion'].includes(how)) b.together ??= s.day;
}
export function thread(s,id) {
  const g = s.girls[id], b = bond(s,id);
  if (!g.met) return 'meet';
  if (b.jealous) return 'jealous';
  if (b.promised && s.day > b.promised + 1) return 'missed';
  if (b.reply === undefined) return 'post';
  if (b.promised) return 'promised';
  if (!b.called && (b.kept || b.repaired || b.last < s.day || g.dates || s.day === DAYS_IN_TERM)) return 'call';
  if (!b.secret && b.called && b.trust + b.ease + b.reliance >= 6) return 'secret';
  if (!b.week && b.together && s.day - b.together >= 7) return 'week';
  return 'quiet';
}
export function unread(s) {
  return HEROINE_IDS.filter(id => !['meet','quiet','promised'].includes(thread(s,id)));
}
export function respond(s,id,type,option) {
  if (!NOTES[id] || thread(s,id) !== type || ![0,1].includes(option)) return false;
  if (type === 'post') {
    const b = change(s,id, option ? [1,0,2,0] : [0,2,0,1]);
    b.reply = option;
    if (!option && s.day < DAYS_IN_TERM) b.promised = s.day;
  } else if (type === 'missed' || type === 'jealous') {
    const b = change(s,id, option ? [0,0,2,0] : [2,0,0,1]);
    delete b[type === 'missed' ? 'promised' : 'jealous'];
    b.repaired = s.day;
    b.boundary = option;
  } else if (type === 'call') {
    const b = change(s,id,option ? [1,0,1,1] : [0,2,0,2]);
    b.called = s.day;
    b.callReply = option;
  } else if (type === 'secret') {
    const b = change(s,id,option ? [1,0,2,0] : [1,2,0,0]);
    b.secret = s.day;
    b.nickname = option === 0;
  } else if (type === 'week') {
    const b = change(s,id,option ? [1,0,1,0] : [0,2,0,1]);
    b.week = s.day;
    b.anniversary = option;
  } else return false;
  return true;
}
export function mood(s,id) {
  const b=bond(s,id), k=thread(s,id);
  if (k==='jealous' || k==='missed') return ['她在等一句解釋。','She’s waiting for an explanation.'];
  if (b.nickname) return ['她把你改名為「'+NOTES[id].nickname[0]+'」。','She saved you as “'+NOTES[id].nickname[1]+'”.'];
  if (b.secret) return ['她願意讓你看見脆弱的一面。','She will let you see her vulnerable side.'];
  if (b.kept) return ['那天你有來，她還記得。','She remembers that you showed up.'];
  if (b.repaired) return b.boundary ? ['她知道你會給她空間。','She knows you’ll give her space.'] : ['你們把心結說開了。','You cleared the air.'];
  if (b.spark > b.ease+2) return ['你靠近時，她會先移開視線。','Her eyes dart away when you get close.'];
  if (b.ease+b.trust>=4) return ['她不再反覆修改要傳給你的訊息。','She’s stopped rewriting every text to you.'];
  return ['她悄悄把你加入了摯友名單。','She added you to her close friends.'];
}
