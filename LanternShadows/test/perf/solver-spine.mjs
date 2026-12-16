// Diagnostic only. The benchmark builder resolves this alias to Wing's official
// Spine Core module. Neither this adapter nor the runtime enters the game bundle.
import * as spine from 'lantern-spine-core';

class Page extends spine.Texture {
  setFilters() {}
  setWraps() {}
  dispose() {}
}

// One immutable set of animation data per rig, separate state and output buffers per actor.
export function createSpineFactory(document, atlasText, { freezeOutgoing = true, slotOutput = false, alignLoops = false } = {}) {
  const { format, ...json } = document;
  if (format !== 'egret.bones/1') throw Error('Expected a native Egret Bones document');
  json.skeleton = { ...json.skeleton, spine: '4.3.13' };
  const atlas = new spine.TextureAtlas(atlasText);
  if (atlas.pages.length !== 1 || atlas.pages[0].pma) throw Error('Expected a single straight-alpha page');
  const [page] = atlas.pages;
  page.setTexture(new Page({width: page.width, height: page.height}));
  const data = new spine.SkeletonJson(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(json);
  const stateData = new spine.AnimationStateData(data);
  stateData.defaultMix = 0;
  function createActor() {
    const skeleton = new spine.Skeleton(data);
    skeleton.setupPose();
    skeleton.updateWorldTransform(spine.Physics.reset);
    const state = new spine.AnimationState(stateData);
    const renderer = new spine.SkeletonRendererCore();
    let events = [], current, snapDuration = 0, corrections = 0;
    state.addListener({event(entry, marker) {
      events.push({time: marker.time, name: marker.data.name, int: marker.intValue,
        float: marker.floatValue, string: marker.stringValue, clip: entry.animation.name});
    }});
    function animate(seconds) {
      events = [];
      state.update(seconds);
      // Optional clone replay control. At a float32 loop boundary the Bones
      // clock samples frame zero. Never retime a clip carrying event keys.
      if (snapDuration) {
        const t = current.trackTime, boundary = Math.round(t / snapDuration) * snapDuration;
        if (boundary > 0 && t !== boundary && Math.abs(t - boundary) <= Math.min(t * 2**-23, snapDuration / 10000)) {
          current.trackTime = boundary;
          corrections++;
        }
      }
      state.apply(skeleton);
      skeleton.update(seconds);
      return events;
    }
    const world = () => skeleton.updateWorldTransform(spine.Physics.update);
    const render = () => renderer.render(skeleton, false, undefined, 2);
    // Match the game's slot-level contract using official Spine region math.
    // No extra merge to one command followed by splitting it back into quads.
    function regions() {
      const draws = [], tint = skeleton.color;
      for (const slot of skeleton.drawOrder.appliedPose) {
        const pose = slot.appliedPose, region = pose.attachment;
        if (!(region instanceof spine.RegionAttachment) || slot.data.blendMode !== spine.BlendMode.Normal ||
            !slot.bone.active || pose.darkColor) throw Error('Expected active, single-tint Wukong quads');
        const seq = region.sequence;
        const frame = seq.resolveIndex(pose);
        const positions = new Float32Array(8);
        region.computeWorldVertices(slot, region.getOffsets(pose), positions, 0, 2);
        const a = pose.color, b = region.color;
        draws.push({
          slot: slot.data.name, attachment: region.name, type: 'region',
          page: 0, blend: 'normal', vertexCount: 4, positions,
          uvs: seq.getUVs(frame).slice(), triangles: renderer.quadIndices.slice(),
          color: [a.r*b.r*tint.r, a.g*b.g*tint.g, a.b*b.b*tint.b, a.a*b.a*tint.a]
        });
      }
      return {draws};
    }
    return {
      skeleton, animate, world, render,
      get corrections() { return corrections; },
      get clip() { return current?.animation.name ?? null; },
      get time() { return current ? (current.loop ? current.trackTime : current.getAnimationTime()) : 0; },
      get complete() { return !!current && !current.loop && current.trackTime >= current.animation.duration; },
      play(name, {loop = true, mix = 0.12, restart = false} = {}) {
        if (!restart && current?.animation.name === name && current.loop === loop) return;
        const entry = state.setAnimation(0, name, loop);
        entry.mixDuration = current ? mix : 0;
        // Bones samples the previous clip at the transition's start time.
        if (freezeOutgoing && mix && entry.mixingFrom) entry.mixingFrom.timeScale = 0;
        current = entry;
        snapDuration = alignLoops && loop && !json.animations[name].events?.length ? entry.animation.duration : 0;
      },
      setLayers(layers) {
        if (layers.length !== 1 || Object.keys(layers[0]).some(k => k !== 'animation')) return false;
        state.setAnimation(1, layers[0].animation, true).mixDuration = 0;
        return true;
      },
      update(seconds) {
        const fired = animate(seconds);
        world();
        return fired;
      },
      // Compatibility path for diagnostics built before direct regions were added.
      pose() {
        if (slotOutput) return regions();
        const row = render();
        const slots = skeleton.drawOrder.appliedPose;
        if (!row || row.next || row.numVertices !== slots.length * 4 ||
            row.numIndices !== slots.length * 6 || row.blendMode !== spine.BlendMode.Normal)
          throw Error('Expected one normal four-vertex quad per Wukong slot');
        return {draws: slots.map((slot, i) => {
          const c = row.colors[i * 4];
          return {
            slot: slot.data.name, attachment: slot.appliedPose.attachment.name,
            type: 'region', page: 0, blend: 'normal', vertexCount: 4,
            positions: row.positions.slice(i * 8, i * 8 + 8),
            uvs: row.uvs.slice(i * 8, i * 8 + 8),
            triangles: row.indices.slice(i * 6, i * 6 + 6).map(index => index - i * 4),
            color: [((c >>> 16) & 255) / 255, ((c >>> 8) & 255) / 255, (c & 255) / 255, (c >>> 24) / 255]
          };
        })};
      },
      dispose() { state.clearTracks(); }
    };
  }
  createActor.data = data;
  return createActor;
}
