import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as sim from '../src/sim.mjs';
import { signature, cleanFinish, setFinish } from '../src/art/avatar-finishes.mjs';
import { avatarKey, characterSpec, sceneSpec } from '../src/art/story-looks.mjs';
import { fullFace, portraitEar } from '../src/art/avatar-cosmetics.mjs';
import { rigs, outfitSkeleton } from '../src/art/avatar-rig.mjs';
import { fitAtlas, sourceWear } from '../src/art/avatar-atlas.mjs';
import { CAPSULES } from '../src/data/items.mjs';
import { bagFit } from '../src/art/avatar-bags.mjs';
import { portraits } from '../src/art/living-landmarks.mjs';
import { saveLook, loadLook } from '../src/lookbook.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { DATE_SPOTS } from '../src/data/places.mjs';
import { completeDate, replayDate } from '../src/story/keepsake-dates.mjs';
import { keepPhoto } from '../src/snapshots.mjs';

const usual = id => ({ tone:signature[id][0], stud:signature[id][1] });
const copy = state => sim.deserialize(sim.serialize(state));

test('all eight wardrobes recall makeup and jewellery independently and keep v1 outfits bare', () => {
  const s = sim.newGame();
  const ids = ['hero', ...HEROINE_IDS];
  const charm = sim.charmTotal(s);
  for (const id of ids) {
    const actor = s.girls[id] ?? s.hero;
    const old = characterSpec(id, 'smile', s);
    assert.ok(saveLook(s, id, 0));
    setFinish(actor, usual(id));
    const current = characterSpec(id, 'smile', s);
    assert.notEqual(avatarKey(old),avatarKey(current));
    assert.deepEqual(sceneSpec(current, { snapshot:s.lookbook[id].slots[0] }).finish, undefined);
    assert.ok(saveLook(s, id, 1));
    actor.finish.stud = 'none';
    assert.deepEqual(current.finish,usual(id));
  }
  const restored = copy(s);
  for (const id of ids) {
    const actor = restored.girls[id] ?? restored.hero;
    assert.ok(loadLook(restored,id,1,sim.closet(restored,id)));
    assert.deepEqual(actor.finish,usual(id));
    assert.ok(loadLook(restored,id,0,sim.closet(restored,id)));
    assert.equal(Object.hasOwn(actor,'finish'),false);
  }
  assert.equal(sim.charmTotal(restored),charm);
  s.hero.finish = {tone:'__proto__',stud:'toString'};
  assert.equal(copy(s).hero.finish,undefined);
  assert.deepEqual(cleanFinish({tone:'rose',stud:42}), {tone:'rose',stud:'none'});
});

test('photos, date replays, Bai Lu and all invitations keep the original face details', () => {
  const s = sim.newGame();
  setFinish(s.hero, usual('hero'));
  for (const id of HEROINE_IDS) {
    Object.assign(s.girls[id], {met:true, chapter:2, aff:70});
    setFinish(s.girls[id], usual(id));
  }
  s.flags['date:bailu:first:0'] = true;
  assert.ok(completeDate(s,'bailu',DATE_SPOTS[0].id,'day',1));
  assert.ok(keepPhoto(s,{girl:'bailu',scene:'dorm',hero:s.hero,lead:s.girls.bailu}));
  s.bailuZero.stage=2;
  assert.ok(sim.chooseBailuZero(s,'outfit','own'));
  assert.ok(sim.finishBailuZero(s,2));
  const guests = {pool:'linxia',pajama:'tangmi',lounge:'bailu'};
  for (const id of Object.keys(guests)) {
    assert.ok(sim.beginSocial(s,id));
    assert.ok(sim.chooseSocial(s,id,'outfit','borrow'));
    assert.ok(sim.finishSocial(s,id,0));
  }
  for (const actor of [s.hero,...Object.values(s.girls)]) actor.finish.stud='none';
  const restored = copy(s);
  const date = replayDate(restored,'bailu','first');
  const pairs = [[date.outfit,'bailu'],[restored.snapshots[0],'bailu'],
    ...Object.entries(guests).map(([id,girl])=>[restored.socialStories[id].outfit,girl])];
  for (const [shot,id] of pairs) {
    assert.deepEqual(shot.hero.finish,usual('hero'));
    assert.deepEqual(shot.lead.finish,usual(id));
  }
  const face = sceneSpec(characterSpec('bailu','smile',restored), {snapshot:restored.bailuZero.outfit});
  assert.deepEqual(face.finish,usual('bailu'));
});

test('eight signature bags leave enough of the frame image budget for the backdrop', () => {
  const stage = { canvas: (w,h,res) => ({ width:w*res, height:h*res }) };
  let bytes = 0;
  for (const [i,id] of ['hero',...HEROINE_IDS].entries()) {
    const spec = characterSpec(id);
    spec.wear = structuredClone(sourceWear(id));
    spec.wear.acc = [...(spec.wear.acc ?? []).filter(p => p.id !== 'bag'), {id:Object.keys(CAPSULES)[i]+'-pouch'}];
    spec.finish = usual(id);
    const { pages } = fitAtlas(stage,null,id,spec);
    assert.equal(pages[0].width, 696, id);
    for (const page of pages) bytes += page.width*page.height*4;
  }
  // The browser also needs room for the title, menus, shadows and text.
  assert.ok(bytes <= 40*1024*1024, 'roster atlas bytes ' + bytes);
});

test('every painted outfit has face and strap anchors, hair follows the head and greetings differ', () => {
  assert.deepEqual(Object.keys(fullFace).sort(),Object.keys(rigs).sort());
  assert.deepEqual(Object.keys(portraitEar).sort(),Object.keys(portraits).filter(id=>id!=='professor').sort());
  const beats = new Set();
  for (const [id,rig] of Object.entries(rigs)) {
    const [sx,sy,x,y] = bagFit(id,rig);
    assert.ok((sx === null || Number.isFinite(sx)) && Number.isFinite(sy+x+y) && sy<y,id);
    assert.ok(fullFace[id].every(Number.isFinite),id);
    const doc = outfitSkeleton(rig,[]);
    for (const side of [0,1]) {
      const lock = doc.bones.find(b=>b.name==='hair'+side);
      assert.equal(lock.parent,'head');
      assert.equal(lock.y,rig.neck[1]-rig.eyes[1]-15);
    }
    if (Object.hasOwn(signature,id)) beats.add(JSON.stringify(doc.animations.greet.bones.head));
  }
  assert.equal(beats.size,8);
});
