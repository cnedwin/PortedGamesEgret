import { quatFromAxisAngle, quatMultiply } from '@egret/engine/world3d';
import { homeOpeningAnimation } from '../home3d-actors/opening-animation.mjs';
import { createNativeHomeExit } from '../home3d/native-exit-effect.mjs';
import { createNativeSceneView, loadNativeSceneAssets } from './native-inn-view.mjs';
import { nativeHomeSource } from './home.mjs';

const axes = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

function resolveActor(person, spec) {
  const anchor = spec.anchors?.[person.anchor]?.position;
  return { position: anchor, ...homeOpeningAnimation(person.animation) };
}

function prepareProps(environment, spec) {
  const props = new Map();
  const nodes = new Map();
  environment.scene.traverse(node => { if (!nodes.has(node.name)) nodes.set(node.name, node); });
  // Keep the east canopy outside the camera path to the two silver chests.
  const maple = nodes.get('Tree_14');
  if (maple) maple.setPosition(37.65, maple.position[1], 18.65);
  for (const { slot, model, node, lid, openAxis, openAngle, position: anchor } of spec.props ?? []) {
    const object = nodes.get(node);
    const hinge = nodes.get(lid);
    const axis = axes[openAxis];
    if (!object || !hinge || !axis || !Number.isFinite(openAngle)) continue;
    // The two imported chests are reversed relative to original events 693 and 700.
    const position = anchor.slice();
    if (slot === 6 || slot === 7) {
      position[0] = slot === 6 ? 26.70 : 28.10;
      object.setPosition(...position);
    }
    // Box_2 and Box_3 have their lids extending towards local -X, behind the
    // hinge. Turn their top faces into the footprint of the chest first.
    const closed = hinge.quaternion.slice();
    const reversedLid = model === 'Box_2' || model === 'Box_3';
    if (reversedLid) {
      quatMultiply(closed, hinge.quaternion, quatFromAxisAngle(new Float32Array(4), axes.z, Math.PI));
    }
    // The arched lid is .516 deep for a .59 opening. Stop short of the wall.
    if (model === 'Box_3') hinge.setScale(1.14, 1, 1);
    const rotation = quatFromAxisAngle(new Float32Array(4), axis, reversedLid ? Math.PI * .42 : openAngle);
    const opened = quatMultiply(new Float32Array(4), closed, rotation);
    props.set(slot, { object, hinge, closed, opened, position });
  }

  return {
    slots: [...props.keys()],
    update(events = [], details) {
      const openedSlots = [];
      for (const entry of events) {
        const prop = props.get(entry.slot);
        if (!prop) continue;
        prop.event = entry;
        prop.object.visible = entry.currentPic > 0;
        const open = entry.event1 <= 0;
        if (prop.open !== open) {
          prop.hinge.setQuaternion(...(open ? prop.opened : prop.closed));
          prop.open = open;
        }
        if (open && prop.object.visible) openedSlots.push(entry.slot);
        if (entry.event1 > 0 && prop.object.visible) details?.offer(entry, prop.position, 1.36);
      }
      return openedSlots;
    },
    pick({ ray }) {
      let nearest;
      let distance = Infinity;
      for (const { object, event } of props.values()) {
        if (!object.visible || !(event?.event1 > 0)) continue;
        const hit = ray.intersect(object, { firstHitOnly: true })[0];
        if (!hit || hit.distance >= distance) continue;
        distance = hit.distance;
        nearest = { x: event.x, y: event.y };
      }
      return nearest;
    },
  };
}

const homeView = {
  ...nativeHomeSource, classKey: 'home3d',
  terrainEdge: false, requireInstancing: true, prepareFirstFrame: true,
  resolveActor, prepareProps, createExitEffect: createNativeHomeExit,
};

export function createNativeHomeView(viewport, overlay, options) {
  return createNativeSceneView(viewport, overlay, options, homeView);
}

// Decode the home assets while the selected game's original data and 2D fallback are prepared.
export async function prepareNativeHomeView(spec) {
  const assets = await loadNativeSceneAssets(homeView, spec);
  return {
    async create(viewport, overlay, options) {
      try { return await createNativeSceneView(viewport, overlay, options, homeView, assets); }
      catch (error) { assets.dispose(); throw error; }
    },
    dispose: assets.dispose,
  };
}
