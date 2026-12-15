const MAX_SAMPLES = 24_000;

function describe(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const round = (n) => Number(n.toFixed(2));
  const percentile = (p) => round(sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]);
  return { samples: sorted.length, p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99), max: round(sorted.at(-1)) };
}

/** Play frame cadence and World3D CPU submission samples are independent observations. */
export function createScrollProfile(renderer, phase) {
  const records = new Map();
  let previous = null;
  let readyAt = null;
  let firstTapAt = null;
  const at = () => {
    const name = phase();
    if (!records.has(name)) records.set(name, {
      intervals: [], worldSubmit: [], drawCalls: [], triangles: [], intervalsOver33: 0, refused: 0
    });
    return [name, records.get(name)];
  };
  return {
    ready() { readyAt ??= performance.now(); },
    firstTap() { firstTapAt ??= performance.now(); },
    onPlay({ rafTimestampMs }) {
      if (!Number.isFinite(rafTimestampMs)) return;
      const [name, record] = at();
      if (previous?.name === name && record.intervals.length < MAX_SAMPLES) {
        const interval = rafTimestampMs - previous.timestamp;
        if (interval > 0 && interval < 2_000) {
          record.intervals.push(interval);
          if (interval > 33.4) record.intervalsOver33++;
        }
      }
      previous = { name, timestamp: rafTimestampMs };
    },
    onWorld({ renderMs, outcome }) {
      const [, record] = at();
      if (outcome !== 'rendered') { record.refused++; return; }
      if (record.worldSubmit.length >= MAX_SAMPLES) return;
      record.worldSubmit.push(renderMs);
      record.drawCalls.push(renderer.info.drawCalls);
      record.triangles.push(renderer.info.triangles);
    },
    snapshot() {
      const resources = performance.getEntriesByType('resource');
      return {
        engine: '7.2.1', backend: 'WebGL2', measurement: 'Play requestAnimationFrame cadence and World3D CPU submission; no GPU completion timing',
        readyAtMs: Math.round(readyAt ?? 0), firstTapAtMs: firstTapAt === null ? null : Math.round(firstTapAt),
        viewportCSS: { width: innerWidth, height: innerHeight, devicePixelRatio },
        actual3dPixels: { width: renderer.canvas.width, height: renderer.canvas.height },
        resources: { entries: resources.length, transferBytes: resources.reduce((total, entry) => total + entry.transferSize, 0) },
        phases: Object.fromEntries([...records].map(([name, r]) => [name, {
          frameIntervalMs: describe(r.intervals), worldSubmissionMs: describe(r.worldSubmit), calls: describe(r.drawCalls),
          triangles: describe(r.triangles), intervalsOver33: r.intervalsOver33, refused: r.refused
        }]))
      };
    }
  };
}
