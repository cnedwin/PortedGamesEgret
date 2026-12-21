// 回板只重练失手最多的八拍。正文从第 1 拍起算，谱面则从第 0 拍起算并包含预备拍。
// Rehearse the weakest eight beats. Public beat numbers start at one, after the chart's count-in.
import { LEAD, timeAt } from './chart.mjs';

const PHRASE = 8;
const BAR = 4;

/** Prefer misses, then near misses, then a downbeat. Equal passages keep the earlier start. */
function weaker(start, misses, ok, best) {
  if (!best || misses !== best.misses) return !best || misses > best.misses;
  if (ok !== best.ok) return ok > best.ok;
  return start % BAR === 0 && best.start % BAR !== 0;
}

/** Judgements are indexed by the original note index. Rolls have no individual judgement. */
export function chooseReprise(chart, judgements) {
  const length = chart.beats - LEAD.beats;
  const span = Math.min(length, PHRASE);
  const beats = Array.from({ length }, () => ({ miss: 0, ok: 0 }));
  const insideRoll = new Set();
  for (const note of chart.notes) {
    const at = note.beat - LEAD.beats;
    if (note.roll) {
      // A cut may coincide with either end of a roll, never with its interior.
      const end = at + note.roll * chart.bpm / 60;
      for (let cut = Math.floor(at) + 1; cut < end - 1e-6; cut++) insideRoll.add(cut);
    } else {
      const judgement = judgements[note.index];
      if (judgement === 'miss' || judgement === 'ok') beats[Math.floor(at)][judgement]++;
    }
  }

  let best = null;
  for (let start = 0; start + span <= length; start++) {
    if (insideRoll.has(start) || insideRoll.has(start + span)) continue;
    let misses = 0, ok = 0;
    for (let i = start; i < start + span; i++) {
      misses += beats[i].miss;
      ok += beats[i].ok;
    }
    if ((misses || ok) && weaker(start, misses, ok, best)) best = { start, misses, ok };
  }
  if (!best) return null;

  const first = LEAD.beats + best.start;
  const notes = chart.notes.filter(n => n.beat >= first && n.beat < first + span).map((note, index) => {
    const beat = note.beat - best.start;
    return { ...note, index, beat, t: timeAt(chart, beat) };
  });
  // Leave a beat for the final subdivision to clear its judgement window before the clicks finish.
  const total = LEAD.beats + span;
  return {
    from: best.start + 1, to: best.start + span, misses: best.misses,
    // Compare only the judged notes in this excerpt. A roll has no timing grade.
    original: {
      great: notes.filter(note => !note.roll).length - best.misses - best.ok,
      ok: best.ok, miss: best.misses
    },
    chart: { ...chart, notes, beats: total, end: timeAt(chart, total + 1) }
  };
}

/** Always rebuild from the selected eight beats. Repeat and restart cannot compound the slowdown. */
export function rehearse(passage,slow=false){
  const source=passage.source ?? passage.chart;
  if(!slow)return {...passage,source,chart:source,rate:1};
  const rate=.8;
  const chart={...source,bpm:source.bpm*rate};
  chart.notes=source.notes.map(n=>({...n,t:timeAt(chart,n.beat),roll:n.roll/rate}));
  chart.end=timeAt(chart,chart.beats+1);
  return {...passage,source,chart,rate};
}

export function beatMarks(chart){
  const bars=Array.from({length:chart.beats-LEAD.beats},()=>[]);
  for(const n of chart.notes){
    const beat=Math.floor(n.beat)-LEAD.beats;
    bars[beat].push(n.roll?'□━':n.big?'◇─◇':n.kind==='gong'?'◇':'□');
  }
  return bars.map(b=>b.join('')||'·');
}
