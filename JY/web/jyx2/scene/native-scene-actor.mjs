import { AnimationMixer3D, Mesh3D } from '@egret/engine/world3d';

const linear = values => values.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);

// Earlier world-view modules import this callback while a deployment is
// changing. The new hero's face and cloth are already shaded in bind space.
export function shadeSceneHero(node) {
  if (node?.name !== 'M2_P00_body_002xxx' || !(node instanceof Mesh3D)) return;
  const material = node.material;
  if (!Array.isArray(material) && material.map) material.map.anisotropy = Math.max(material.map.anisotropy,2);
}

export function cloneNativeSceneActor(asset, tint, tints) {
  // World3D clones and rebinds each skeleton once, preserving shared skins.
  const cloned = asset.scene.clone();
  const nodes = new Set(), skeletons = new Set();
  const color = tint === undefined ? undefined : linear([tint >> 16, tint >> 8 & 255, tint & 255].map(value => value / 255));
  function surface(source) {
    if (!tints || !color || source.name !== 'dream.cloth') return source;
    if (!tints.has(source)) tints.set(source, new Map());
    const variants = tints.get(source);
    if (!variants.has(tint)) {
      const material = source.clone();
      color.forEach((value, i) => { material.color[i] *= .27 + .73 * value; });
      variants.set(tint, material);
    }
    return variants.get(tint);
  }
  cloned.traverse(node => {
    nodes.add(node);
    if (!(node instanceof Mesh3D)) return;
    node.material = Array.isArray(node.material) ? node.material.map(surface) : surface(node.material);
    if (node.skeleton) skeletons.add(node.skeleton);
  });
  let bones = 0;
  for (const skin of skeletons) {
    if (skin.bones.some(bone => !nodes.has(bone))) throw Error('A native actor has a joint outside its scene.');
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
