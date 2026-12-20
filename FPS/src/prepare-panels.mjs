import { packPanel, unpackPanel } from './panel-data.mjs';

// Start the two large facade cuts as soon as their GLBs arrive. Bound the
// number of concurrent copies of vertex data on phones. A failed or blocked
// worker leaves only that role to the original incremental scenery builder.
export const PANEL_ROLES = ['office', 'plant', 'sandbag', 'barrier', 'crate', 'container'];

export function preparePanels(signal, spawn, limit = 2) {
  const panels = new Map(), jobs = [], queue = [], idle = [];
  function release() {
    for (const worker of idle.splice(0)) worker.terminate();
    signal.removeEventListener('abort', release);
  }
  if (!signal.aborted) signal.addEventListener('abort', release, { once: true });
  let running = 0, completed = 0, report;
  function pump() {
    if (running >= limit || !queue.length) return;
    const { role, model, resolve } = queue.shift();
    running++;
    let worker, timer, closed = false;
    function finish(reusable = false) {
      if (closed) return;
      closed = true;
      signal.removeEventListener('abort', finish);
      clearTimeout(timer);
      if (worker && reusable === true && !signal.aborted) {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        idle.push(worker);
      } else worker?.terminate();
      completed++;
      if (!signal.aborted) report?.(completed / jobs.length);
      running--;
      resolve();
      pump();
    }
    if (signal.aborted) return finish();
    try {
      worker = idle.pop() ?? spawn();
      signal.addEventListener('abort', finish, { once: true });
      timer = setTimeout(finish, 16000);
      const materials = [...new Set(model.meshes.map(part => part.material))];
      worker.onerror = event => { event.preventDefault(); finish(); };
      worker.onmessageerror = finish;
      worker.onmessage = ({ data }) => {
        if (closed) return;
        try {
          const entries = data.map(([key, packet]) => [key, unpackPanel(packet, materials)]);
          for (const [key, value] of entries) panels.set(key, value);
        } catch { /* Leave the full role to the native geometry path. */ }
        finish(true);
      };
      // The input is cloned, never transferred. The renderer and the fallback
      // path still own the source mesh and its transform.
      worker.postMessage({ role, source: packPanel(model, materials),
        normals: materials.map(material => !!material.normalMap) });
    } catch { finish(); }
  }
  return {
    enqueue(role, model) {
      if (!PANEL_ROLES.includes(role) || signal.aborted) return;
      jobs.push(new Promise(resolve => { queue.push({ role, model, resolve }); pump(); }));
    },
    async complete(onProgress) {
      report = onProgress;
      if (jobs.length && !signal.aborted) report?.(completed / jobs.length);
      try { await Promise.all(jobs); }
      finally { release(); }
      return panels;
    }
  };
}
