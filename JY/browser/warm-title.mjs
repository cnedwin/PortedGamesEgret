import { startupModules } from '../src/browser-startup-modules.mjs';

// Egret still selects the backend and handles adapter failures.
void import('@egret/engine/web/text').catch(() => {});
void import('robust-predicates').catch(() => {});
void import(navigator.gpu ? '../vendor/engine/dist/web/webgpu.js' : '@egret/engine/webgl2').catch(() => {});

async function warmStaticImports() {
  if (navigator.serviceWorker?.controller || navigator.connection?.saveData ||
      performance.getEntriesByType('navigation')[0]?.nextHopProtocol !== 'http/1.1') return;

  // On HTTP/1.1, discover Play's public static graph from both ends.
  // Anonymous requests prime only cacheable assets on this origin. The
  // browser handles connection limits and reuses responses for imports.
  const modules = startupModules.filter(path => path.startsWith('vendor/'));
  const paths = modules.slice(Math.floor(modules.length / 2)).reverse();
  const warm = path => fetch(new URL('../' + path, import.meta.url), {
    credentials:'omit', mode:'same-origin', redirect:'error'
  });
  const sample = await warm(paths.shift());
  const policy = sample.headers.get('cache-control') ?? '';
  if (!sample.ok || !/\bmax-age=[1-9]/i.test(policy) || /no-store|private|no-cache/i.test(policy)) return;
  await Promise.allSettled(paths.map(warm));
}
void warmStaticImports().catch(() => {});
