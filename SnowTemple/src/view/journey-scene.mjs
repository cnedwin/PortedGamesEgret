// Entered only after a continuation is selected. The chapter owns its meshes and materials.
// The original map, the FX pool's pad and column, and the mounted actor bodies are borrowed.
import {
  Mesh3D, Object3D, createPointLight3D, createStandardMaterial3D, createUnlitMaterial3D
} from '@egret/engine/world3d';
import { rgb } from './build.mjs';
import { buildRelay, buildDawn } from './journey-court.mjs';
import { buildLanding } from './journey-river.mjs';
import { createObjectives } from './journey-markers.mjs';

const lighting = {
  2: { key: [-23, 23, -10], moon: 0xf2c6a8, sky: 0xdaa5a2, fog: 0x65383a, density: 0.019 },
  3: { key: [-12, 29, -17], moon: 0xa8dafa, sky: 0x97c0ea, fog: 0x214663, density: 0.021 },
  4: { key: [19, 16, -23], moon: 0xffcf8a, sky: 0xbad5f4, fog: 0xffca97, density: 0.013 }
};

export function createJourneyScene(chapter, { scene, fx, landscape, scenery, moon, sky, bounce, detail }) {
  const river = chapter === 3, light = lighting[chapter];
  const prior = {
    background: scene.background, fog: scene.fog, moon: moon.color.slice(), sky: sky.color.slice(),
    direct: moon.intensity, ambient: sky.intensity, bounce: bounce.intensity
  };
  const resources = new Set(), hidden = [], nodes = [], programs = [];
  const own = resource => {
    resources.add(resource);
    return resource;
  };
  function hide(node) {
    if (!node.visible) return;
    hidden.push(node);
    node.visible = false;
  }
  const root = new Object3D();
  root.name = 'journey-' + chapter;
  function mesh(name, source, material, parent = root, shadow = true) {
    const geometry = source.geometry ? own(source.geometry()) : source;
    const node = new Mesh3D(geometry, material);
    node.name = name;
    node.castShadow = shadow;
    node.receiveShadow = material.shading !== 'unlit';
    parent.addChild(node);
    nodes.push(node);
    return node;
  }
  const lights = river ? [] : [...scenery.lights];
  const tall = river ? [] : [...scenery.tall];
  function lamp(x, y, z, intensity, range, fire = false) {
    const source = createPointLight3D({ color: fire ? 0xff742c : 0xffb65f, intensity: 0, range });
    source.setPosition(x, y, z);
    root.addChild(source);
    const halo = { x, y, z, size: fire ? 3.3 : 2.25, colour: fire ? [1, 0.36, 0.08] : [1, 0.66, 0.25], strength: 0 };
    const result = { x, y, z, fire, light: source, share: 0, intensity, flicker: fire ? 0.26 : 0.09, halo };
    lights.push(result);
    return result;
  }
  const kit = {
    root, mesh, lamp, hide, tall, fx, detail, own,
    standard: options => own(createStandardMaterial3D({ vertexColors: true, roughness: 0.74, ...options })),
    unlit: options => own(createUnlitMaterial3D({ side: 'double', ...options }))
  };
  let seed = chapter;
  kit.rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  function dispose() {
    root.removeFromParent();
    // A captain's extra armour is mounted directly on the animated skeleton.
    for (const node of nodes) node.removeFromParent();
    for (const resource of resources) resource.dispose();
    for (const node of hidden) node.visible = true;
    scene.fog = prior.fog;
    scene.background = prior.background;
    moon.color.set(prior.moon);
    sky.color.set(prior.sky);
    moon.intensity = prior.direct;
    sky.intensity = prior.ambient;
    bounce.intensity = prior.bounce;
  }
  try {
    if (river) for (const node of landscape) hide(node);
    const art = [null, null, buildRelay, buildLanding, buildDawn][chapter](kit);
    const markers = createObjectives(kit, chapter);
    // Include one draw for every chapter-specific program, even while its objective is dormant.
    const seen = new Set();
    for (const node of nodes) {
      const key = node.material.shader?.key;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      programs.push(node);
    }
    scene.addChild(root);
    scene.background = rgb(river ? 0x182749 : light.fog);
    scene.fog = { kind: 'exponential', color: rgb(light.fog), density: light.density };
    moon.color.set(rgb(light.moon));
    sky.color.set(rgb(light.sky));
    return {
      river, lights, key: light.key, fill: river ? 0.28 : 0.14, tall, programs, dispose, dressCaptain: art.dressCaptain,
      update(game, time, dt) {
        const state = game.journey;
        if (state.chapter !== chapter) return;
        if (chapter === 4) {
          const rise = state.progress;
          moon.intensity = 0.72 + 0.41 * rise;
          sky.intensity = 0.29 + 0.09 * rise;
          bounce.intensity = 0.072;
        } else {
          moon.intensity = river ? 0.60 : 0.40;
          sky.intensity = river ? 0.23 : 0.16;
          bounce.intensity = river ? 0.05 : 0.035;
        }
        art.update(game, time, dt);
        markers(state, time);
      }
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
