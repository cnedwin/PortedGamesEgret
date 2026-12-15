import { PLACES } from './level.mjs';
import { createRegionStream3D } from '@egret/engine/webgl2/world3d';

// This station stays resident until exit. Give nearby rooms first use of the
// decoder, then finish the whole map, even if the player never turns around.
// The bundle owns the GLBs. The stream owns only pending work.
export async function streamRooms(jobs, load, signal, slots, stats,
  { request = requestAnimationFrame, cancel = cancelAnimationFrame, now } = {}) {
  if (signal.aborted || !jobs.length) return;
  const byId = new Map(jobs.map(job => [job.file, job]));
  const start = PLACES.spawn;
  const regions = jobs.map(({file, roles}) => {
    const {x, z} = slots.get(roles[0])?.center ?? PLACES.helipad;
    return {id: file, x, z};
  });
  const stages = stats.stages = {load:0, decode:0, upload:0};
  let frame;
  const stream = createRegionStream3D({
    radius: Math.max(...regions.map(r => Math.hypot(start.x-r.x, start.z-r.z))) + 1,
    // Network starts and image requests can be nearly free. Admit a second
    // start only while the synchronous launch cost is still below 1 ms.
    maxRegions: regions.length, concurrency: 2, frameBudgetMs: 1, stepsPerFrame: 2, now,
    load: (id, context) => load(byId.get(id), context.schedule),
    dispose() {},
    onStep({id,stage,launchMs}) {
      stages[stage]++;
      if (stats.maxLaunchMs === undefined || launchMs > stats.maxLaunchMs) {
        stats.maxLaunchMs = launchMs;
        stats.slowest = {file:id,stage};
      }
    },
  });
  let stop;
  try {
    stream.focus(regions, start);
    await new Promise((resolve, reject) => {
      stop = () => resolve();
      signal.addEventListener('abort', stop, {once:true});
      function tick() {
        try {
          stream.pump();
          for (const {id} of regions) {
            const state = stream.status(id);
            if (state === 'loading' || state === 'queued') {
              frame = request(tick);
              return;
            }
          }
          resolve();
        } catch (error) { reject(error); }
      }
      tick();
    });
  } finally {
    if (frame !== undefined) cancel(frame);
    if (stop) signal.removeEventListener('abort', stop);
    stream.dispose();
  }
}
