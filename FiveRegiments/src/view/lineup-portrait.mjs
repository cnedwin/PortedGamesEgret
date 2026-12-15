// One optional, full-detail officer at a time. The mounted preview still uses
// the original saddle. A late response must never cover the next selection.
export function createLineupPortrait({ load, build, onError }) {
  let request = null;
  function clear() {
    const previous = request;
    request = null;
    if (!previous?.model) return;
    previous.base.holder.visible = true;
    previous.model.dispose();
  }
  async function select(base, man) {
    if (request?.base === base) return;
    clear();
    const pending = request = { base };
    let asset;
    try {
      asset = await load(man);
      if (request !== pending) return;
      pending.model = build(man, asset);
      asset = null;
      base.holder.visible = false;
    } catch (error) {
      // The regular character stays available offline or after a failed decode.
      if (request === pending) onError(error);
    } finally {
      asset?.dispose();
    }
  }
  function update(base, man, game, dt, options) {
    if (base !== request?.base) return null;
    const model = request.model;
    if (!model) return base.eye();
    model.update(man, game, dt, { ...options, seat: base.horse?.seat() });
    return model.eye();
  }
  return { clear, select, update };
}
