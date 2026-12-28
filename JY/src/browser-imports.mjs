// Relative to the game root. The Pages exporter changes only the staged copy.
export const browserEngineRoot = 'vendor/';
export const musicPackages = ['spessasynth_lib', 'spessasynth_core', 'fflate', 'stb-vorbis'];
export const enginePackages = ['engine', 'runtime', 'contracts', 'robust-predicates'];
// Both /api/engine implementations fingerprint the same shipped renderer files.
export const engineIdentityFiles = {
  webgl2HostSha256: 'engine/dist/web/webgl2/WebGL2Host.js',
  world3dGltfSha256: 'engine/dist/rendering/world3d/Gltf3D.js',
  world3dRendererSha256: 'engine/dist/web/world3d/WebGL2Renderer3D.js',
};
const rules = new Set(['cifa-opening', 'cifa-trainer', 'cifa-recruit', 'cifa-game',
  'game-events', 'journey', 'kys-navigation', 'classic-battle', 'battle-progression'].map(name => name + '.mjs'));

// Keep the hosted service worker and the startup preload generator on the same virtual paths.
export function shippedGameFile(path) {
  if (path === 'idb-keyval.mjs') return 'third-party/idb-keyval/index.mjs';
  if (rules.has(path)) return 'src/' + path;
  if (path.startsWith('music-lib/')) return 'third-party/' + path.slice('music-lib/'.length);
  if (path.startsWith('vendor/')) return path;
  return 'web/' + path;
}

// The browser build and local launcher use the same generated engine import map.
// A manually supplied full-build directory for the local launcher can still expose package exports.
export function makeGameImports(manifests, vendorUrl, musicUrl) {
  const imports = Object.fromEntries(musicPackages.map(name => [name, musicUrl(name)]));
  if (!Array.isArray(manifests)) {
    for (const [specifier, target] of Object.entries(manifests.imports)) {
      const path = /^\.\/vendor\/([^/]+)\/(.+)$/.exec(target);
      if (!path) throw Error(`Invalid generated engine import: ${specifier}`);
      imports[specifier] = vendorUrl(path[1], path[2]);
    }
    return imports;
  }
  for (const [folder, manifest] of manifests) {
    const url = target => vendorUrl(folder, target.slice(2));
    if (typeof manifest.exports === 'string') imports[manifest.name] = url(manifest.exports);
    else for (const [key, entry] of Object.entries(manifest.exports)) {
      if (entry.import) imports[manifest.name + (key === '.' ? '' : key.slice(1))] = url(entry.import);
    }
    for (const [key, entry] of Object.entries(manifest.imports ?? {})) {
      if (entry.import) imports[key] = url(entry.import);
    }
  }
  return imports;
}
