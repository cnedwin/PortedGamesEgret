// Only the middle plane carries the sharp background. Keep soft foreground
// and sky at their normal densities, and never enlarge an album atlas cell.
export function sceneQuality(status, canvas, art) {
  if (status && (status.halved || status.missing || status.deviceLimitBytes !== undefined)) {
    return { density: .8, keep: 3 };
  }
  const large = canvas.width >= 1536 || canvas.height >= 864;
  const painting = art?.painting;
  if (large && status && !Number.isInteger(art?.cell) &&
      painting?.naturalWidth >= 1536 && painting.naturalHeight >= 864) {
    return { density: 1.2, keep: 6 };
  }
  return { density: 1, keep: 9 };
}

// The old scene may have been superseded during an upload. The caller checks
// the scene token before fading back up. A full device can still draw on demand.
export async function prepareScene(browser, layers) {
  const pages = [layers.mid.lease, layers.near.lease, layers.far.lease].filter(Boolean);
  if (!pages.length || !browser.prepareTextures) return false;
  return browser.prepareTextures(pages).catch(() => false);
}
