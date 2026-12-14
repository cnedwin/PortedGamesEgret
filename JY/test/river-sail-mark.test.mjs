import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createSailMark } = await import('../web/jyx2/scene/river-sail-mark.mjs');
const { createNativeWorldShip } = await import('../web/jyx2/scene/native-world-ship.mjs');

test('the sail mask uses two inks over a neutral edge and remains owned by the map', () => {
  const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis,'document');
  const pathDescriptor = Object.getOwnPropertyDescriptor(globalThis,'Path2D');
  const commands=[];
  const ctx={
    scale(...args){commands.push(['scale',...args]);},
    fillRect(...args){commands.push(['base',this.fillStyle,...args]);},
    fill(path){commands.push(['fill',this.fillStyle,path?.d]);},
    stroke(path){commands.push(['stroke',this.strokeStyle,this.lineWidth,path?.d]);},
    beginPath(){commands.push(['start']);},
    arc(...args){commands.push(['arc',...args]);}
  };
  const canvas={getContext(name){assert.equal(name,'2d');return ctx;}};
  const doc={createElement(tag){assert.equal(tag,'canvas');return canvas;}};
  class Path { constructor(d){this.d=d;} }
  Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
  Object.defineProperty(globalThis,'Path2D',{value:Path,configurable:true});
  let texture, vessel;
  try {
    texture=createSailMark();
    assert.equal(texture.source,canvas);
    assert.deepEqual([canvas.width,canvas.height],[256,256]);
    assert.deepEqual([texture.flipY,texture.mipmaps,texture.anisotropy,texture.wrapS,texture.wrapT],
      [true,true,4,'clamp','clamp']);
    assert.deepEqual(commands.slice(0,2),[['scale',4,4],['base','#ffffff',0,0,64,64]]);
    assert.deepEqual(commands[2].slice(0,2),['fill','#ff0000']);
    assert.match(commands[2][2],/^M 5\.5 19\.8 L .+ Z$/);
    assert.deepEqual(commands[3].slice(0,3),['stroke','#ff00ff',3.6]);
    assert.match(commands[3][3],/^M 39\.6 40\.7 C .+ 55\.3 55\.3$/);
    assert.equal(ctx.lineCap,'round');
    assert.deepEqual(commands.slice(4),[
      ['start'],['arc',37,39.5,3.5,0,2*Math.PI],['stroke','#ff00ff',2.5,undefined],
      ['start'],['arc',55.3,55.3,2.2,0,2*Math.PI],['fill','#ff00ff',undefined]
    ]);
    vessel=createNativeWorldShip({sail:texture});
    const [body,rig] = vessel.ship.children;
    assert.equal(rig.material.map,texture);
    assert.equal(rig.material,body.material);
    vessel.dispose();
    assert.ok(rig.material.isDisposed);
    assert.equal(texture.isDisposed,false);
  } finally {
    vessel?.dispose();
    texture?.dispose();
    if(documentDescriptor)Object.defineProperty(globalThis,'document',documentDescriptor);
    else delete globalThis.document;
    if(pathDescriptor)Object.defineProperty(globalThis,'Path2D',pathDescriptor);
    else delete globalThis.Path2D;
  }
  assert.ok(texture.isDisposed);
});
