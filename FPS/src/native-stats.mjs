// Native World3D timing, but no DOM readout. The game can present the
// existing status shape in its own native HUD or inspect it in diagnostics.
import { createWorld3DStats, createFrameTrace3D } from '@egret/engine/webgl2/world3d';

export function createNativeStats(renderer) {
  const native = createWorld3DStats(renderer);
  const average = { frame: 0, rules: 0, view: 0, draw: 0 };
  let enemies = 0, closed = false;
  // Diagnostics are opt-in. Time the interval between updates, including
  // presentation waits. Only walk the GPU allocation registry twice a second
  // at 60 Hz, and never while tracing is disabled.
  let trace, last, seq, timing;
  function capture() {
    const now = performance.now();
    if (last !== undefined) {
      const sample = {frameMs: now - last};
      if (timing) {
        const {updateMs, prepareMs, renderMs, preparation} = timing;
        sample.updateMs = updateMs;
        sample.overlayMs = prepareMs + renderMs;
        if (preparation) Object.assign(sample, preparation);
        timing = undefined;
      }
      if (seq++ % 30 === 0) {
        const memory = renderer.geometryMemory;
        if (memory) {
          sample.geometryBytes = memory.totalBytes;
          sample.sharedVertexBytes = memory.sharedVertexBytes;
        } else {
          // WebGPU reports geometry as one category and has no separate
          // estimate for avoided GL vertex uploads.
          sample.geometryBytes = renderer.memory?.byCategory?.geometry?.bytes;
        }
      }
      trace.record(sample);
    }
    last = now;
  }
  const sync = key => { average[key] = native.average[key] ?? 0; };
  return {
    renderer, average,
    get drawCalls() { return native.drawCalls; },
    get triangles() { return native.triangles; },
    get slowest() { return native.slowest; },
    get fps() { return native.fps; },
    get enemies() { return enemies; },
    startTrace(options) {
      if (closed) return;
      trace = createFrameTrace3D(options);
      last = timing = undefined; seq = 0;
    },
    observeFrame(sample) {
      if (trace) timing = sample;
    },
    stopTrace() {
      const report = trace?.report();
      trace = timing = undefined;
      return report;
    },
    begin() {
      if (closed) return;
      if (trace) capture();
      native.begin(); sync('frame');
    },
    lap(name) {
      if (closed) return;
      native.lap(name); sync(name);
    },
    end(count) {
      if (closed) return;
      enemies = count;
      // The World3D view submits immediately after its update callback; this
      // is a CPU-side submit interval, not GPU execution or actual presentation.
      queueMicrotask(() => {
        if (closed) return;
        native.lap('draw'); sync('draw'); native.end();
      });
    },
    dispose() {
      if (closed) return;
      closed = true; trace = timing = undefined; native.dispose();
    },
  };
}
export const createStats = createNativeStats;
