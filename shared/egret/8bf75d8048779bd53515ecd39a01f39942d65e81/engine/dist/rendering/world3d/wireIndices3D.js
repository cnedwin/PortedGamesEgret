const keys = new WeakMap();
const indexNumbers = new WeakMap();
let lastRevision = 0, lastIndex = 0;
/** A number for an index attribute that no other attribute has had, or 0 for none; it holds the attribute weakly. */
function indexNumber(index) {
    if (!index)
        return 0;
    let number = indexNumbers.get(index);
    if (number === undefined)
        indexNumbers.set(index, (number = ++lastIndex));
    return number;
}
/**
 * The revision of a geometry's edge list, a number no other list has had. It changes when the list may have changed:
 * the index attribute is replaced or touched, the number of indices or vertices drawn changes, or the geometry is
 * touched, which has always rebuilt the list.
 */
export function wireRevision3D(geometry) {
    const attribute = geometry.index, index = indexNumber(attribute), indexVersion = attribute ? attribute.version : 0, drawCount = geometry.drawCount, geometryVersion = geometry.version;
    let key = keys.get(geometry);
    if (!key ||
        key.index !== index ||
        key.indexVersion !== indexVersion ||
        key.drawCount !== drawCount ||
        key.geometryVersion !== geometryVersion) {
        key = { index, indexVersion, drawCount, geometryVersion, revision: ++lastRevision };
        keys.set(geometry, key);
    }
    return key.revision;
}
/** The edges of every triangle as a line list, a b, b c, c a, in 32-bit indices when `wide` and in 16-bit ones else. */
export function wireIndices3D(geometry, wide) {
    const source = geometry.index?.data, triangles = Math.floor(geometry.drawCount / 3);
    const lines = wide ? new Uint32Array(triangles * 6) : new Uint16Array(triangles * 6);
    for (let t = 0, at = 0; t < triangles; t++, at += 6) {
        const a = source ? source[t * 3] : t * 3, b = source ? source[t * 3 + 1] : t * 3 + 1, c = source ? source[t * 3 + 2] : t * 3 + 2;
        lines[at] = a;
        lines[at + 1] = b;
        lines[at + 2] = b;
        lines[at + 3] = c;
        lines[at + 4] = c;
        lines[at + 5] = a;
    }
    return lines;
}
