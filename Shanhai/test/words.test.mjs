import {test} from 'node:test';
import assert from 'node:assert/strict';
import {copy,words} from '../src/i18n.mjs';
test('every line has two supported languages',()=>{
 for(const [key,[zh,en]] of Object.entries(copy)){
   assert(zh&&en,key);assert.equal(words(key,false),zh);assert.equal(words(key,true),en);
 }
});
