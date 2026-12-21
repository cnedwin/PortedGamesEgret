import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playOut } from '../src/sim/bot.mjs';
import { buildChart, LEAD, timeAt } from '../src/sim/chart.mjs';
import { ENCORE_SONG } from '../src/sim/encore.mjs';
import { advance, createRun } from '../src/sim/judge.mjs';
import { beatMarks, rehearse, chooseReprise } from '../src/sim/reprise.mjs';
import { SONGS, DIFFICULTIES } from '../src/sim/songs.mjs';

const charts = SONGS.flatMap(song => DIFFICULTIES.map(level => buildChart(song, level)));
charts.push(buildChart(ENCORE_SONG, 'normal'));
const tangma = charts.find(c => c.song === 'tangma' && c.difficulty === 'hard');
const verdicts = (chart, miss, ok = []) => chart.notes.map(n => {
  const beat = n.beat - LEAD.beats;
  return miss.includes(beat) ? 'miss' : ok.includes(beat) ? 'ok' : 'great';
});

test('a perfect score has no reprise, and a roll cannot be missed', () => {
  for (const chart of charts) {
    assert.equal(chooseReprise(chart, chart.notes.map(n => n.roll ? 'miss' : 'great')), null);
  }
});

test('a cluster crossing a bar line beats a single miss or many near misses', () => {
  const result = chooseReprise(tangma, verdicts(tangma, [2.5, 9, 35], [32, 32.5, 33.5, 34, 36]));
  assert.deepEqual([result.from, result.to, result.misses], [3, 10, 2]);
  assert.equal(result.chart.notes[0].beat, LEAD.beats);
  assert.equal(result.chart.notes.at(-1).beat, LEAD.beats + 7);
});

test('near misses break ties, then the first equally weak downbeat wins', () => {
  const ranked = chooseReprise(tangma, verdicts(tangma, [1, 14], [13.5]));
  assert.deepEqual([ranked.from, ranked.to, ranked.misses], [9, 16, 1]);
  const near = chooseReprise(tangma, verdicts(tangma, [], [7.5]));
  assert.deepEqual([near.from, near.to, near.misses], [1, 8, 0]);
  const count = near.chart.notes.filter(n => !n.roll).length;
  assert.deepEqual(near.original, { great: count - 1, ok: 1, miss: 0 });
  assert.equal(ranked.original.ok, 1);
  assert.equal(ranked.original.miss, 1);
});

test('a reprise may end or begin on a roll boundary without truncating the roll', () => {
  const before = chooseReprise(tangma, verdicts(tangma, [41, 46]));
  assert.equal(before.to, 48);
  assert.ok(before.chart.notes.every(n => !n.roll));
  const during = chooseReprise(tangma, verdicts(tangma, [51, 54]));
  assert.equal(during.from, 49);
  assert.equal(during.chart.notes[0].roll, 3 * 60 / tangma.bpm);
  assert.ok(playOut(during.chart, { spread: 0 }).rolls > 0);
});

test('each chart keeps the opening and closing notes playable, with independent retries and a fresh count-in', () => {
  for (const chart of charts) {
    const snapshot = structuredClone(chart);
    for (const index of [chart.notes.findIndex(n => !n.roll), chart.notes.length - 1]) {
      const judgements = chart.notes.map(n => n.index === index ? 'miss' : 'great');
      const first = chooseReprise(chart, Object.freeze(judgements));
      const copy = chooseReprise(chart, judgements);
      assert.deepEqual(first, copy);
      assert.equal(first.to - first.from + 1, 8);
      assert.ok(first.from >= 1 && first.to <= chart.beats - LEAD.beats);
      const short = first.chart;
      const start = LEAD.beats + first.from - 1;
      const source = chart.notes.filter(n => n.beat >= start && n.beat < start + 8);
      assert.ok(source.includes(chart.notes[index]));
      assert.equal(short.beats, LEAD.beats + 8);
      assert.ok(short.end < timeAt(chart, short.beats + 2));
      assert.equal(short.notes.length, source.length);
      for (const [i, n] of source.entries()) {
        const beat = n.beat - start + LEAD.beats;
        assert.deepEqual(short.notes[i], { ...n, index: i, beat, t: timeAt(chart, beat) });
        assert.notEqual(short.notes[i], n);
        assert.notEqual(short.notes[i], copy.chart.notes[i]);
      }
      assert.equal(playOut(short, { spread: 0 }).rank, 'perfect');
      const idle = createRun(short);
      assert.equal(advance(idle, short.end).length, source.filter(n => !n.roll).length);
      assert.equal(idle.done, true);
    }
    assert.deepEqual(chart, snapshot);
  }
});

test('80% rehearsal re-times the entire phrase and restores the untouched source without drift',()=>{
  let pairs=0;
  for(const chart of charts){
    const phrase=chooseReprise(chart,chart.notes.map(()=> 'miss'));
    if(!phrase)continue;
    const slow=rehearse(phrase,true);
    assert.deepEqual(beatMarks(slow.chart),beatMarks(phrase.chart));
    assert.equal(slow.chart.bpm,phrase.chart.bpm*.8);
    for(const n of slow.chart.notes){
      const old=phrase.chart.notes[n.index];
      assert.ok(Math.abs((n.t-LEAD.seconds)*.8-(old.t-LEAD.seconds))<1e-8);
      assert.ok(Math.abs(n.roll*.8-old.roll)<1e-8);
      if(n.big)pairs++;
    }
    assert.equal(rehearse(slow).chart,phrase.chart);
    assert.deepEqual(rehearse(slow,true).chart,slow.chart);
  }
  assert.ok(pairs>0);
  const pair=tangma.notes.find(n=>n.big),roll=tangma.notes.find(n=>n.roll);
  const sample={chart:{...tangma,beats:LEAD.beats+8,notes:[
    {...pair,beat:LEAD.beats,index:0},{...roll,beat:LEAD.beats+3,index:1}
  ]}};
  const slow=rehearse(sample,true);
  assert.equal(slow.chart.notes[1].roll,roll.roll/.8);
  assert.deepEqual(beatMarks(slow.chart),['◇─◇','·','·','□━','·','·','·','·']);
  assert.equal(rehearse(slow).chart,sample.chart);
});
