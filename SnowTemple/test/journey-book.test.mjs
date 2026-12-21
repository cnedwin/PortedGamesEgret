import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { createSnowLocale } from '../src/i18n.mjs';
import { journeyPage } from '../src/journey/story.mjs';
import { journeyGoal } from '../src/journey/guidance.mjs';
import { closingShot } from '../src/journey/direction.mjs';
import { createJourneyGame } from '../src/rules/journey.mjs';
import { step } from '../src/rules/game.mjs';
import { createJourneyBot } from './journey-bot.mjs';
const { BOOK, openJourney } = await import('../src/journey/ledger.mjs');

function memory() {
  const map = new Map();
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, data) => map.set(key, data),
    removeItem: key => map.delete(key)
  };
}
function clear(book, letters = true) {
  const game = createJourneyGame(7, {
    chapter: book.chapter, boons: book.boons, vow: book.data.vow, hunt: book.data.hunt
  });
  const bot = createJourneyBot({ letters, eastFirst: game.journey.hunt });
  const { t } = createSnowLocale('en');
  const initial = [...game.boons];
  for (let i = 0; i < 60 * 120 && !game.over; i++) {
    step(game, bot(game), 1/60);
    if (i % 60 === 0) {
      const [task, sub] = journeyGoal(game, t);
      assert.doesNotMatch(t(task) + sub, /NaN|undefined|[\u3400-\u9fff]/);
    }
  }
  assert.equal(game.stage, 'done');
  const health = game.hero.hp, elapsed = game.time, skill = game.hero.state;
  const shot = closingShot(game, true);
  for (let frame = 0; frame < 180; frame++) {
    const picture = shot.advance(1/60);
    assert.notEqual(picture.hero, game.hero);
    const { eye, look } = shot.at(frame/180);
    assert.ok([...eye, ...look].every(Number.isFinite));
  }
  assert.deepEqual([game.hero.hp,game.time,game.hero.state],[health,elapsed,skill]);
  const receipt = book.result(game, elapsed);
  assert.ok(receipt.best <= receipt.seconds);
  return initial;
}

test('three letters, replay and both patrol variants survive reloads, separately from chapter I', () => {
  const storage = memory();
  storage.setItem('snow-temple-progress','{"wave":8,"tier":2,"open":2}');
  const ending = () => journeyPage(openJourney(storage), 'ending', createSnowLocale('zh').t).heading;
  let book = openJourney(storage);
  assert.equal(book.choose(4),false);
  book.toggleHunt();
  assert.equal(book.data.hunt,false);
  book.oath('pursuit');
  assert.deepEqual(clear(book,false),[]);
  book = openJourney(storage);
  assert.equal(book.chapter,3);
  assert.equal(book.data.vow,'pursuit');
  assert.ok(clear(book).includes('keen'));
  book = openJourney(storage);
  assert.ok(clear(book).includes('piercing'));
  const lessons = {...book.data.lessons};
  assert.equal(ending(),'雪上无名');
  assert.ok(book.choose(2));
  clear(book);
  assert.equal(ending(),'灯下有名');
  assert.deepEqual(book.data.lessons,lessons);
  book.toggleHunt();
  for (const id of [4,2,3]) {
    book = openJourney(storage);
    assert.equal(book.data.hunt,true);
    assert.ok(book.choose(id));
    assert.ok(clear(book).includes('parryBreath'));
  }
  assert.equal(ending(),'人间有灯');
  assert.equal(openJourney(storage).data.hunted.length,3);
  assert.equal(storage.getItem('snow-temple-progress'),'{"wave":8,"tier":2,"open":2}');
});

test('a failed run, an invalid save or a practice route cannot invent clears', () => {
  const storage = memory();
  const practice = openJourney(storage,true);
  clear(practice);
  assert.equal(storage.getItem(BOOK),null);
  storage.setItem(BOOK,JSON.stringify({cleared:[2,4],lessons:{2:'__proto__'},hunt:true,letters:[3,4]}));
  const book = openJourney(storage);
  assert.deepEqual(book.data.cleared,[2]);
  assert.deepEqual(book.data.letters,[]);
  assert.equal(book.data.hunt,false);
  assert.deepEqual(book.boons,['keen']);
  assert.equal(book.result(createJourneyGame(7,{chapter:3}),1),null);
  assert.deepEqual(book.data.cleared,[2]);
  storage.setItem(BOOK,'broken');
  const safe = openJourney(storage);
  assert.equal(storage.getItem(BOOK+'.unread'),'broken');
  assert.equal(safe.chapter,2);
  storage.setItem=()=>{throw new Error('full');};
  safe.oath('pursuit');
  assert.equal(safe.volatile,true);
});
