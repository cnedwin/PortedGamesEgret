import { Mesh3D, Object3D, createTrail3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { BOX, CYLINDER, SPHERE, TORUS, build } from './shapes.mjs';

const half = Math.PI / 2;
const saturate = n => Math.max(0, Math.min(1, n));

// Two merged layers. A pale celadon rim is legible against both water
// and cobbles, while the translucent inner shell leaves the road visible.
function silhouette() {
  const jade = 0x48c4ca, deep = 0x257596, pale = 0xbffff4;
  const shell = [
    [BOX, [0, 0.34, 0], [1.2, 0.25, 2.25], deep],
    [SPHERE, [0, 0.45, 0.91], [0.5, 0.26, 0.78], jade],
    [SPHERE, [0, 0.68, -1], [0.47, 0.3, 0.39], jade],
    [SPHERE, [0, 0.95, -0.28], [0.42, 0.59, 0.37], jade],
    [SPHERE, [0, 1.72, -0.19], [0.57, 0.54, 0.53], jade],
    [SPHERE, [0, 1.71, 0.05], [0.55, 0.25, 0.41], deep],
  ];
  const lines = [
    [BOX, [0, 0.23, 1.56], [1.62, 0.075, 0.28], pale],
    [BOX, [0, 0.6, -1.35], [1.36, 0.09, 0.11], pale],
    [BOX, [0, 1.02, -1.22], [1.67, 0.085, 0.26], pale],
    [TORUS, [0, 1.75, -0.18], [0.45, 0.45, 0.14], pale, [half, 0, 0]],
    [TORUS, [0, 1.76, -0.18], [0.46, 0.43, 0.15], pale],
  ];
  for (const side of [-1, 1]) {
    shell.push(
      [SPHERE, [0.68 * side, 0.48, -0.04], [0.23, 0.23, 0.7], jade],
      [CYLINDER, [0.32 * side, 1.05, 0.14], [0.11, 0.6, 0.11], jade, [1.4, 0, 0]],
    );
    lines.push(
      [BOX, [0.76 * side, 0.63, -0.03], [0.09, 0.05, 1.2], pale],
      [BOX, [0.6 * side, 0.81, -1.16], [0.045, 0.46, 0.12], pale, [-0.22, 0, 0]],
    );
    for (const [z, r] of [[0.91, 0.32], [-0.86, 0.39]]) {
      shell.push([CYLINDER, [side * 0.81, r, z], [r, 0.31, r], deep, [0, 0, half]]);
      lines.push([TORUS, [side * 0.97, r, z], [r * 0.7, r * 0.7, 0.1], pale, [0, half, 0]]);
    }
  }
  return [shell, lines].map((parts, index) => {
    const mesh = new Mesh3D(build(parts), createUnlitMaterial3D({
      color: 0xffffff, vertexColors: true, opacity: 0, alphaMode: 'blend', depthWrite: false,
    }));
    mesh.pickable = mesh.castShadow = mesh.receiveShadow = false;
    mesh.renderOrder = 6 + index;
    return mesh;
  });
}

export function createTrialView(scene) {
  let node, layers, trails, disposed = false;
  function mount() {
    node = new Object3D();
    node.name = 'Personal best';
    layers = silhouette();
    for (const mesh of layers) node.addChild(mesh);
    scene.addChild(node);
    trails = [-1, 1].map(() => {
      const trail = createTrail3D({
        points: 22, lifetime: 0.31, minDistance: 0.22, width: 0.095, endWidth: 0.015,
        color: 0xbaffee, endColor: 0x39d6e1, blending: 'normal', endOpacity: 0,
      });
      trail.renderOrder = 5;
      scene.addChild(trail);
      return trail;
    });
  }
  return {
    update(race, dt) {
      if (disposed) return;
      const p = race.trialData?.ghost, driver = race.human;
      let fade = 0;
      if (p && driver && race.state === 'race') {
        const dx = p.x - driver.x, dz = p.z - driver.z;
        const distance = Math.hypot(dx, dz);
        const along = dx * Math.sin(driver.heading) + dz * Math.cos(driver.heading);
        // Fade through the merge and never park a ghost between the
        // chase camera and its subject. No depth writes or contact shadows.
        fade = saturate((distance - 3.4) / 4) * saturate((120 - distance) / 30) * saturate((along + 2) / 3);
      }
      if (fade < 0.01) {
        if (node?.visible) {
          node.visible = false;
          for (const trail of trails) { trail.clear(); trail.visible = false; }
        }
        return;
      }
      if (!node) mount();
      node.visible = true;
      node.setPosition(p.x, p.y + 0.035, p.z);
      node.setRotation(p.pitch, p.heading, p.roll);
      layers[0].material.opacity = fade * 0.26;
      layers[1].material.opacity = fade * 0.56;
      const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
      for (let i = 0; i < trails.length; i++) {
        const side = i ? 0.6 : -0.6, trail = trails[i];
        trail.update(dt);
        trail.push(p.x - fx * 1.33 - fz * side, p.y + 0.65, p.z - fz * 1.33 + fx * side);
        trail.opacity = 0.39 * fade;
        trail.visible = trail.pointCount > 1;
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (!node) return;
      node.removeFromParent();
      for (const mesh of layers) { mesh.geometry.dispose(); mesh.material.dispose(); }
      for (const trail of trails) { trail.removeFromParent(); trail.dispose(); }
    },
  };
}
