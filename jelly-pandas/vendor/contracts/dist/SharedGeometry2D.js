// First-party Apache-2.0 implementation. Native admission follows the existing
// first-party ImageData2D pattern; shared-profile geometry policy is independently authored.
import { admitSharedGeometrySlab2D, copyPayload, createSharedGeometrySlabStore2D, defineGeometryCapability2D, elementLength, floatBrand, indexBrand, materializeFrozenRange2D, readGeometryField, requireGeometryCapacity, requireGeometryDescriptor, triangleListShape } from './geometryAdmission2D.js';
const freeze = Object.freeze;
const RangeFault = RangeError;
const slabs = createSharedGeometrySlabStore2D();
const copyCapability = Symbol.for('egret.contracts.sharedGeometry2D.copy');
const subject = 'Shared geometry';
/** Copies and checks a mesh into a shared geometry that renderers can draw; malformed arrays are refused. */
export function createSharedGeometry2D(input) {
    requireGeometryDescriptor(input, subject);
    // G1: finish all successful ordered reads before examining any field.
    // Local staging makes descriptor reentry independent of this invocation.
    const positionsInput = readGeometryField(input, 'positions', subject);
    const uvsInput = readGeometryField(input, 'uvs', subject);
    const lightColorsInput = readGeometryField(input, 'lightColors', subject);
    const darkColorsInput = readGeometryField(input, 'darkColors', subject);
    const indicesInput = readGeometryField(input, 'indices', subject);
    // G2 must finish for every field before G3 touches the first backing.
    const positionsTag = floatBrand(positionsInput, subject);
    const uvsTag = floatBrand(uvsInput, subject);
    const lightColorsTag = floatBrand(lightColorsInput, subject);
    const darkColorsTag = floatBrand(darkColorsInput, subject);
    const indicesTag = indexBrand(indicesInput, subject);
    const positionsLength = elementLength(positionsInput, positionsTag, subject);
    const uvsLength = elementLength(uvsInput, uvsTag, subject);
    const lightColorsLength = elementLength(lightColorsInput, lightColorsTag, subject);
    const darkColorsLength = elementLength(darkColorsInput, darkColorsTag, subject);
    const indicesLength = elementLength(indicesInput, indicesTag, subject);
    const vertexCount = positionsLength / 2;
    const indexCount = indicesLength;
    // G4: shape outranks capacity; both precede copies and canonical arrays.
    if (!triangleListShape(vertexCount, indexCount) ||
        uvsLength !== positionsLength ||
        lightColorsLength !== 4 * vertexCount ||
        darkColorsLength !== 3 * vertexCount) {
        throw new RangeFault('Shared geometry array shape is invalid');
    }
    const logicalByteLength = 88 * vertexCount + 4 * indexCount;
    requireGeometryCapacity(vertexCount, indexCount, logicalByteLength, subject);
    // G5 capacity above precedes all allocations below. G6 completes all five
    // native copies before G7 examines any copied component.
    const positionsCopy = copyPayload(positionsInput, positionsTag, positionsLength);
    const uvsCopy = copyPayload(uvsInput, uvsTag, uvsLength);
    const lightColorsCopy = copyPayload(lightColorsInput, lightColorsTag, lightColorsLength);
    const darkColorsCopy = copyPayload(darkColorsInput, darkColorsTag, darkColorsLength);
    const indicesCopy = copyPayload(indicesInput, indicesTag, indicesLength);
    // Store validated f32-roundtrip components in nursery-allocated typed arrays; materialize frozen JS Arrays lazily.
    const slab = admitSharedGeometrySlab2D(positionsCopy, positionsTag, uvsCopy, uvsTag, lightColorsCopy, lightColorsTag, darkColorsCopy, darkColorsTag, indicesCopy, indicesTag, vertexCount, indexCount, subject);
    let positions;
    let uvs;
    let lightColors;
    let darkColors;
    let indices;
    // Logical accounting describes canonical payload units, not physical heap
    // usage or an allocation guarantee. Only the completed frozen value is owned.
    const geometry = freeze({
        vertexCount,
        indexCount,
        triangleCount: indexCount / 3,
        logicalByteLength,
        get positions() {
            return (positions ??= materializeFrozenRange2D(slab.floats, 0, 2 * vertexCount));
        },
        get uvs() {
            return (uvs ??= materializeFrozenRange2D(slab.floats, 2 * vertexCount, 2 * vertexCount));
        },
        get lightColors() {
            return (lightColors ??= materializeFrozenRange2D(slab.floats, 4 * vertexCount, 4 * vertexCount));
        },
        get darkColors() {
            return (darkColors ??= materializeFrozenRange2D(slab.floats, 8 * vertexCount, 3 * vertexCount));
        },
        get indices() {
            return (indices ??= materializeFrozenRange2D(slab.indices, 0, indexCount));
        }
    });
    slabs.own(geometry, slab);
    return geometry;
}
export function isSharedGeometry2D(value) {
    return slabs.has(value);
}
defineGeometryCapability2D(createSharedGeometry2D, copyCapability, slabs.copy);
defineGeometryCapability2D(isSharedGeometry2D, copyCapability, slabs.copy);
