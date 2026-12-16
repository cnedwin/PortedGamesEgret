import test from 'node:test';
import assert from 'node:assert/strict';
import {createJournal} from '../src/journal.mjs';

const round = (skin = 0) => ({
  state: 'won', kills: 90, lantern: { chains: 9, perfect: 4, drums: 5 },
  pandas: [{ skin, human: true, bestCombo: 3 }]
});
test('one reward per game and per day, stamps survive reloads and midnight', () => {
  const map = new Map(), store = { getItem: k => map.get(k), setItem: (k,v) => map.set(k,v) };
  const date = new Date(2026,11,15,23,59), now = () => date;
  const book = createJournal(store, now), g = round();
  assert.equal(book.settle({...g, state:'play'}, 'zh'), undefined);
  const first = book.settle(g,'zh');
  assert.ok(first.awards.includes('今日挑战'));
  assert.equal(first, book.settle(g,'zh'));
  const next = createJournal(store, now);
  assert.equal(next.summary('zh').stars, first.stars);
  assert.equal(next.settle(round(),'en').gained, 4);
  date.setMinutes(61);
  assert.match(next.summary('en').daily, / 0\//);
  assert.ok(next.settle(round(1),'en').awards.includes('Daily challenge'));
  for(let i=2;i<7;i++) next.settle(round(i),'zh');
  assert.ok(next.settle(round(7),'zh').awards.includes('八味团圆'));
  assert.equal(next.summary('zh').collection,255);
});
test('classic tricks also earn stamps, damaged storage cannot block results', () => {
  const book = createJournal({getItem:()=>'{', setItem:()=>{throw Error('denied')}});
  const game=round(3);
  game.lantern=null;
  game.state='lost';
  game.pandas[0].tricks={bump:true,slam:true,roll:true};
  assert.equal(book.settle(game,'en').collection,8);
  assert.equal(book.summary('en').medals,2);
});

test('stretch stars are extra, only paid on surviving to the bell', () => {
  const score = (chains, state='won') => {
    const game = round();
    game.state = state;
    game.lantern.chains = chains;
    return createJournal(null, () => new Date(2026,11,15)).settle(game,'en');
  };
  assert.ok(score(12).awards.includes('Silver'));
  assert.equal(score(25).gained,score(12).gained+3);
  assert.ok(score(25).awards.includes('Gold'));
  assert.ok(!score(26,'lost').awards.includes('Gold'));
});
