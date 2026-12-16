import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {TOYS, CHARMS} from '../src/data.mjs';
await import('../vendor/node-register.mjs');
const {stickerFrame,addSticker}=await import('../src/ui/stickers.mjs');

test('each menu, toy and charm sticker occupies one distinct cell in the shipped WebP',async()=>{
  const atlas=await readFile(new URL('../assets/festival-icons.webp',import.meta.url));
  assert.equal(atlas.toString('ascii',8,16),'WEBPVP8X');
  const width=1+atlas.readUIntLE(24,3),height=1+atlas.readUIntLE(27,3);
  const cells=[];
  for(const key of [...TOYS,...CHARMS].map(d=>d.key).concat('heal','bonus','candy','lamp','settings','help','medal','crown')){
    const rect=stickerFrame(key);
    assert.ok(rect,key);
    const {x,y,width:w,height:h}=rect;
    assert.ok(x>0&&y>0&&w>0&&h>0&&x+w<width&&y+h<height,key);
    assert.ok(cells.every(r=>r.x+r.width<x||r.y+r.height<y||x+w<r.x||y+h<r.y),key);
    cells.push(rect);
  }
  assert.equal(stickerFrame('unavailable'),null);
  assert.equal(addSticker(null,null,null,{key:'lamp'}),undefined);
});
