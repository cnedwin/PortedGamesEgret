import * as egret from '@egret/engine';
import { prepareBones } from '../../lib/egret-bones/bones-player.mjs';
import { outfitSkeleton } from './avatar-rig.mjs';

// Only the cloth and dye pixels change between most fittings. The validated
// mesh, bind weights and clip definitions can be shared across those changes.
const plans = new WeakMap();
function plan(rig, layers, pages) {
  const atlas = pages.map(({ width, height }, page) => {
    const regions = layers.filter(layer => layer.page === page)
      .map(layer => layer.name + '\nbounds: ' + layer.region.join(',')).join('\n');
    return ['p' + page + '.png', 'size: ' + width + ',' + height, 'filter: Linear,Linear',
      'repeat: none', 'pma: false', regions, ''].join('\n');
  }).join('\n');
  const key = JSON.stringify([atlas, layers.map(({ x, y, legSide, binding, skin }) => [x, y, legSide, binding, skin])]);
  const previous = plans.get(rig);
  if (previous?.key === key) return previous;
  const skeleton = outfitSkeleton(rig, layers);
  const next = { key, mount: prepareBones(skeleton, atlas), bones: skeleton.bones.map(b => b.name),
    slots: skeleton.slots.map(s => s.name), format: skeleton.format };
  plans.set(rig, next);
  return next;
}

// A content stamp for regression checks only. Never use it for lease identity.
function stamp(data) {
  const pixels = new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4);
  let code = 2166136261;
  for (const pixel of pixels) code = Math.imul(code ^ pixel, 16777619);
  return (code >>> 0).toString(16);
}

export async function loadRig(stage, { rig, layers, pages, items, splitBase }, active) {
  if (!active()) return;
  const compiled = plan(rig, layers, pages);
  const stamps = [];
  const parent = new egret.DisplayObjectContainer();
  // Prepare offstage. Only the latest completed outfit is allowed to attach.
  // Wing's Mesh2D adapter consumes the same leases as the rest of this scene.
  let mounted;
  try {
    mounted = await compiled.mount({
      egret, engine: stage.engine, parent,
      pageUrl: name => name,
      nativeTextures: {
        loadTexture(name) {
          const index = pages.findIndex((_, i) => name === 'p' + i + '.png');
          const page = index === 0 && splitBase ? splitBase() : pages[index];
          const image = page.getContext('2d').getImageData(0, 0, page.width, page.height);
          stamps[index] = stamp(image.data);
          return stage.texture(image);
        },
      },
      initialize: actor => actor.play('idle', { mix: 0 }),
    });
    if (!active()) { mounted.dispose(); parent.dispose(); return; }
  } catch (e) {
    parent.dispose();
    throw e;
  }
  const info = {format: compiled.format, bones: compiled.bones, slots: compiled.slots, clips: mounted.clips, items,
    garments: Object.fromEntries(layers.map(layer => [layer.name,layer.skin]))};
  let tick = 0, closed = false;
  return {
    node: parent, rig, info, fingerprint: stamps.join('.'),
    get animation() {
      return { ...info, clip: mounted.clip, tick, meshes: mounted.node.numChildren };
    },
    play(clip, loop) {
      mounted.play(clip, { loop, restart: !loop, mix: .12 });
    },
    advance(seconds) {
      if (closed) return;
      mounted.update(seconds);
      tick++;
      if (mounted.complete) mounted.play('idle', { mix: .16 });
    },
    dispose() {
      if (closed) return;
      closed = true;
      parent.parent?.removeChild(parent);
      mounted.dispose();
      parent.dispose();
    },
  };
}
