import { AnimationMixer3D, Mesh3D } from '@egret/engine/world3d';

const linear = values => values.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const heroBody = 'M2_P00_body_002xxx';
const finished = new WeakSet();

// Home and inn share the same P00 body atlas and rest pose (Z up). Shade
// the existing RGB stream once, before its first upload. Keep the original
// painted features, UV seams, normals, skin weights and draw layout intact.
export function shadeSceneHero(node) {
  if (node.name !== heroBody || !(node instanceof Mesh3D)) return;
  const geometry = node.geometry;
  const color = geometry.getAttribute('color');
  if (!color || color.itemSize !== 3 || finished.has(color)) return;
  const uv = geometry.getAttribute('uv')?.data;
  const position = geometry.getAttribute('position')?.data;
  const normal = geometry.getAttribute('normal')?.data;
  if (!uv || !position || !normal) return;
  for (let i = 0, v = 0; i < color.count; i++, v += 3) {
    const u = uv[2 * i], t = uv[2 * i + 1], z = position[v + 2];
    // A shallow, baked fold shadow follows the cloth as the bones move.
    const fold = 1 - Math.max(0, -normal[v + 2]) * .21;
    let r = 1, g = 1, b = 1;
    if (u > .77 && t > .29 && t < .53) {
      // Face, hands and arms. Keep a little warmth beneath the fringe.
      r = 1.65; g = 1.54; b = 1.39;
    } else if (u > .85 && t < .28) {
      // The dark hair swatch has very little headroom in sRGB.
      const crown = .8 + (z - .76);
      r = 2 * crown; g = 2.6 * crown; b = 3 * crown;
    } else if (u < .32 && t < .338) {
      // Cooler undyed trousers, shaded beneath the tunic and boot cuffs.
      const shade = Math.max(.77, 1 - 3 * z * z);
      r = .87 * shade; g = .98 * shade; b = 1.08 * shade;
    } else if (t > .5 && u < .36 && !(u < .07 && t > .71)) {
      // Ochre vest, with a deeper lower hem and a brighter shoulder.
      const light = Math.min(1.22, .72 + (z - .22) * 1.1);
      r = 1.54 * light; g = 1.28 * light; b = .96 * light;
    } else if ((t < .15 && u > .6) || (t > .71 && u > .5)) {
      // Cinnabar collar braid, wrist bindings and hair tie.
      r = 2.3; g = 1.6; b = 1.23;
    } else if (z < -.22) {
      const cuff = z > -.36;
      r = cuff ? 1.6 : .79; g = cuff ? 1.37 : .89; b = cuff ? .87 : 1.05;
    }
    color.data[v] *= r * fold;
    color.data[v + 1] *= g * fold;
    color.data[v + 2] *= b * fold;
  }
  color.touch();
  finished.add(color);
}

// These actors' original PNGs are entirely opaque. Keep the guest and staff
// masks: their atlases really contain transparent texels.
const opaque = new Set([heroBody, 'GJ4', 'WeiXiaoBao', 'DaiZi']);
const staff = new Set(['ChuShi', 'XKeDiZi']);

export function cloneNativeSceneActor(asset, tint, tints) {
  // World3D clones and rebinds each skeleton once, preserving shared skins.
  const cloned = asset.scene.clone();
  const nodes = new Set(), skeletons = new Set();
  const color = tint === undefined ? undefined : linear([tint >> 16, tint >> 8 & 255, tint & 255].map(value => value / 255));
  function surface(source, name) {
    if (!tints || !(color || opaque.has(name) || staff.has(name))) return source;
    if (!tints.has(source)) tints.set(source, new Map());
    const variants = tints.get(source);
    if (!variants.has(tint)) {
      const material = source.clone();
      if (opaque.has(name) && material.alphaMode === 'mask') {
        material.alphaMode = 'opaque';
        material.touch();
      }
      material.roughness = name === heroBody ? .73 : .79;
      // Reduce oblique minification on collar edges and face details. The
      // atlas remains mipmapped and shared by every guest of the same type.
      if (material.map && material.map.anisotropy < 2) material.map.anisotropy = 2;
      // Retain the inn's distinct fabric tints without blackening faces.
      if (color) color.forEach((value, i) => { material.color[i] *= .27 + .73 * value; });
      if (staff.has(name) || name === 'GJ4') {
        material.color[0] *= 1.18;
        material.color[1] *= 1.16;
        material.color[2] *= 1.08;
      }
      variants.set(tint, material);
    }
    return variants.get(tint);
  }
  cloned.traverse(node => {
    nodes.add(node);
    if (!(node instanceof Mesh3D)) return;
    shadeSceneHero(node);
    node.material = Array.isArray(node.material) ? node.material.map(m => surface(m, node.name)) : surface(node.material, node.name);
    if (node.skeleton) skeletons.add(node.skeleton);
  });
  let bones = 0;
  for (const skin of skeletons) {
    if (skin.bones.some(bone => !nodes.has(bone))) throw Error('A native actor has a joint outside its glTF scene.');
    bones += skin.bones.length;
  }
  const mixer = new AnimationMixer3D(cloned);
  mixer.cullWhenNotDrawn = true;
  // Bind clips on first use. An idle guest need not allocate tracks or
  // property mixers for combat and walking. clipAction caches each binding.
  const clips = new Map(asset.animations.map(clip => [clip.name, clip]));
  const actions = {
    has: name => clips.has(name),
    keys: () => clips.keys(),
    get(name) {
      const clip = clips.get(name);
      return clip && mixer.clipAction(clip);
    },
  };
  return { cloned, mixer, actions, bones, skins: skeletons.size };
}
