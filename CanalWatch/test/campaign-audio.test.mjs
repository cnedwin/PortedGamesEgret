import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ATMOSPHERE, EFFECTS, SAMPLE_RATE, ambienceLevels, createSound, synthesizeAmbience, synthesizeCue, synthesizeScore
} from '../src/sound.mjs';

test('the score, campaign cues and ambience have quiet edges, headroom and fit the mobile decode budget', () => {
  let frames = 0;
  const check = (pcm,name) => {
    assert.equal(pcm[0],0,name);
    assert.equal(pcm.at(-1),0,name);
    let sum = 0, peak = 0;
    for (const sample of pcm) {
      sum += sample*sample;
      peak = Math.max(peak,Math.abs(sample));
    }
    assert.ok(peak <= .87 && Math.sqrt(sum/pcm.length) > .025, name);
    frames += pcm.length;
  };
  for (const name of ['event','choice','flood','loss','canal','skill','delivery','dispatch']) assert.ok(EFFECTS[name]);
  for (const name of Object.keys(EFFECTS)) check(synthesizeCue(name),name);
  for (const name of Object.keys(ATMOSPHERE)) check(synthesizeAmbience(name),name);
  for (const phase of ['ready','battle','boss']) check(synthesizeScore(phase),phase);
  // The browser decodes the mono WAV into 32-bit samples at the context rate.
  assert.ok(Math.ceil(frames*48000/SAMPLE_RATE)*4 < 24*1024*1024);
  assert.deepEqual(synthesizeCue('event'),synthesizeCue('event'));
});

test('market, rain and rowing follow daylight, weather and actual traffic', () => {
  const c = {light:'day',weather:'clear',barges:[{blocked:true}]};
  const idle = ambienceLevels(c,true);
  assert.ok(idle.market > 0 && idle.river > 0 && idle.rain === 0 && idle.oars === 0);
  c.light = 'night';
  c.weather = 'rain';
  c.barges[0].blocked = false;
  const night = ambienceLevels(c,false);
  assert.ok(night.market === 0 && night.rain > 0 && night.oars > 0);
  c.weather = 'storm';
  assert.ok(ambienceLevels(c,false).rain > night.rain);
});

test('no-device fallback honours pause, independent music/effects, and disposal', () => {
  const heard = [];
  let cleanup;
  const game = {
    scope:{use:obj=>{cleanup=obj;}},
    sfx:{names:['coin','powerup','pop','hurt','explosion'],play:p=>heard.push(p)}
  };
  const sound = createSound(game,{music:false});
  sound('delivery');
  sound.pauseMusic();
  sound('canal');
  sound.music(0,'ready');
  sound('dispatch');
  sound.setOn(false);
  assert.equal(game.sfx.muted,true);
  sound.setMusic(true);
  sound('choice');
  sound.setOn(true);
  sound('loss');
  sound.stopMusic();
  cleanup.dispose();
  sound('flood');
  assert.deepEqual(heard,['coin','powerup','hurt']);
});
