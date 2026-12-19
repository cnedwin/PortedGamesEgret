// Keep ownership of physical touches until the browser actually releases them.
// Browser toolbar scrolls can cancel an Egret pointer session mid-press. Use
// the same stage hit test and action controls for touch, without a second tap
// path through compatibility mouse events. Other input stays with the engine.
export function bindButtonTouches(app, currentKit) {
  const contacts = new Map();

  function pick(event) {
    const rect = app.overlayCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const face = app.game.stage.hitTest(
      (event.clientX - rect.left) * app.stage.width / rect.width,
      (event.clientY - rect.top) * app.stage.height / rect.height
    );
    return currentKit()?.buttons.get(face);
  }

  function down(event) {
    if (event.pointerType !== 'touch' || event.target !== app.overlayCanvas) return;
    const action = pick(event);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (!action.enabled || action.pressed || contacts.has(event.pointerId)) return;
    contacts.set(event.pointerId, { action, x: event.clientX, y: event.clientY });
    action.press?.();
  }

  function cancel(action) {
    if (!action.enabled || !action.pressed) return;
    // Disarm without activating, then allow the next contact.
    action.setEnabled(false);
    action.setEnabled(true);
  }

  function finish(event) {
    const contact = contacts.get(event.pointerId);
    if (!contact) return;
    contacts.delete(event.pointerId);
    const { action, x, y } = contact;
    // The toolbar can shift a stationary finger off its original button.
    const stationary = Math.hypot(event.clientX - x, event.clientY - y) <= 12;
    if (event.type === 'pointerup' && (stationary || pick(event) === action)) action.release();
    else cancel(action);
  }

  function clear() {
    for (const { action } of contacts.values()) cancel(action);
    contacts.clear();
  }
  const hide = () => { if (document.hidden) clear(); };
  const events = ['pointerup', 'pointercancel', 'lostpointercapture'];
  window.addEventListener('pointerdown', down, true);
  for (const type of events) window.addEventListener(type, finish, true);
  window.addEventListener('blur', clear);
  window.addEventListener('pagehide', clear);
  document.addEventListener('visibilitychange', hide);
  return {
    get holding() { return contacts.size > 0; },
    clear,
    dispose() {
      clear();
      window.removeEventListener('pointerdown', down, true);
      for (const type of events) window.removeEventListener(type, finish, true);
      window.removeEventListener('blur', clear);
      window.removeEventListener('pagehide', clear);
      document.removeEventListener('visibilitychange', hide);
    }
  };
}
