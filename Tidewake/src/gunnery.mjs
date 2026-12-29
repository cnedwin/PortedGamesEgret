import { manualAim } from './sim/naval.mjs';

// Use the same logical stage coordinates as the helm controls. The ray is
// refreshed as the camera follows a turn, even with the mouse held still.
export function bindGunnery(game, camera, a, ui, surface) {
  const origin = new Float32Array(3), direction = new Float32Array(3);
  let candidate = null, drag = null, released = false;
  function cancel() {
    candidate = drag = null;
    released = false;
    a.sight = a.manualShot = null;
    a.dirty = true;
  }
  const overUI = (x, y) => ui.hits.some(b => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h);
  function refresh() {
    if (!drag) return null;
    const v = a.v, { width, height } = game.screen;
    if (a.page !== 'sea' || v.active !== drag.shipIndex || !a.nextTarget()) {
      cancel();
      return null;
    }
    const { x, y } = drag;
    if (x < 0 || y < 0 || x > width || y > height || overUI(x, y)) return (a.sight = null);
    camera.screenPointToRay(2 * x / width - 1, 1 - 2 * y / height, origin, direction);
    if (direction[1] >= -0.001) return (a.sight = null);
    const t = -origin[1] / direction[1];
    const point = { x: origin[0] + t * direction[0], z: origin[2] + t * direction[2] };
    return (a.sight = { ...manualAim(v, a.ammo, point), point });
  }
  const off = game.pointer.observe(({ kind, contact, target }) => {
    const { session, globalX: x, globalY: y } = contact;
    if (kind === 'begin') {
      // A wide screen can still be a phone. Prefer the hand operating the deck.
      if (session.pointerType && a.mouseAim !== (session.pointerType === 'mouse')) {
        a.mouseAim = session.pointerType === 'mouse';
        a.dirty = true;
      }
      if (target !== ui.gunPlane || a.page !== 'sea' ||
          !a.nextTarget() || overUI(x, y) || drag || a.manualShot) return;
      if (session.pointerType === 'touch') {
        // A tap in open water is harmless. A second finger belongs to its helm button.
        candidate ??= {session, shipIndex:a.v.active, x, y};
        return;
      }
      if (session.pointerType !== 'mouse' || contact.buttons !== 1) return;
      candidate = null;
      drag = { session, shipIndex: a.v.active, x, y };
      a.dirty = true;
      refresh();
      return;
    }
    if (candidate?.session === session) {
      if (kind === 'cancel' || kind === 'end' || a.page !== 'sea' || a.v.active !== candidate.shipIndex) {
        candidate = null;
        return;
      }
      if (Math.hypot(x-candidate.x,y-candidate.y) * (game.screen.scale || 1) < 9) return;
      drag = candidate;
      candidate = null;
      a.dirty = true;
    }
    if (!drag || drag.session !== session) return;
    if (kind === 'cancel') return cancel();
    drag.x = x;
    drag.y = y;
    const line = refresh();
    if (kind !== 'end') return;
    released = true;
    if (line?.valid && line.ready) {
      a.manualShot = { ...line.point, shipIndex: drag.shipIndex, ammo: line.ammo };
    }
    drag = null;
    a.sight = null;
    a.dirty = true;
  });
  // Browser input is collected between fixed ticks. Escape and button-up
  // may be delivered in either order within that same frame.
  function cancelOnEscape(escape) {
    const consumed = escape && !!(drag || released || a.manualShot);
    released = false;
    if (consumed) cancel();
    return consumed;
  }
  const gunDeck = () => a.page === 'sea' && !!a.nextTarget();
  const context = event => {
    if (!gunDeck()) return;
    event.preventDefault();
    cancel();
  };
  const down = event => { if (event.button === 2 && gunDeck()) cancel(); };
  const zoom = event => {
    if (!gunDeck() || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    a.gunZoom = Math.max(0.88, Math.min(1.25, (a.gunZoom ?? 1) + Math.sign(event.deltaY) * 0.08));
  };
  const controller = new AbortController();
  const options = {signal:controller.signal,capture:true,passive:false};
  surface?.addEventListener('pointerdown',down,options);
  surface?.addEventListener('contextmenu',context,options);
  surface?.addEventListener('wheel',zoom,options);
  return { cancel, cancelOnEscape, refresh, dispose() { off(); controller.abort(); } };

}
