import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPreferences, readStorage, writeStorage } from '../src/storage.mjs';

function installStorage(t, getter) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: getter });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
}

test('a save only uses the requested key and is read back byte for byte', t => {
  const history = [];
  let stored = null;
  installStorage(t, () => ({
    getItem(key) { history.push(['get', key]); return stored; },
    setItem(key, text) { history.push(['set', key]); stored = text; },
  }));
  assert.equal(readStorage('term'), null);
  for (const text of ['{"name":"林夏","day":4}', '']) {
    history.length = 0;
    assert.equal(writeStorage('term', text), true);
    assert.equal(stored, text);
    assert.deepEqual(history, [['set', 'term'], ['get', 'term']]);
    assert.equal(readStorage('term'), text);
  }
});

test('blocked access cannot claim success or interrupt the title screen', t => {
  installStorage(t, () => { throw new Error('storage unavailable'); });
  assert.equal(readStorage('term'), null);
  assert.equal(writeStorage('term', 'new'), false);
  assert.deepEqual(readPreferences('prefs'), {});
});

test('quota errors, ignored writes and failed verification are reported without a reset', t => {
  const history = [];
  const storage = {
    getItem(key) { history.push(['read', key]); return 'old'; },
    setItem(key) { history.push(['write', key]); throw new Error('quota'); },
  };
  installStorage(t, () => storage);
  assert.equal(writeStorage('term', 'new'), false);
  storage.setItem = key => history.push(['write', key]);
  assert.equal(writeStorage('term', 'new'), false);
  storage.getItem = key => { history.push(['read', key]); throw new Error('unreadable'); };
  assert.equal(writeStorage('term', 'new'), false);
  assert.equal(writeStorage('term', null), false);
  assert.deepEqual(history, [
    ['write', 'term'], ['write', 'term'], ['read', 'term'], ['write', 'term'], ['read', 'term'],
  ]);
});

test('preference reads preserve valid v1 fields and never write defaults over damaged records', t => {
  let value;
  const access = [];
  installStorage(t, () => ({
    getItem(key) { access.push(['read', key]); return value; },
    setItem(key) { access.push(['write', key]); },
  }));
  const cases = [
    [null, {}], ['{', {}], ['null', {}], ['42', {}], ['[]', {}],
    ['{"lang":"en","muted":false,"day":7}', { lang: 'en', muted: false }],
    ['{"lang":"zh","muted":true}', { lang: 'zh', muted: true }],
    ['{"lang":"zh-TW","muted":"false"}', { lang: 'zh' }],
    ['{"lang":"zh_CN"}', { lang: 'zh' }],
    ['{"lang":"fr","muted":false}', { muted: false }],
    ['{"lang":["en"],"muted":1}', {}],
  ];
  for (const [raw, expected] of cases) {
    value = raw;
    assert.deepEqual(readPreferences('prefs'), expected);
  }
  assert.deepEqual(access, cases.map(() => ['read', 'prefs']));
});
