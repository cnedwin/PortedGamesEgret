import { Texture3D, createMaterialPreset3D, createStandardMaterial3D } from '@egret/engine/world3d';

// Two repeating samplers for the entire wardrobe. The dark thread of a
// lozenge and a four-petal knot are woven into the dye, below the raised trim.
// In bind space the repeat is 16 cm. Mipmaps remove the warp at a distance.
function damask() {
  const size = 128, dye = new Uint8Array(size*size*4), weave = new Uint8Array(dye.length);
  const turn = Math.PI*2;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = 4*(j*size+i), u = i/size, v = j/size;
    const x = Math.abs(u-.5), y = Math.abs(v-.5), d = x+y;
    const mirror = d > .5, a = mirror ? .5-x : x, b = mirror ? .5-y : y;
    const radius = Math.hypot(a,b), angle = Math.atan2(b,a);
    const warp = Math.sin(32*turn*u), weft = Math.cos(32*turn*v);
    const knot = Math.abs(radius - .115 - .047*Math.cos(4*angle)) < .014;
    const border = Math.abs(d-.5);
    const thread = knot || radius < .035 || border < .012 || Math.abs(border-.055) < .008;
    const light = Math.round(236 + 11*warp*weft + (thread ? 8 : border < .055 ? -23 : -4));
    dye.set([light,light,light,255],k);
    weave.set([128 + 37*warp,128 + 39*weft,247,255],k);
  }
  const texture = (data,colorSpace) => new Texture3D({ width:size, height:size, data },
    { colorSpace, anisotropy:2, mipmaps:true, wrapS:'repeat', wrapT:'repeat' });
  return { map:texture(dye,'srgb'), normalMap:texture(weave,'linear') };
}

let bolts, users = 0;
const common = { vertexColors:true, side:'double', alphaMode:'opaque' };
const finish = {
  reserve:{ roughness:.75, metallic:0 },
  bronze:{ metallic:.52, roughness:.43 }, steel:{ metallic:.62, roughness:.27 },
  wood:{ metallic:0, roughness:.57 }, leather:{ metallic:0, roughness:.46 },
};

// Solid locks have no alpha edges. Keep the cool sheen in the ridges while
// avoiding a luminous outline where several thin locks overlap in profile.
export function surfaceMaterial(name) {
  let material;
  if (name === 'hair') {
    material = createMaterialPreset3D('hair',{ ...common, roughness:.61 });
    material.sheen = .055;
    material.sheenRoughness = .59;
  } else if (name === 'cloth') {
    bolts ??= damask();
    users++;
    material = createMaterialPreset3D('cloth',{ ...common, ...bolts, normalScale:.61 });
    material.sheen = .19;
  } else if (name === 'skin') {
    material = createMaterialPreset3D('skin',common);
  } else {
    material = createStandardMaterial3D({ ...common, ...finish[name] });
  }
  material.name = 'dream.' + name;
  return material;
}

export function releaseSurface(material) {
  if (material.isDisposed) return;
  if (material.name === 'dream.cloth' && --users === 0) {
    bolts.map.dispose();
    bolts.normalMap.dispose();
    bolts = undefined;
  }
  material.dispose();
}
