// Use ?lang=en for English. The default remains Chinese, including on a shared device.
export const english = new URLSearchParams(globalThis.location?.search).get('lang') === 'en';
export const locale = english ? 'en' : 'zh-CN';
export const t = english ? (await import('./english.mjs')).translate : value => value;

// Localize only text output. Control IDs, actions and model values remain language independent.
export function translateBindings(bind) {
  if (!english) return;
  for (const part of Object.values(bind)) {
    for (const field of ['label', 'text']) {
      const read = part[field];
      if (typeof read === 'function') part[field] = state => t(read(state));
    }
  }
}

export function localizeShell(root) {
  if (!english) return;
  document.documentElement.lang = locale;
  document.title = t(document.title);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.tagName === 'NOSCRIPT') continue;
    node.data = node.data.replace(/\S.*\S|\S/gu, t);
  }
  for (const element of root.querySelectorAll('[aria-label], [alt]')) {
    for (const key of ['aria-label', 'alt']) {
      if (element.hasAttribute(key)) element.setAttribute(key, t(element.getAttribute(key)));
    }
  }
}
