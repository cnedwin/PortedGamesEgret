import { browserEngineRoot } from '../src/browser-imports.mjs';

// Egret still selects the backend and handles adapter failures.
void import('@egret/engine/web/text').catch(() => {});
void import('robust-predicates').catch(() => {});
void import(navigator.gpu ? new URL('../' + browserEngineRoot + 'engine/dist/web/webgpu.js', import.meta.url)
  : '@egret/engine/webgl2').catch(() => {});

async function warmStaticImports() {
  // Pages already combines the engine. A separate fetch probe there would
  // download the same chunk as the title's module loader on HTTP/1.1.
  if (browserEngineRoot !== 'vendor/' || navigator.serviceWorker?.controller || navigator.connection?.saveData ||
      performance.getEntriesByType('navigation')[0]?.nextHopProtocol !== 'http/1.1') return;

  // Discover the standalone HTTP/1.1 graph from both ends. Native module
  // hints share the document's module map with imports, including no-store
  // responses that a separate fetch probe would download twice.
  const { startupModules } = await import('../src/browser-startup-modules.mjs');
  const modules = startupModules.filter(path => path.startsWith(browserEngineRoot));
  for (const path of modules.slice(Math.floor(modules.length / 2)).reverse()) {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = new URL('../' + path, import.meta.url).href;
    document.head.append(link);
  }
}
void warmStaticImports().catch(() => {});
