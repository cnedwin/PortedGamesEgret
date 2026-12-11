// First-party Apache-2.0 implementation. Native admission follows the existing
// first-party ImageData2D pattern. The textured and shared geometry modules both
// admit their arrays here; each keeps its own fields, shape and accounting.
// Capture normal-realm intrinsics before descriptor callbacks can replace them.
// Admission and copying do not read instance properties, iterators or species.
const Bytes = Uint8Array;
const Floats = Float32Array;
const Words16 = Uint16Array;
const Numbers = Array;
const Registry = WeakMap;
const bindCall = Function.prototype.bind.bind(Function.prototype.call);
const freeze = Object.freeze;
const defineProperty = Object.defineProperty;
const getPrototypeOf = Object.getPrototypeOf;
const setPrototypeOf = Object.setPrototypeOf;
const arrayPrototype = Numbers.prototype;
const objectPrototype = Object.prototype;
const TypeFault = TypeError;
const RangeFault = RangeError;
const finite = Number.isFinite;
const integer = Number.isInteger;
const safeInteger = Number.isSafeInteger;
const fround = Math.fround;
const abs = Math.abs;
const typedArrayPrototype = Object.getPrototypeOf(Bytes.prototype);
const readTag = bindCall(Object.getOwnPropertyDescriptor(typedArrayPrototype, Symbol.toStringTag).get);
const readBuffer = bindCall(Object.getOwnPropertyDescriptor(typedArrayPrototype, 'buffer').get);
const readByteOffset = bindCall(Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteOffset').get);
const readByteLength = bindCall(Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteLength').get);
const subarrayFloat = bindCall(Floats.prototype.subarray);
const setTyped = bindCall(typedArrayPrototype.set);
const readArrayBufferByteLength = bindCall(Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get);
const resizableGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'resizable')?.get;
const readResizable = resizableGetter ? bindCall(resizableGetter) : undefined;
const detachedGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'detached')?.get;
const readDetached = detachedGetter ? bindCall(detachedGetter) : undefined;
const hasWeak = bindCall(WeakMap.prototype.has);
const getWeak = bindCall(WeakMap.prototype.get);
const setWeak = bindCall(WeakMap.prototype.set);
/** Refuses a descriptor that is not an object. */
export function requireGeometryDescriptor(input, subject) {
    if (typeof input !== 'object' || input === null)
        throw new TypeFault(`${subject} descriptor must be an object`);
}
/** Reads one descriptor field once; a throwing getter becomes a refusal carrying its cause. */
export function readGeometryField(source, key, subject) {
    try {
        return source[key];
    }
    catch (cause) {
        throw new TypeFault(`${subject} descriptor read failed`, { cause });
    }
}
/** The intrinsic brand of a float field; any other value is refused. */
export function floatBrand(value, subject) {
    const tag = readTag(value);
    if (tag !== 'Float32Array' && tag !== 'Float64Array')
        throw new TypeFault(`${subject} array brand is unsupported`);
    return tag;
}
/** The intrinsic brand of an index field; any other value is refused. */
export function indexBrand(value, subject) {
    const tag = readTag(value);
    if (tag !== 'Uint16Array' && tag !== 'Uint32Array')
        throw new TypeFault(`${subject} array brand is unsupported`);
    return tag;
}
/** The element count of a branded field, read through intrinsic getters; unsupported backings are refused. */
export function elementLength(value, tag, subject) {
    const backing = readBuffer(value);
    // This captured getter rejects SharedArrayBuffer, including cross realm.
    // Native intrinsic faults escape intact rather than becoming policy errors.
    readArrayBufferByteLength(backing);
    if (readResizable && readResizable(backing))
        throw new TypeFault(`${subject} backing is unsupported`);
    if (readDetached) {
        if (readDetached(backing))
            throw new TypeFault(`${subject} backing is unsupported`);
    }
    else {
        // Reuse the established zero-length attachment check for older realms.
        new Bytes(backing, 0, 0);
    }
    readByteOffset(value);
    const byteLength = readByteLength(value);
    const elementBytes = tag === 'Float64Array' ? 8 : tag === 'Uint16Array' ? 2 : 4;
    return byteLength / elementBytes;
}
/** Whether the counts describe an empty mesh or a list of whole triangles. */
export function triangleListShape(vertexCount, indexCount) {
    return (safeInteger(vertexCount) &&
        safeInteger(indexCount) &&
        ((vertexCount === 0 && indexCount === 0) || (vertexCount >= 3 && indexCount >= 3 && indexCount % 3 === 0)));
}
/** Refuses counts or accounting beyond what one geometry may hold. */
export function requireGeometryCapacity(vertexCount, indexCount, logicalByteLength, subject) {
    if (vertexCount > 65536 || indexCount > 196608 || !safeInteger(logicalByteLength) || logicalByteLength > 4980736) {
        throw new RangeFault(`${subject} capacity exceeded`);
    }
}
/** Casts a branded, non-detached, non-resizable TypedArray for direct trap-free indexed reads. */
export function copyPayload(source, _tag, _length) {
    return source;
}
/** Checks every component of a copy and returns them as a frozen array of own elements. */
export function canonicalComponents(source, length, kind, vertexCount, precision, subject) {
    if (length === 0)
        return freeze([]);
    // Keep V8 packed elements when Array.prototype -> Object.prototype -> null is intact.
    // Checking `index in arrayPrototype` on that ordinary chain invokes no accessors or traps,
    // and defines an own property directly if an indexed prototype property ever exists.
    const cleanChain = getPrototypeOf(arrayPrototype) === objectPrototype && getPrototypeOf(objectPrototype) === null;
    const output = cleanChain ? new Numbers(length) : [];
    if (!cleanChain)
        setPrototypeOf(output, null);
    for (let index = 0; index < length; index++) {
        const value = source[index];
        if (!finite(value) ||
            (kind === 'unit' && (value < 0 || value > 1)) ||
            (kind === 'index' && (!integer(value) || value < 0 || value >= vertexCount))) {
            throw new RangeFault(`${subject} numeric range is invalid`);
        }
        // Single-precision payloads are f32-roundtrip Numbers. This is a declared
        // canonical input representation, not a GPU interpolation error bound.
        const rounded = precision === 'single' && kind !== 'index' ? fround(value) : value;
        if (!finite(rounded) || (kind === 'uv' && abs(rounded) > 1048576)) {
            throw new RangeFault(`${subject} numeric range is invalid`);
        }
        // Equality with zero converts both signed zeros to positive zero.
        const normalized = rounded === 0 ? 0 : rounded;
        if (cleanChain && index in arrayPrototype) {
            defineProperty(output, index, {
                __proto__: null,
                value: normalized,
                writable: true,
                enumerable: true,
                configurable: true
            });
        }
        else {
            output[index] = normalized;
        }
    }
    if (!cleanChain)
        setPrototypeOf(output, arrayPrototype);
    return freeze(output);
}
/** Validates and packs all five shared geometry streams into V8 nursery-friendly typed arrays in G7 order. */
export function admitSharedGeometrySlab2D(positionsSource, positionsTag, uvsSource, uvsTag, lightColorsSource, lightColorsTag, darkColorsSource, darkColorsTag, indicesSource, indicesTag, vertexCount, indexCount, subject) {
    const floats = new Floats(11 * vertexCount);
    const indices = new Words16(indexCount);
    const pairLength = 2 * vertexCount;
    const uvBase = pairLength;
    const lightBase = 4 * vertexCount;
    const lightLength = 4 * vertexCount;
    const darkBase = 8 * vertexCount;
    const darkLength = 3 * vertexCount;
    // Monomorphic Float32 fast path for Spine and typed 2D producers; `value + 0` canonicalizes -0 to +0 branchlessly.
    if (positionsTag === 'Float32Array' &&
        uvsTag === 'Float32Array' &&
        lightColorsTag === 'Float32Array' &&
        darkColorsTag === 'Float32Array') {
        const posF32 = positionsSource;
        const uvF32 = uvsSource;
        const lightF32 = lightColorsSource;
        const darkF32 = darkColorsSource;
        for (let i = 0; i < pairLength; i++) {
            const value = posF32[i];
            if (!finite(value))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[i] = value + 0;
        }
        for (let i = 0; i < pairLength; i++) {
            const value = uvF32[i];
            if (!(value >= -1048576 && value <= 1048576))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[uvBase + i] = value + 0;
        }
        for (let i = 0; i < lightLength; i++) {
            const value = lightF32[i];
            if (!(value >= 0 && value <= 1))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[lightBase + i] = value + 0;
        }
        for (let i = 0; i < darkLength; i++) {
            const value = darkF32[i];
            if (!(value >= 0 && value <= 1))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[darkBase + i] = value + 0;
        }
    }
    else {
        for (let i = 0; i < pairLength; i++) {
            const value = positionsSource[i];
            if (!finite(value))
                throw new RangeFault(`${subject} numeric range is invalid`);
            const rounded = positionsTag === 'Float32Array' ? value : fround(value);
            if (!finite(rounded))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[i] = rounded + 0;
        }
        for (let i = 0; i < pairLength; i++) {
            const value = uvsSource[i];
            if (!finite(value))
                throw new RangeFault(`${subject} numeric range is invalid`);
            const rounded = uvsTag === 'Float32Array' ? value : fround(value);
            if (!(rounded >= -1048576 && rounded <= 1048576))
                throw new RangeFault(`${subject} numeric range is invalid`);
            floats[uvBase + i] = rounded + 0;
        }
        for (let i = 0; i < lightLength; i++) {
            const value = lightColorsSource[i];
            if (!(value >= 0 && value <= 1))
                throw new RangeFault(`${subject} numeric range is invalid`);
            const rounded = lightColorsTag === 'Float32Array' ? value : fround(value);
            floats[lightBase + i] = rounded + 0;
        }
        for (let i = 0; i < darkLength; i++) {
            const value = darkColorsSource[i];
            if (!(value >= 0 && value <= 1))
                throw new RangeFault(`${subject} numeric range is invalid`);
            const rounded = darkColorsTag === 'Float32Array' ? value : fround(value);
            floats[darkBase + i] = rounded + 0;
        }
    }
    if (indicesTag === 'Uint16Array') {
        const idx16 = indicesSource;
        for (let i = 0; i < indexCount; i++) {
            const value = idx16[i];
            if (value >= vertexCount)
                throw new RangeFault(`${subject} numeric range is invalid`);
            indices[i] = value;
        }
    }
    else {
        const idx32 = indicesSource;
        for (let i = 0; i < indexCount; i++) {
            const value = idx32[i];
            if (value >= vertexCount)
                throw new RangeFault(`${subject} numeric range is invalid`);
            indices[i] = value;
        }
    }
    return { vertexCount, floats, indices };
}
/** Materializes a frozen canonical JS Array from a range of an already-validated typed geometry stream. */
export function materializeFrozenRange2D(source, offset, length) {
    if (length === 0)
        return freeze([]);
    const cleanChain = getPrototypeOf(arrayPrototype) === objectPrototype && getPrototypeOf(objectPrototype) === null;
    const output = cleanChain ? new Numbers(length) : [];
    if (!cleanChain)
        setPrototypeOf(output, null);
    for (let index = 0; index < length; index++) {
        const value = source[offset + index];
        if (cleanChain && index in arrayPrototype) {
            defineProperty(output, index, {
                __proto__: null,
                value,
                writable: true,
                enumerable: true,
                configurable: true
            });
        }
        else {
            output[index] = value;
        }
    }
    if (!cleanChain)
        setPrototypeOf(output, arrayPrototype);
    return freeze(output);
}
/** Defines a non-enumerable symbol capability on a factory or guard function. */
export function defineGeometryCapability2D(target, key, value) {
    defineProperty(target, key, {
        __proto__: null,
        value,
        writable: false,
        enumerable: false,
        configurable: false
    });
}
/** A new, empty registry; each geometry kind keeps its own. */
export function createGeometryRegistry2D() {
    const owned = new Registry();
    return freeze({
        own(geometry) {
            setWeak(owned, geometry, true);
        },
        has(value) {
            // WeakMap identity performs no property read, even on revoked Proxies.
            return typeof value === 'object' && value !== null && hasWeak(owned, value);
        }
    });
}
/** Combined brand registry and private typed-slab store; never exposes internal views. */
export function createSharedGeometrySlabStore2D() {
    const slabs = new Registry();
    return freeze({
        own(geometry, slab) {
            setWeak(slabs, geometry, slab);
        },
        has(value) {
            return typeof value === 'object' && value !== null && hasWeak(slabs, value);
        },
        copy(geometry, target) {
            if (typeof geometry !== 'object' || geometry === null)
                return false;
            const slab = getWeak(slabs, geometry);
            if (!slab)
                return false;
            const v = slab.vertexCount, floats = slab.floats;
            if (target.positions !== undefined)
                setTyped(target.positions, subarrayFloat(floats, 0, 2 * v));
            if (target.uvs !== undefined)
                setTyped(target.uvs, subarrayFloat(floats, 2 * v, 4 * v));
            if (target.lightColors !== undefined)
                setTyped(target.lightColors, subarrayFloat(floats, 4 * v, 8 * v));
            if (target.darkColors !== undefined)
                setTyped(target.darkColors, subarrayFloat(floats, 8 * v, 11 * v));
            if (target.indices !== undefined)
                setTyped(target.indices, slab.indices);
            return true;
        }
    });
}
