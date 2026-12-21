// The phone only records a conversation. The campus clock, schedules and
// date rules remain authoritative, including weekends and end of term.
import { HEROINE_IDS, HEROINES } from './data/cast.mjs';
import { DAYS_IN_TERM, DATE_SPOTS, SLOTS_OF_DAY } from './data/places.mjs';
import { firstEveningStatus, markFirstEveningRead, LAP_NOTE } from './first-evening.mjs';
import { clock, whereIs, placeOpen, DATE_EVERY, DATE_AFFECTION } from './sim.mjs';
import { dateProgress } from './story/keepsake-dates.mjs';
import { FIRST_NOTES } from './story/first-notes.mjs';
import { AFTERGLOW } from './story/afterglow-lines.mjs';

export function nextMeeting(s, girl, { from = s.day, at, destination } = {}) {
  if (s.finale || !Object.hasOwn(HEROINES, girl)) return null;
  for (let day = Math.max(from, s.day); day <= DAYS_IN_TERM; day++) {
    for (let slot = day === s.day ? s.slot : 0; slot < SLOTS_OF_DAY.length; slot++) {
      const when = { day, slot };
      const place = whereIs(when, girl);
      if (!place || (at && place !== at) || !placeOpen(when, place)) continue;
      if (destination && !placeOpen(when, destination)) continue;
      return { day, slot, place, now: clock(when).absolute === clock(s).absolute };
    }
  }
  return null;
}

export function datePlan(s, girl) {
  const { step, scene } = dateProgress(s, girl);
  if (step !== 'second') return null;
  const g = s.girls[girl];
  const spot = DATE_SPOTS.find(spot => spot.id === scene.spot);
  const meeting = nextMeeting(s, girl, { from: g.dateDay + DATE_EVERY, destination: spot.id });
  const needs = [];
  if (g.aff < DATE_AFFECTION) needs.push(['好感 ' + DATE_AFFECTION, DATE_AFFECTION + ' affection']);
  if (s.energy < 20) needs.push(['體力 20', '20 energy']);
  if (s.money < spot.cost) needs.push(['再存 ¥' + (spot.cost - s.money), '¥' + (spot.cost - s.money) + ' more']);
  return { spot, meeting, needs, ready: Boolean(meeting?.now && !needs.length) };
}

function thread(id, girl, kind, record, lines, scene) {
  const choice = [0, 1].includes(record.reply) ? record.reply : null;
  return { id, girl, kind, day: record.day, read: choice !== null || record.read === true,
    choice, reunited: choice !== null && record.reunited === true, lines, scene };
}

export function inbox(s) {
  const items = [];
  const first = firstEveningStatus(s);
  const lap=s.firstEvening?.lapNote;
  if(first?.phase==='missed' && lap?.day===first.day+1 && lap.day<=s.day)
    items.push(thread('linxia-lap','linxia','lap',lap,LAP_NOTE));
  if (first) items.push({ id: 'first-evening', girl: 'linxia', kind: 'evening', ...first });
  for (const girl of HEROINE_IDS) {
    const g = s.girls[girl];
    if (!g?.met) continue;
    if (g.firstNote?.day > 0 && g.firstNote.day <= s.day) {
      items.push(thread('hello-' + girl, girl, 'hello', g.firstNote, FIRST_NOTES[girl]));
    }
    const { scene, step } = dateProgress(s, girl);
    if (!scene) continue;
    const record = g.keepsake[step === 'complete' ? 'second' : 'first'];
    if (!(record?.day > 0 && record.day <= s.day)) continue;
    if (step === 'second') {
      items.push(thread('promise-' + girl, girl, 'promise', record, null, scene));
    } else if (record.spot === scene.spot) {
      items.push(thread(scene.id, girl, 'after', record, AFTERGLOW[girl][scene.side], scene));
    }
  }
  return items.sort((a, b) => Number(a.read) - Number(b.read) || b.day - a.day);
}

function recordFor(s, item) {
  const g = s.girls[item.girl];
  if (item.kind === 'lap') return s.firstEvening.lapNote;
  if (item.kind === 'hello') return g.firstNote;
  if (item.kind === 'promise') return g.keepsake.first;
  if (item.kind === 'after') return g.keepsake.second;
}

export function readMessage(s, id) {
  const item = inbox(s).find(row => row.id === id);
  if (!item || item.read) return false;
  if (item.kind === 'evening') return markFirstEveningRead(s);
  recordFor(s, item).read = true;
  return true;
}

export function sendReply(s, id, choice) {
  const item = inbox(s).find(row => row.id === id);
  if (s.finale || !item?.lines || item.choice !== null || ![0, 1].includes(choice)) return false;
  Object.assign(recordFor(s, item), { read: true, reply: choice });
  return true;
}

/** The next face-to-face visit can recall one exchange, never a replay or a map preview. */
export function reunion(s, girl) {
  if (s.finale || whereIs(s, girl) !== s.place || !s.place || !placeOpen(s, s.place)) return null;
  const waiting=inbox(s).filter(row => row.girl === girl && row.lines && row.choice !== null && !row.reunited);
  const item=waiting.find(row=>row.kind==='lap')??waiting[0];
  if (!item) return null;
  return { id: item.id, line: item.lines.choices[item.choice].reunion };
}

export function finishReunion(s, girl, id) {
  if (!id || reunion(s, girl)?.id !== id) return false;
  const item = inbox(s).find(row => row.id === id);
  recordFor(s, item).reunited = true;
  return true;
}
