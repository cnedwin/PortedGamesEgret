// All skins are a single, straight-alpha page of leather cutouts. The rig and texture
// are shared. Each performer keeps its own clock, transition history and overlays.
import { admitResourceManifest } from '@egret/contracts/resources';
import { createAssetRef, createAssetType, createSharedGeometry2D, createSharedMaterial2D, Bitmap, DisplayObjectContainer, isTexture, Mesh2D } from '@egret/engine';
import { createBonesRig, createBonesPlayer } from './bones-runtime/egret-bones.mjs';
import { readBytes, readJson, readTexture } from './pictures.mjs';

export async function loadPuppets(engine, scope, names, base) {
  const admitted = admitResourceManifest(await readJson(new URL('manifest.json', base).href));
  if (!admitted.ok) throw Error('The puppet manifest was refused.');
  const entries = new Map(admitted.value.entries.map(entry => [entry.id, entry]));
  const file = id => {
    const { path, sha256 } = entries.get(id).artifact;
    return [new URL(path, base).href, sha256];
  };
  const type = createAssetType('lantern-bones-page', isTexture);
  engine.assets.register(type, { load: ref => readTexture(...file(ref.id)), dispose: texture => texture.dispose() });
  const material = createSharedMaterial2D({ blend: 'normal', filter: 'linear', samplingDomain: 'page' });
  const active = new Set();
  const assets = new Map(await Promise.all(names.map(async name => {
    const id = 'e_' + name, atlas = id + '_atlas', image = id + '_page';
    if (entries.get(id)?.artifactFormatVersion !== 'egret.bones/1' ||
        entries.get(id).dependencies[0] !== atlas || entries.get(atlas).dependencies[0] !== image)
      throw Error('Invalid puppet dependency chain: ' + name);
    const [skeleton, bytes, lease] = await Promise.all([
      readJson(...file(id)), readBytes(...file(atlas)),
      engine.assets.acquire(createAssetRef(type, image)).then(page => scope.use(page))
    ]);
    const rig = createBonesRig(skeleton, new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (skeleton.format !== 'egret.bones/1' || rig.pages.length !== 1 || rig.pages[0].name !== name + '.png' || rig.pages[0].pma)
      throw Error('Expected a native, single-page puppet: ' + name);
    return [name, { rig, lease, material, active, samplePose: sharedSampler() }];
  })));
  // Manually retired actors leave this set on scene changes. Do not retain a
  // disposal callback per soldier for every subsequent replay.
  scope.use({ dispose() { for (const puppet of active) puppet.dispose(); } });
  return name => assets.get(name);
}

// Share only *exact* samples within one tick. A fading, layered or interrupted
// performance always gets its own pose. There is no frame skipping or rounding.
export function sharedSampler() {
  const frames = new Map();
  let last;
  return {
    begin(tick) {
      if (last !== tick) { frames.clear(); last = tick; }
    },
    sample(rig, options) {
      if (options.mix || options.attachments || options.expression) return rig.pose(options);
      const key = options.animation + '/' + options.time;
      if (!frames.has(key)) frames.set(key, rig.pose(options));
      return frames.get(key);
    }
  };
}

const meshes = new WeakMap();
function mesh(pose) {
  if (meshes.has(pose)) return meshes.get(pose);
  // A fixed draw order and four vertices per slot let us submit one Mesh2D per actor.
  const count = pose.draws.length * 4;
  const positions = new Float32Array(count * 2), uvs = new Float32Array(count * 2);
  const lightColors = new Float32Array(count * 4), indices = new Uint16Array(count / 4 * 6);
  let v = 0, index = 0;
  for (const draw of pose.draws) {
    if (draw.page !== 0 || draw.blend !== 'normal' || draw.vertexCount !== 4 || draw.triangles.length !== 6)
      throw Error('Unsupported puppet slot: ' + draw.slot);
    uvs.set(draw.uvs, v * 2);
    for (let i = 0; i < 4; i++) {
      positions[2 * (v + i)] = draw.positions[2 * i];
      positions[2 * (v + i) + 1] = -draw.positions[2 * i + 1];
      lightColors.set(draw.color, 4 * (v + i));
    }
    for (const vertex of draw.triangles) indices[index++] = vertex + v;
    v += 4;
  }
  const data = createSharedGeometry2D({ positions, uvs, indices, lightColors, darkColors: new Float32Array(count * 3) });
  meshes.set(pose, data);
  return data;
}

export function createPuppet(asset, { clone = false } = {}) {
  const { rig, lease, material, active, samplePose } = asset;
  const actor = createBonesPlayer(rig, { samplePose: samplePose.sample });
  const node = new DisplayObjectContainer(), layers = [];
  let fadingFor = 0, cached, cutout, binding, key, queued, rate = 1, size = 1, dirty = true;
  // The ring and staff change instantly. The aura blends in over a half second.
  // Preserve the timelines on other tracks when one of them changes.
  function applyLayers() {
    const controls = [];
    for (const l of layers) {
      if (!l) continue;
      if (l.previous) controls.push({ animation: l.previous.name, time: l.previous.time });
      controls.push({ animation: l.name, time: l.time, weight: l.previous ? l.time / l.mix : 1 });
    }
    if (!actor.setLayers(controls)) throw Error('Invalid puppet layers');
  }
  const puppet = {
    node,
    bones: rig.bones.length,
    get playing() { return actor.clip; },
    play(name, { loop = false, mix = 0.07, key: next = 0 } = {}) {
      if (actor.clip === name && key === next) return;
      fadingFor = actor.clip ? mix : 0;
      actor.play(name, { loop, mix, restart: true });
      key = next;
      queued = undefined;
      dirty = true;
    },
    then(name, { loop = true, mix = 0.12 } = {}) { queued = { name, loop, mix }; },
    layer(track, name, mix = 0.2) {
      const last = layers[track];
      if (last?.name === name) return;
      layers[track] = { name, time: 0, mix, previous: mix && last ? { name: last.name, time: last.time } : undefined };
      applyLayers();
      dirty = true;
    },
    face(direction) { node.scaleX = direction < 0 ? -size : size; },
    scale(value) {
      size = value;
      node.scaleX = Math.sign(node.scaleX || 1) * value;
      node.scaleY = value;
    },
    speed(value) { rate = value; },
    advance(tick) {
      const dt = tick.deltaSeconds * rate;
      if (!dirty && !dt) return [];
      const events = actor.update(dt);
      fadingFor -= dt;
      let fading = false;
      for (const l of layers) {
        if (!l) continue;
        l.time += dt;
        if (l.previous) {
          fading = true;
          l.previous.time += dt;
          if (l.time >= l.mix) l.previous = undefined;
        }
      }
      if (fading) applyLayers();
      if (queued && actor.complete) puppet.play(queued.name, queued);
      const cache = clone && fadingFor <= 0 && asset.cache;
      const frame = cache && cache.frame(actor.clip, actor.time);
      if (frame) {
        if (frame !== cached) {
          if (!cutout) {
            cutout = node.addChild(new Bitmap(cache.lease));
            cutout.scaleX = cutout.scaleY = 1 / cache.scale;
          }
          if (binding) binding.node.visible = false;
          cutout.visible = true;
          cutout.sourceRect = frame;
          cutout.x = frame.left;
          cutout.y = frame.top;
          cached = frame;
        }
        dirty = false;
        return events;
      }
      if (cached) {
        cached = undefined;
        cutout.visible = false;
        if (binding) binding.node.visible = true;
      }
      samplePose.begin(tick);
      const data = mesh(actor.pose());
      if (binding) binding.prepare(lease, data).commit();
      else {
        binding = Mesh2D.createBinding(lease, data);
        binding.node.sharedMaterial = material;
        node.addChild(binding.node);
      }
      dirty = false;
      return events;
    },
    dispose() {
      if (!active.delete(puppet)) return;
      binding?.dispose();
      actor.dispose();
      node.dispose();
    }
  };
  active.add(puppet);
  return puppet;
}
