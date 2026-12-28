import {
  createAmbientLight3D, createDirectionalLight3D, createHemisphereLight3D, createPointLight3D,
} from '@egret/engine/world3d';
import { nativeBattleField } from './native-battle-fields.mjs';

// Key, indirect, hemisphere, fill, upper sky, ground bounce, fill colour.
// Keep one shadow caster, including inside the halls. Only the original
// four subterranean fields need the existing pool of local firelight.
const snow = [3.24, .38, 1.15, 1.46, 0xc2dcff, 0xcfdce5, 0xffe3c1];
const garden = [3.60, .39, 1.06, 1.46, 0xe0efff, 0xac9880, 0xffedda];
const grove = [3.82, .32, 1.09, 1.30, 0xc8e6fb, 0x96946b, 0xe1f5ff];
const hall = [3.51, .38, .96, 1.32, 0xb6cde5, 0xcb8862, 0xffdfac];
const terrace = [3.46, .42, 1.14, 1.36, 0xcbe3ff, 0xab9b85, 0xe0edff];
const cave = [2.58, .39, 1.04, 1.06, 0xb7cce8, 0x94594b, 0xadccff];
const dusk = [4.05, .49, 1.11, 1.48, 0xc2c4e8, 0xb26d5a, 0xffcda3];
const lights = [
  snow, grove, grove, terrace, dusk, terrace, grove, garden, dusk, terrace, terrace,
  garden, terrace, grove, hall, hall, cave, cave, cave, hall, hall, terrace, dusk,
  dusk, grove, cave,
];

export function addBattleLighting(scene, field, season, extent) {
  const { outdoor } = nativeBattleField(field);
  const [key, indirect, bounce, fill, sky, groundColor, fillColor] = lights[field];
  const sun = scene.addChild(createDirectionalLight3D({
    color: season.sun, intensity: key / Math.PI, castShadow: true,
  }));
  Object.assign(sun.shadow, { extent, near: .5, far: 83, bias: outdoor ? .00012 : .0006,
    normalBias: .019, radius: field === 0 ? 1.55 : 1.85 });
  scene.addChild(createAmbientLight3D({ color: season.sky, intensity: indirect / Math.PI }));
  scene.addChild(createHemisphereLight3D({ color: sky, groundColor, intensity: bounce / Math.PI }));
  // The camera looks from +X,+Z. A low, off-axis fill lifts hands and the
  // cheek facing us without flattening folds on the key-light side.
  scene.addChild(createDirectionalLight3D({ color: fillColor, intensity: fill / Math.PI }))
    .setPosition(24, 6, 7).lookAt(0, 0, 0);
  if (!outdoor) scene.addChild(createPointLight3D({
    color: 0xffb46b, intensity: 24 * 3.5 ** .7 / Math.PI, range: 15,
  })).setPosition(27, 3.5, 26);
  return sun;
}
