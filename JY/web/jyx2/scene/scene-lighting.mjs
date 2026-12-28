import {
  ContactShadows3D, createGradientCubeTexture3D, createPointLight3D, createSpotLight3D,
} from '@egret/engine/world3d';
import { casements } from './dream-window-light.mjs';

// One plane and one 64px falloff for the entire company. Keep the objects
// outside the event hierarchy. A sprite or an actor hidden by a script has
// no contact to leave behind. The world map has its own sloping receiver.
const walking = {radiusX:.52, radiusZ:.44, opacity:.50, lift:.014};
const seated = {radiusX:.55, radiusZ:.52, opacity:.31, lift:.014};
const carpet = { ...walking, lift:.052 };
export function createFootprints(scene, capacity) {
  const shadows = scene.addChild(new ContactShadows3D(capacity,0x160f18));
  return {
    begin(camera, height) { shadows.beginFrame(camera, height, 1.25); },
    mark(root, pose, room = false) {
      if (!root.visible || shadows.count >= shadows.capacity) return false;
      const [x,y,z] = root.position;
      return shadows.addContact(x,y,z,pose === 'sit' ? seated : room ? carpet : walking);
    },
    get count() { return shadows.count; },
    dispose() { shadows.removeFromParent(); shadows.dispose(); },
  };
}

// Reflection colours are defined separately from the diffuse hemisphere.
// A tiny mipmapped cube gives the lacquered edge of a table, hair and metal
// the same view of their surroundings, without rendering the room twice.
export function lightProbe(scene, zenith, horizon, ground, intensity) {
  const previous = scene.environment, gain = scene.environmentIntensity;
  const cube = createGradientCubeTexture3D(zenith,horizon,ground,16);
  scene.environment = cube;
  scene.environmentIntensity = intensity;
  return { dispose() {
    if (scene.environment === cube) {
      scene.environment = previous;
      scene.environmentIntensity = gain;
    }
    cube.dispose();
  }};
}

export function lightResidence(scene, sceneId) {
  const home = sceneId === 70, river = sceneId === 1;
  const probe = lightProbe(scene,river ? [105,145,168] : [96,118,125],
    home ? [243,207,150] : river ? [240,206,163] : [233,169,117], [84,43,29], .68);
  const lamps = [], windows = [];
  function lamp(x,y,z,intensity) {
    const source = scene.addChild(createPointLight3D({color:0xffae5c, intensity, range:3.15}));
    source.setPosition(x,y,z);
    lamps.push({source,intensity});
  }
  function window(x,y,z, tx,ty,tz, color,intensity,angle) {
    const sun = scene.addChild(createSpotLight3D({color,intensity,angle,range:11,penumbra:.72}));
    sun.setPosition(x,y,z).lookAt(tx,ty,tz);
    windows.push(sun);
  }
  const opening = casements(home,river);
  // The floor uses a sharp lattice mask. A broader, feathered source at
  // each pair of panels lets the same slanted light fall on moving sleeves,
  // faces and dishes, even when the sun itself is occluded by the wall.
  for (const i of [0,2]) {
    const x = opening.x, z = (opening.z[i]+opening.z[i+1])*.5;
    const run = opening.reach * 1.36;
    window(x-.53, 2.28, z, x+run, .57, z+opening.drift*run,
      river ? 0xffebc7 : home ? 0xffdfa8 : 0xffd48d,
      home ? 22 : river ? 13 : 12, home ? .35 : .46);
  }
  if (home) {
    lamp(22.87,1.64,17.94,.59);
    lamp(15.55,1.88,17.91,.39);
    window(25.36,3.12,23.5, 21.96,.27,23.5, 0xe0f3ff,8,.52);
  } else {
    if (river) lamp(24.49,1.72,18.51,1.04);
    else lamp(22.86,2.02,16.11,1.12);
    lamp(river ? 18.61 : 18.05,1.86,20.85,.64);
    window(22,3.25,27.82, 22,.19,23.98, 0xbce8ff,river ? 21 : 12,.49);
  }
  return {
    update(ms, still) {
      const t = still ? 0 : ms * .001;
      for (const {source,intensity} of lamps) {
        const phase = source.position[0] + t*4.53;
        source.intensity = intensity*(1+.042*Math.sin(phase)+.025*Math.sin(phase*2.42));
      }
    },
    dispose() {
      for (const {source} of lamps) source.removeFromParent();
      for (const node of windows) node.removeFromParent();
      probe.dispose();
    },
  };
}
