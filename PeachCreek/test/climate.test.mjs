import assert from 'node:assert/strict';
import test from 'node:test';
import { SEASONS } from '../src/sim/data.mjs';
import { createCounty, seasonOf } from '../src/sim/world.mjs';
import { nextWeather, weatherAt } from '../src/climate.mjs';
import { landmarkKey, quayCenter } from '../src/riverfront.mjs';

test('the seasonal forecast only observes the county and forecasts repeat', () => {
  const town = createCounty({ now: 12, seed: 7 });
  for (let i = 0; i < 32; i++) {
    town.time = town.started + i * SEASONS.length / 4;
    const season = seasonOf(town);
    const before = JSON.stringify(town);
    const sky = weatherAt(town, season, 12);
    assert.ok(['clear', 'mist', season === 3 ? 'snow' : 'rain'].includes(sky));
    if (sky === 'clear') assert.equal(weatherAt(town, season, 6), 'mist');
    let preview = sky;
    for (let j = 0; j < 3; j++) preview = nextWeather(preview, season);
    assert.equal(preview, sky);
    assert.equal(JSON.stringify(town), before);
  }
});

test('a token on the quay belongs to a particular family and must already be in their album', () => {
  const s = { rank: 0 };
  const empty = landmarkKey(s);
  s.neighbors = [{ tile: 0 }];
  assert.equal(landmarkKey(s), empty);
  s.mail = [{ album: [0, 2] }];
  assert.notEqual(landmarkKey(s), empty);
  const first = landmarkKey(s);
  s.neighbors[0].tile = 2;
  assert.notEqual(landmarkKey(s), first);
  s.neighbors[0].tile = 6;
  s.mail[0].album.push(6);
  assert.equal(landmarkKey(s), empty);
  assert.equal(new Set([0, 1, 2, 3].map(quayCenter)).size, 4);
  s.rank++;
  assert.notEqual(landmarkKey(s), empty);
});
