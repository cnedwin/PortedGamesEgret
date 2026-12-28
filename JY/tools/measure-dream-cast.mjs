// CPU construction and packed geometry bytes, not GPU residency or wall-clock frame time.
import '../vendor/node-register.mjs';
import baseline from '../test/baseline/dream-cast.json' with { type: 'json' };
const { loadDreamActor } = await import('../web/jyx2/actors/dream-loader.mjs');
const samples = [];
const keys = Object.keys(baseline.models);
const rounds = Number(process.argv[2] ?? 3);
for (let round = 0; round < rounds; round++) for (const key of keys) {
  const start = performance.now();
  const asset = await loadDreamActor(new URL('../web/jyx2/' + key + '.glb', import.meta.url));
  const elapsed = performance.now() - start;
  try {
    let mesh;
    asset.scene.traverse(node => { if (node.skeleton) mesh = node; });
    const g = mesh.geometry;
    const size = ['position','color','normal','uv','weights','joints'].reduce((sum, name) =>
      sum + (g.getAttribute(name)?.data.byteLength ?? 0), g.index.data.byteLength);
    const maps = new Set([mesh.material].flat().flatMap(m => [m.map, m.normalMap]).filter(Boolean));
    const textureBytes = [...maps].reduce((sum, t) => sum + t.source.data.byteLength, 0);
    const clipBytes = asset.animations.reduce((sum, clip) => sum + clip.tracks.reduce((n, track) =>
      n + track.times.byteLength + track.values.byteLength, 0), 0);
    samples.push({ key, round, elapsed, vertices: g.vertexCount, triangles: g.drawCount/3,
      groups: g.groups.length || 1, bytes: size, textureBytes, clipBytes, clips: asset.animations.length });
  } finally { asset.dispose(); }
}
const summary = Array.from({ length: rounds }, (_, i) => {
  const entries = samples.filter(row => row.round === i).sort((a,b) => a.elapsed - b.elapsed);
  const total = field => entries.reduce((n, row) => n + row[field], 0);
  return { round: i, count: entries.length, elapsed: total('elapsed'), median: entries[49].elapsed,
    p95: entries[94].elapsed, slowest: entries.at(-1).elapsed, clips: total('clips'),
    largestSkin: Math.max(...entries.map(row => row.vertices)), groups: total('groups'),
    geometryBytes: total('bytes'), clipBytes: total('clipBytes') };
});
console.log(JSON.stringify({ node: process.version, summary, samples }, null, 2));
