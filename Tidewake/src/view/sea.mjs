import { berths, berthShift } from './berths.mjs';
import { tideSurface } from './tide.mjs';
// One water simulation feeds displacement, spray, and the boats' waterline.
import {
  createAmbientLight3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createStandardMaterial3D,
  createWater3D,
  Mesh3D,
  Water3D,
  linearColor3D,
  setColor3D,
  disposeSubtree3D,
} from '@egret/engine/world3d';
import { buildQuay, buildCoasts, coastSections, finishCoasts } from './sea-coasts.mjs';
import { buildContact } from './islets.mjs';
import { foreignWaters } from './world-harbours.mjs';
import { coastMaterials } from './sea-pigments.mjs';
import { createQuayLife } from './quay-life.mjs';
import { seaLife } from './sea-life.mjs';
import { createSquall, stormSky } from './squall.mjs';
import { seaSky, skyRows } from './sea-sky.mjs';

const waters = [
  // Shallow tint, absorption, distance, morning haze, sun, sky.
  [0x4e8588, 0x154460, 6.6, 0xc9c7bb, 0xffdcad, 0.98],
  [0x77bdac, 0x1b6584, 8.8, 0x9dcfde, 0xfff5da, 1.08],
  [0x597d98, 0x132e48, 6.4, 0x94a6bd, 0xdfe8ff, 0.7],
  [0x467b85, 0x0e253b, 7.2, 0xc19291, 0xffb16b, 0.56],
  ...foreignWaters,
];

// The prevailing swell persists through gusts. Use the same shader family
// for preflight and sailing, including depth rejection against the pier.
const bearing = (yaw) => [Math.sin(yaw), -Math.cos(yaw)];
const surfaceOptions = {
  direction: bearing(0.55),
  windDirection: bearing(0.55),
  reflectionMask: true,
  refractionDepthTest: true,
};

function waterDraw(mesh) {
  return {
    mesh,
    material: mesh.material,
    fog: true,
    environment: true,
    receiveShadows: true,
    softDepth: true,
    transmission: true,
  };
}

// Start the longest link before either the overlay or the harbour is built.
// The vertex layout and the mirror match the real surface, at one cell.
export async function prepareWaterProgram(renderer) {
  const water = createWater3D({ ...surfaceOptions, segments: 1, reflectionSize: 1 });
  try {
    tideSurface(water);
    await renderer.preparePrograms([waterDraw(water)]);
  } finally {
    water.dispose();
  }
}

// Prepare the actual colour, reflection and depth draws while the launch
// cover is up. Hidden navigation marks are first used on casting off.
export async function prepareSailingPrograms(renderer, scene, camera) {
  const water = scene.children.find((mesh) => mesh instanceof Water3D);
  const reflection = water.reflection.createPass(camera, [water]);
  const requests = [];
  function include(mesh) {
    if (!(mesh instanceof Mesh3D)) return;
    if (mesh === water) {
      requests.push(waterDraw(water));
      return;
    }
    const material = mesh.materialAt(0);
    const draw = { mesh, material, fog: true, environment: true, receiveShadows: true };
    requests.push(draw, { ...draw, reflection });
    if (mesh.castShadow) requests.push({ mesh, material, pass: 'shadow' });
    else if (material.depthWrite && material.alphaMode === 'opaque') {
      requests.push({ mesh, material, pass: 'depth-prepass' });
    }
  }
  scene.traverse(include);
  // Distant contacts have an untextured hull unlike the player's ship.
  // Match open-sea's shared material without creating a voyage or a live NPC.
  const contact = buildContact('sloop', true, createStandardMaterial3D({ vertexColors: true, side: 'double' }));
  try {
    include(contact);
    await renderer.preparePrograms(requests).catch(async (cause) => {
      if (cause?.code !== 'WORLD3D_CONTEXT_LOST') throw cause;
      // The old context's pending programs cannot be used after restoration.
      if (renderer.isContextLost) {
        await new Promise((resolve) => renderer.canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
      }
      await renderer.preparePrograms(requests);
    });
  } finally {
    disposeSubtree3D(contact);
  }
}

export function createSea(scene, sky = seaSky()) {
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = 0.47;
  const hemi = createHemisphereLight3D({ color: 0xb7d7fc, groundColor: 0x9b8a81, intensity: 0.65 });
  const key = createDirectionalLight3D({ intensity: 1.35, castShadow: true });
  Object.assign(key.shadow, {
    mapSize: 1024,
    near: 1,
    far: 94,
    extent: 25,
    normalBias: 0.046,
    bias: 0.00072,
    radius: 1.25,
  });
  const rim = createDirectionalLight3D({ color: 0xffce91, intensity: 1.62 });
  rim.setPosition(-2, 11, -31).lookAt(0, 0, 0);
  scene.addChild(hemi);
  scene.addChild(key);
  scene.addChild(rim);
  scene.addChild(createAmbientLight3D({ intensity: 0.047 }));

  const segments = 148,
    width = 452,
    depth = 564;
  const sea = createWater3D({
    ...surfaceOptions,
    width,
    depth,
    segments,
    foamWidth: 0.16,
    caustics: 0.11,
    clarity: 0.877,
    thickness: 0.34,
    amplitude: 0.089,
    steepness: 0.25,
    wavelength: 8.6,
    speed: 0.81,
    rippleStrength: 0.038,
    rippleLength: 0.61,
    roughness: 0.166,
    reflectionSize: 512,
  });
  // Reuse the same surface, reflection target and shader. At sea the inner
  // lattice is exactly one metre apart, so an eight-metre shift resamples the
  // same world vertices around the hull. Only the outer rings grow coarser.
  const pos = sea.geometry.getAttribute('position');
  const axis = new Float32Array(segments + 1);
  function shapeWater(roam) {
    for (let i = 0; i <= segments; ++i) {
      const d = i - segments / 2;
      const x = Math.fround((i / segments - 0.5) * width) / (width / 2);
      axis[i] = roam
        ? d + Math.sign(d) * 950 * (Math.max(0, Math.abs(d) - 28) / (segments / 2 - 28)) ** 5
        : 52 * x + 174 * x ** 7;
    }
    for (let row = 0, i = 0; row <= segments; ++row) {
      // Preserve the harbour's original, asymmetric channel grid.
      const z = Math.fround((row / segments - 0.5) * depth) / (depth / 2);
      const localZ = roam ? axis[row] : 141 * z + 141 * z ** 9;
      for (let col = 0; col <= segments; ++col, i += 3) {
        pos.data[i] = axis[col];
        pos.data[i + 2] = localZ;
      }
    }
    pos.touch();
    sea.reflection.invalidate();
  }
  let wind = 0.55, lastHarbor;
  const tide = tideSurface(sea);
  sea.reflection.interval = 3;
  sea.reflection.shadows = false;
  scene.addChild(sea);

  const animate = seaLife(scene, sea);
  const quayLife = createQuayLife();
  const squall = createSquall(scene),
    clouds = stormSky(scene);
  const fogColors = waters.map((r) => linearColor3D(r[3]));
  const stormColor = linearColor3D(0x657882);
  const materials = coastMaterials(true);
  let quay, coasts, roaming;
  // Only one destination can be pending. Keep geometry detached until
  // departure so cancelling a chart cannot change the visible port.
  let staged;
  function discardPassage() {
    if (!staged) return;
    for (const node of [staged.coast, staged.quay]) {
      if (node) disposeSubtree3D(node, { keep: [materials.shore, materials.quay, materials.leaf] });
    }
    staged = null;
  }
  function preparePassage(port) {
    if (port === lastPort && coasts && quay) {
      discardPassage();
      return true;
    }
    if (staged?.port !== port) {
      discardPassage();
      staged = { port, parts: coastSections(port, materials.shore, materials.leaf) };
    }
    if (!staged.coast) {
      const start = performance.now();
      do {
        const part = staged.parts.next();
        if (part.done) {
          staged.coast = part.value;
          staged.parts = null;
          break;
        }
      } while (performance.now() - start < 2);
      return false;
    }
    if (!staged.quay) {
      staged.quay = buildQuay(port, materials.quay, materials.leaf);
      return false;
    }
    return true;
  }
  let sunset, rows, atDusk = false;
  // The chart builds only the pixels. Switching the environment here would
  // change the harbour's light before the captain commits to sailing.
  function prepareDusk(immediate = false) {
    if (sunset) return true;
    rows ??= skyRows(128, true);
    const start = performance.now();
    do {
      const part = rows.next();
      if (part.done) {
        sunset = part.value;
        rows = null;
        return true;
      }
    } while (immediate || performance.now() - start < 2);
    return false;
  }
  const evening = [0x32697a, 0x14223e, 6.5, 0xe09979, 0xffbd7d, 0.92];
  const peach = linearColor3D(evening[3]);
  let lastPort = -1,
    atRest = true;
  function update(t, v, harbor, port = 0, aspect = 1, panorama = false) {
    const roam = !harbor && !!v?.roam;
    const prepared = !harbor && staged?.port === port && !roam ? staged : null;
    const actor = v?.ships?.[v.active];
    if (roam !== roaming) {
      shapeWater(roam);
      roaming = roam;
    }
    const cx = roam ? Math.round(actor.x / 8) * 8 : 0,
      cz = roam ? Math.round(actor.z / 8) * 8 : -90;
    if (sea.position[0] !== cx || sea.position[2] !== cz) sea.setPosition(cx, 0, cz);
    if (coasts && (roam || lastPort !== port)) {
      disposeSubtree3D(coasts, { keep: [materials.shore, materials.leaf] });
      coasts = null;
    }
    const dusk = !harbor && !!v?.strait;
    const palette = dusk ? evening : waters[port];
    if (lastPort !== port || dusk !== atDusk) {
      if (dusk !== atDusk) {
        atDusk = dusk;
        if (dusk) prepareDusk(true);
        scene.background = scene.environment = dusk ? sunset : sky;
        setColor3D(hemi.color, dusk ? 0xb0b5ef : 0xb7d7fc);
      }
      // Daylight changes the illumination, not the port's vertex buffers.
      if (lastPort !== port) {
        lastPort = port;
        if (quay) disposeSubtree3D(quay, { keep: [materials.quay, materials.leaf] });
        quay = prepared?.quay ?? buildQuay(port, materials.quay, materials.leaf);
        if (prepared) prepared.quay = null;
        scene.addChild(quay);
      }
      const [shallow, deep, fade, mist, light, exposure] = palette;
      scene.fog = { kind: 'linear', color: linearColor3D(mist), near: 31, far: port === 2 ? 191 : 236 };
      scene.backgroundIntensity = exposure;
      setColor3D(key.color, light);
      setColor3D(rim.color, light);
      key.intensity = 1.45 * exposure;
      rim.intensity = 0.51 * exposure;
      sea.material.setColor(shallow);
      setColor3D(sea.material.attenuationColor, deep);
      sea.material.attenuationDistance = fade;
      sea.material.touch();
      sea.reflection.invalidate();
    }
    if (!roam && !coasts) {
      coasts = prepared ? prepared.coast ?? finishCoasts(prepared.parts)
        : buildCoasts(port, materials.shore, materials.leaf);
      if (prepared) prepared.coast = null;
      scene.addChild(coasts);
    }
    if (!harbor) discardPassage();
    atRest = !!harbor;
    const weather = atRest ? null : v.weather;
    const amount = weather?.cloud ?? 0,
      flash = weather?.flash ?? 0;
    const energy = palette[5] * (1 - amount * 0.76);
    key.intensity = 1.36 * energy + 0.42 * flash;
    rim.intensity = (dusk ? 0.74 : 0.21) * energy * (1 - amount);
    scene.backgroundIntensity = energy + 0.42 * flash;
    scene.environmentIntensity = 0.38 * (1 - 0.66 * amount);
    hemi.intensity = 0.64 * (1 - 0.43 * amount) + flash;
    scene.fog.near = atRest ? 26 : Math.max(8, 23 - 15 * amount);
    scene.fog.far = (atRest ? 182 : roam ? 185 : port === 2 ? 196 : 241) * (1 - 0.52 * amount);
    for (let i = 0; i < 3; i++)
      scene.fog.color[i] = (dusk ? peach : fogColors[port])[i] * (1 - amount) + stormColor[i] * amount + 0.19 * flash;
    squall(atRest ? null : v);
    clouds(atRest ? null : v, t);
    // Allow the largest town (90 m radius) and the combat camera's
    // pullback to fit beyond the fog before dropping the quay entirely.
    quay.visible = !roam || Math.hypot(actor.x - v.goal.x, actor.z - (v.goal.z - 14)) < 435;
    quayLife(quay, port, t, atRest);
    // The berth and the high overlook share the same shadow texture.
    // Keep the tighter projection while under way for sail and rig detail.
    key.shadow.extent = atRest ? (panorama ? 49 : 29) : 25;
    key.shadow.far = atRest ? 149 : 94;
    if (atRest) {
      key.intensity = 1.49 * energy;
      rim.intensity = 0.32 * energy;
      hemi.intensity = 0.51;
      scene.environmentIntensity = 0.32;
    }
    // Stabilise the volume in half-metre increments as
    // the steering camera follows the ship. The harbour holds the quay, too.
    if (atRest) {
      const { back, right, quay: angle } = berths[port];
      const shift = berthShift(aspect);
      coasts.setRotation(0, angle, 0);
      quay.setPosition(shift * right, 0, -shift * back).setRotation(0, angle, 0);
      // Light from the seaward side, even for a west-facing berth.
      const depth = panorama ? 42 : 21;
      const sx = -depth * back + shift * right,
        sz = -depth * right - shift * back;
      const across = 51,
        fromSea = 26;
      key.setPosition(sx + across * right + fromSea * back, 38, sz - across * back + fromSea * right).lookAt(sx, 0, sz);
    } else {
      coasts?.setRotation(0, 0, 0);
      const sx = Math.round((actor?.x ?? 0) * 2) / 2,
        sz = Math.round((actor?.z ?? 0) * 2) / 2;
      key.setPosition(sx + 30, dusk ? 17 : 28, sz - (dusk ? 19 : 9)).lookAt(sx, 0, sz);
      quay.setPosition(v?.goal?.x ?? 0, 0, (v?.goal?.z ?? -180) - 14).setRotation(0, 0, 0);
    }

    const resetWind = lastHarbor !== harbor || t < sea.time;
    sea.time = t;
    sea.amplitude = atRest ? 0.047 : (port === 2 ? 0.157 : 0.12) + 0.217 * (weather?.rain ?? 0);
    const direction = v?.wind ?? 0.55;
    // Let the short waves turn in simulation time. Ignore sub-degree
    // changes so continuously varying winds can finish their easing.
    if (resetWind || Math.cos(direction - wind) < 0.9994) {
      sea.turnWind(bearing(direction), resetWind ? 0 : 1.48);
      wind = direction;
      lastHarbor = harbor;
    }
    tide(weather?.rain ?? 0, palette[5], atRest);
    animate(t, v, atRest, port);
  }
  function reflect(renderer, camera) {
    sea.renderReflection(renderer, scene, camera);
  }
  return { update, prepareDusk, preparePassage, discardPassage, reflect, materials, heightAt: (x, z) => sea.heightAt(x, z) };
}
