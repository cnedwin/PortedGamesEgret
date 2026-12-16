// Keep the last complete county visible during a seasonal repaint. A single
// in-flight request and a single replaceable successor bound memory and work.
import { loadMapAssets, paintCounty } from './paint.mjs';
import { mapInput, mapRequest } from './map-request.mjs';

export function createMapRenderer(context) {
  const canvas = context.canvas;
  let worker, deadline, latest;
  let busy = 0, requested = 0, presented = 0, skipped = 0;
  let disposed = false, reason = '';
  let pixels = 0, workerMs = 0, presentMs = 0;

  function stopWorker() {
    clearTimeout(deadline);
    worker?.terminate();
    worker = null;
    busy = 0;
  }

  function settle(job, result) {
    if (!job?.resolve) return;
    if (!result) skipped++;
    job.resolve(result);
    job.resolve = null;
  }

  function useMainThread(error) {
    if (disposed) return;
    reason = String(error?.message ?? error);
    stopWorker();
    if (latest?.resolve) draw();
  }

  function drawLocal(job) {
    if (disposed || job !== latest || !job.resolve) return;
    if (canvas.width !== job.request.width || canvas.height !== job.request.height || context.isContextLost?.()) {
      presented = 0;
      settle(job, false);
      return;
    }
    const start = performance.now();
    context.save();
    try {
      const { request } = job;
      context.setTransform(...request.transform);
      const change = paintCounty(context, mapInput(request));
      pixels = change ? change.w * change.h : 0;
      workerMs = 0;
      presented = job.id;
      settle(job, true);
    } catch (error) {
      reason = String(error?.message ?? error);
      settle(job, false);
    } finally {
      context.restore();
      presentMs = performance.now() - start;
    }
  }

  function draw() {
    if (disposed || busy || !latest?.resolve) return;
    const job = latest;
    if (!worker) {
      // A failed sprite load can still use the procedural buildings.
      void loadMapAssets().catch(error => {
        reason = String(error?.message ?? error);
      }).then(() => drawLocal(job));
      return;
    }
    busy = job.id;
    try {
      worker.postMessage({ id: busy, visible: presented, request: job.request });
      deadline = setTimeout(() => useMainThread('Map worker timed out'), 15000);
    } catch (error) {
      useMainThread(error);
    }
  }

  function receive({ data }) {
    const { id, area, bitmap } = data;
    try {
      if (disposed || !worker) return;
      if (data.error) return useMainThread(data.error);
      if (id !== busy) return;
      clearTimeout(deadline);
      busy = 0;
      if (id !== latest.id) return draw();
      const { width, height } = latest.request;
      if (canvas.width !== width || canvas.height !== height || context.isContextLost?.()) {
        presented = 0;
        settle(latest, false);
        return;
      }
      const start = performance.now();
      if (area) {
        context.save();
        try {
          context.resetTransform();
          if (area.w === width && area.h === height) context.globalCompositeOperation = 'copy';
          context.drawImage(bitmap, area.x, area.y);
        } finally {
          context.restore();
        }
      }
      workerMs = data.workerMs;
      pixels = area ? area.w * area.h : 0;
      presentMs = performance.now() - start;
      presented = id;
      settle(latest, true);
    } catch (error) {
      useMainThread(error);
    } finally {
      // Also release superseded frames and deliveries racing with disposal.
      bitmap?.close();
    }
  }

  function enqueue(request) {
    settle(latest, false);
    let resolve;
    const finished = new Promise(done => { resolve = done; });
    latest = { id: ++requested, request, finished, resolve };
    draw();
    return finished;
  }

  function paint(options) {
    return disposed ? Promise.resolve(false) : enqueue(mapRequest(context, options));
  }

  async function ready() {
    // A caller already waiting when a request is superseded should wait for
    // its replacement too. Individual paint promises still report cancellation.
    while (!disposed && latest) {
      const job = latest;
      const result = await job.finished;
      if (latest === job) return result;
    }
    return false;
  }

  function restore() {
    presented = 0;
    if (latest && !disposed) enqueue(latest.request);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stopWorker();
    settle(latest, false);
    latest = null;
    canvas.removeEventListener('contextrestored', restore);
  }

  canvas.addEventListener('contextrestored', restore);
  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function') {
    try {
      worker = new Worker(new URL('./map-worker.mjs', import.meta.url), { type: 'module', name: 'County map' });
      worker.onmessage = receive;
      worker.onmessageerror = () => useMainThread('Map frame could not be decoded');
      worker.onerror = event => {
        event.preventDefault();
        useMainThread(event.message || 'Map worker unavailable');
      };
    } catch (error) {
      useMainThread(error);
    }
  } else reason = 'Background canvas unavailable';

  const status = () => ({
    mode: disposed ? 'disposed' : worker ? 'worker' : 'sync', reason,
    requested, presented, skipped, workerMs, presentMs, pixels, pending: Boolean(latest?.resolve)
  });
  return { paint, ready, dispose, status };
}
