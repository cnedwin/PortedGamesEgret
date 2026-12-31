import { ImageWrites2D } from './writableImageData2D.js';
// Capture normal-realm intrinsics once. Descriptor code cannot replace the
// validation/copy path with instance getters, iterators, or species callbacks.
const Bytes = Uint8Array;
const apply = Reflect.apply;
const freeze = Object.freeze;
const TypeFault = TypeError;
const RangeFault = RangeError;
const finite = Number.isFinite;
const safeInteger = Number.isSafeInteger;
const typedArrayPrototype = Object.getPrototypeOf(Bytes.prototype);
const tagGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, Symbol.toStringTag).get;
const bufferGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'buffer').get;
const offsetGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteOffset').get;
const lengthGetter = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteLength').get;
const bufferLengthGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
const resizableGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'resizable')?.get;
const detachedGetter = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'detached')?.get;
const setBytes = typedArrayPrototype.set;
const weakHas = WeakMap.prototype.has;
const weakGet = WeakMap.prototype.get;
const weakSet = WeakMap.prototype.set;
/** What was written to an image whose pixels may change. */
const writes = new WeakMap();
/** The bytes of an image, or what reads them again for one that holds none. */
const owned = new WeakMap();
/** The largest image accepted: its longest edge and its number of pixels. */
export const IMAGE_LIMITS_2D = freeze({
    // One image is at most 4096 x 4096 pixels.
    maxSourceEdge: 4096,
    maxSourcePixels: 16777216,
    maxImagesPerFrame: 64,
    maxViewsPerFrame: 128,
    maxImageTableBytes: 16777216,
    maxProjectionBytes: 16777216,
    maxImageScratchBytes: 33554432,
    maxPendingTextureBytes: 33554432
});
function read(source, key) {
    try {
        return source[key];
    }
    catch (cause) {
        throw new TypeFault('Image descriptor read failed', { cause });
    }
}
function dimension(value) {
    if (typeof value !== 'number')
        throw new TypeFault('Image dimension must be numeric');
    if (!finite(value) || !safeInteger(value) || value <= 0)
        throw new RangeFault('Image dimension must be a positive safe integer');
    return value;
}
function literal(value, expected) {
    if (value !== undefined && value !== expected)
        throw new TypeFault('Unsupported image metadata');
}
function cloneBytes(source, length) {
    const result = new Bytes(length);
    // Allocation errors escape intact; neither copy route invokes user code.
    apply(setBytes, result, [source]);
    return result;
}
/** Copies the pixels into an image this module owns; a wrong size or pixel count is refused with a TypeError. */
export function createImageData2D(input) {
    if (typeof input !== 'object' || input === null)
        throw new TypeFault('Image descriptor must be an object');
    // Complete the ordered snapshot before semantic checks. A later throwing
    // getter wins over an earlier malformed field, including during reentry.
    const widthInput = read(input, 'width');
    const heightInput = read(input, 'height');
    const pixels = read(input, 'pixels');
    const format = read(input, 'format');
    const colorSpace = read(input, 'colorSpace');
    const alphaMode = read(input, 'alphaMode');
    const origin = read(input, 'origin');
    const shape = describe(widthInput, heightInput);
    literal(format, 'rgba8unorm');
    literal(colorSpace, 'srgb');
    literal(alphaMode, 'straight');
    literal(origin, 'top-left');
    requireTightPixels(pixels, shape.byteLength);
    return own(shape, cloneBytes(pixels, shape.byteLength));
}
/** The fields of an image of this size, or the refusal of a size no image has. */
function describe(widthInput, heightInput) {
    const width = dimension(widthInput);
    const height = dimension(heightInput);
    const pixelCount = width * height;
    const bytesPerRow = 4 * width;
    const byteLength = 4 * pixelCount;
    if (width > IMAGE_LIMITS_2D.maxSourceEdge ||
        height > IMAGE_LIMITS_2D.maxSourceEdge ||
        !safeInteger(pixelCount) ||
        pixelCount > IMAGE_LIMITS_2D.maxSourcePixels ||
        !safeInteger(bytesPerRow) ||
        !safeInteger(byteLength))
        throw new RangeFault('Image source capacity exceeded');
    return {
        width,
        height,
        bytesPerRow,
        byteLength,
        format: 'rgba8unorm',
        colorSpace: 'srgb',
        alphaMode: 'straight',
        origin: 'top-left'
    };
}
/** Refuses anything but a plain view of `byteLength` bytes that nobody else can take away or resize. */
function requireTightPixels(pixels, byteLength) {
    if (apply(tagGetter, pixels, []) !== 'Uint8Array')
        throw new TypeFault('Image pixels must be intrinsic Uint8Array');
    const backing = apply(bufferGetter, pixels, []);
    // The ArrayBuffer getter rejects SharedArrayBuffer, including cross realm.
    apply(bufferLengthGetter, backing, []);
    if (resizableGetter && apply(resizableGetter, backing, []))
        throw new TypeFault('Resizable image backing is unsupported');
    if (detachedGetter) {
        if (apply(detachedGetter, backing, []))
            throw new TypeFault('Detached image backing is unsupported');
    }
    else {
        // A zero-length intrinsic view still checks attachment in older realms.
        new Bytes(backing, 0, 0);
    }
    apply(offsetGetter, pixels, []);
    if (apply(lengthGetter, pixels, []) !== byteLength)
        throw new RangeFault('Image pixels must have exact tight byte length');
}
function own(shape, source) {
    const image = freeze(shape);
    apply(weakSet, owned, [image, source]);
    return image;
}
/**
 * An image that keeps no pixels: `read` gives them again, tight and straight as `createImageData2D` takes them, each
 * time they are asked for. It must give the same bytes every time, in an array the caller may keep and change. Reached
 * only through the capability below, by hosts that can decode a picture again; it is no public interface.
 */
function createReloadableImageData2D(width, height, read) {
    const shape = describe(width, height);
    if (typeof read !== 'function')
        throw new TypeFault('Image reader must be a function');
    return own(shape, read);
}
/**
 * An image whose pixels its maker may replace, transparent until then. Whoever reads its pixels has them as they are at
 * that moment, and a host sends what was written since the last frame it drew them in. Reached only through the
 * capability below, by the writable textures of the runtime.
 */
function createWritableImageData2D(width, height) {
    const shape = describe(width, height), bytes = new Bytes(shape.byteLength), log = new ImageWrites2D(), image = own(shape, bytes);
    apply(weakSet, writes, [image, log]);
    return freeze({
        image,
        write(x, y, width, height, pixels) {
            if (![x, y, width, height].every(value => safeInteger(value)) ||
                x < 0 ||
                y < 0 ||
                width < 1 ||
                height < 1 ||
                x + width > shape.width ||
                y + height > shape.height)
                throw new RangeFault('Written pixels are outside the image');
            requireTightPixels(pixels, 4 * width * height);
            const backing = apply(bufferGetter, pixels, []), start = apply(offsetGetter, pixels, []);
            for (let row = 0; row < height; row++)
                apply(setBytes, bytes, [
                    new Bytes(backing, start + 4 * width * row, 4 * width),
                    (y + row) * shape.bytesPerRow + 4 * x
                ]);
            log.add({ x, y, width, height });
        }
    });
}
Object.defineProperty(createImageData2D, Symbol.for('egret.contracts.imageData2D.writable'), {
    value: createWritableImageData2D,
    enumerable: false,
    writable: false,
    configurable: false
});
/** What was written to an image since a version of it, or undefined for an image that nobody can write to. */
function imageData2DChanges(image, since) {
    return apply(weakGet, writes, [image])?.since(since);
}
/** What went wrong while pixels were read again. Its `code` tells it from a refusal of the caller's own making. */
function unreadable(cause) {
    const failure = new TypeFault('Image pixels could not be read again', { cause });
    return Object.assign(failure, { code: 'IMAGE_DATA_UNREADABLE' });
}
Object.defineProperty(createImageData2D, Symbol.for('egret.contracts.imageData2D.reloadable'), {
    value: createReloadableImageData2D,
    enumerable: false,
    writable: false,
    configurable: false
});
/** Whether a value is an image made by `createImageData2D`, without reading any of its properties. */
export function isImageData2D(value) {
    return typeof value === 'object' && value !== null && apply(weakHas, owned, [value]);
}
/**
 * A fresh copy of whole rows of an image, for a host that converts and uploads it a part at a time; undefined for an
 * image that keeps no pixels, which would be read again for each part. Reached only through the capability below.
 */
function copyImageData2DRows(image, y, rows, x = 0, width = image.width) {
    if (!isImageData2D(image))
        throw new TypeFault('Image identity is not owned by this module');
    const source = apply(weakGet, owned, [image]);
    if (!safeInteger(y) || !safeInteger(rows) || y < 0 || rows < 1 || y + rows > image.height)
        throw new RangeFault('Image rows are outside the image');
    if (typeof source === 'function')
        return undefined;
    const length = rows * image.bytesPerRow, from = new Bytes(apply(bufferGetter, source, []), y * image.bytesPerRow, length);
    if (width === image.width)
        return cloneBytes(from, length);
    const part = new Bytes(4 * width * rows);
    for (let row = 0; row < rows; row++) {
        const start = row * image.bytesPerRow + 4 * x;
        apply(setBytes, part, [from.subarray(start, start + 4 * width), 4 * width * row]);
    }
    return part;
}
/**
 * A fresh copy of an image's pixels, which the caller owns. An image that keeps none reads them again, and throws an
 * error with the code `IMAGE_DATA_UNREADABLE` when it cannot.
 */
export function copyImageData2DPixels(image) {
    // Identity authentication performs no property reads on forged/proxied values.
    if (!isImageData2D(image))
        throw new TypeFault('Image identity is not owned by this module');
    const source = apply(weakGet, owned, [image]);
    if (typeof source !== 'function')
        return cloneBytes(source, apply(lengthGetter, source, []));
    try {
        const pixels = source();
        requireTightPixels(pixels, image.byteLength);
        return pixels;
    }
    catch (cause) {
        throw unreadable(cause);
    }
}
/** How many bytes of pixels an image keeps in memory: none for one that reads them again. */
function imageData2DHeldBytes(image) {
    return typeof apply(weakGet, owned, [image]) === 'function' ? 0 : image.byteLength;
}
Object.defineProperty(copyImageData2DPixels, Symbol.for('egret.contracts.imageData2D.heldBytes'), {
    value: imageData2DHeldBytes,
    enumerable: false,
    writable: false,
    configurable: false
});
Object.defineProperty(copyImageData2DPixels, Symbol.for('egret.contracts.imageData2D.changes'), {
    value: imageData2DChanges,
    enumerable: false,
    writable: false,
    configurable: false
});
Object.defineProperty(copyImageData2DPixels, Symbol.for('egret.contracts.imageData2D.rows'), {
    value: copyImageData2DRows,
    enumerable: false,
    writable: false,
    configurable: false
});
/**
 * Constant work for input. Reloadable and compressed pages have no resident
 * RGBA to sample. A query on them must never invoke a decoder or create a
 * pixel copy. Writable pages already contain the last committed rectangle.
 */
function residentAlpha(image, x, y) {
    const bytes = apply(weakGet, owned, [image]);
    if (bytes === undefined || typeof bytes === 'function')
        return undefined;
    const { width, height } = image;
    if (!safeInteger(x) || !safeInteger(y) || x < 0 || x >= width || y < 0 || y >= height)
        return undefined;
    return bytes[(y * width + x) * 4 + 3];
}
Object.defineProperty(copyImageData2DPixels, Symbol.for('egret.contracts.imageData2D.residentAlpha'), {
    value: residentAlpha,
    enumerable: false,
    writable: false,
    configurable: false
});
