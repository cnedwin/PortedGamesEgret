// The source entry and generated browser chunks are one directory beneath the
// game root. Keep portraits, scores and the independent terrain worker at their
// original URLs in both deliveries.
export function gameFileUrl(file, entry = import.meta.url) {
  return new URL('../' + file, entry);
}
export function gameAssetUrl(file, entry = import.meta.url) {
  return gameFileUrl('assets/' + file, entry);
}
