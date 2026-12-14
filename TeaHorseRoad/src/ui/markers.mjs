// Labels stay in the same Egret overlay as the controls. The engine projects, clips to the safe area,
// and turns the station pointer toward an off-screen target without moving any DOM elements.
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { createOverlayScreenMarkers3D } from '@egret/engine/webgl2/world3d';
import { createScreenKit, controlScale, INK, SAFFRON, TURQUOISE, PAPER, SANS } from './kit.mjs';

export function nearStation(distance) {
  return distance >= -10 && distance <= 130;
}

export function createMarkers(overlay, camera, { sceneCanvas, stations, followers }) {
  const { game } = overlay, scope = game.engine.createScope();
  const kit = createScreenKit(game, scope);
  const layer = createOverlayScreenMarkers3D({ overlay, sceneCanvas, camera });
  const margin = { left: 10, top: 88, right: 10, bottom: 112 };
  function badge(zh, destination) {
    const display = scope.use(new DisplayObjectContainer()),
      back = display.addChild(scope.use(new Sprite())).graphics,
      pin = display.addChild(scope.use(new Sprite())),
      width = destination ? 132 : 106, tint = destination ? SAFFRON : TURQUOISE;
    back.smoothing = 0.8;
    back.lineStyle(1.4, tint, 0.88).beginFill(INK, 0.86).drawRoundRect(0, 0, width, 34, 9).endFill().lineStyle(0);
    pin.x = 17;
    pin.y = 17;
    pin.graphics.smoothing = 0.8;
    if (destination) pin.graphics.beginFill(tint).moveTo(-7, -6).lineTo(8, 0).lineTo(-7, 6).lineTo(-4, 0).endFill();
    else pin.graphics.beginFill(tint).drawCircle(0, 0, 4.5).endFill();
    // A distant station must not cost a label raster during title start-up.
    display.alpha = 0;
    const prepare = async () => {
      await kit.label(display, zh, { x: 29, y: 5.5, color: PAPER, family: SANS, size: 18, weight: 600,
        width: width - 39, align: 'center' });
      if (!display.isDisposed) display.alpha = 1;
    };
    return { display, pin, prepare };
  }

  const stops = stations.map((stop) => {
    const mark = badge(stop.zh, true);
    const entry = layer.add(mark.display, { target: [stop.x, stop.y + 8, stop.z], clampToEdge: true, margin });
    entry.setVisible(false);
    return { ...mark, entry, s: stop.s };
  });
  const crew = followers.map(({ node, zh }) => {
    const mark = badge(zh, false);
    const entry = layer.add(mark.display, { target: node, offset: [0, 3.6, 0], maxDistance: 115, margin });
    return { ...mark, entry };
  });
  const all = [...stops, ...crew];
  kit.onScreenChange((screen) => {
    const f = controlScale(screen);
    for (const { display } of all) display.scaleX = display.scaleY = f;
  });
  let shown = true, active;
  return {
    update(nextIndex, s) {
      if (!shown) return;
      const stop = stops[nextIndex], next = stop && nearStation(stop.s - s) ? stop : undefined;
      if (active !== next) {
        active?.entry.setVisible(false);
        active = next;
        active?.entry.setVisible(true);
      }
      layer.update();
      for (const mark of all) {
        if (!mark.prepare || !mark.entry.visible) continue;
        void mark.prepare().catch((err) => {
          if (scope.state === 'open') console.warn('Station marker', err);
        });
        mark.prepare = null;
      }
      if (active) active.pin.rotation = active.entry.onEdge ? active.entry.angle * 180 / Math.PI : 90;
    },
    set visible(on) {
      shown = on;
      for (const { entry } of crew) entry.setVisible(on);
      if (!on) {
        active?.entry.setVisible(false);
        active = undefined;
      }
    },
    dispose() {
      layer.dispose();
      kit.dispose();
      scope.dispose();
    }
  };
}
