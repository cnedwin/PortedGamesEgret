import { createImageData2D, isCompressedImageData2D, isImageData2D } from "@egret/contracts";
import { EgretError } from "./EgretError.js";
// Capture the original intrinsic before descriptor callbacks can replace it;
// Texture snapshots must not introduce late callbacks inside resource checkpoints.
const freeze = Object.freeze;
const isArray = Array.isArray;
const safeInteger = Number.isSafeInteger;
const TypeFault = TypeError;
const RangeFault = RangeError;
const CREATION_TOKEN = Symbol("egret.textureFactory");
const states = new WeakMap();
const readState = states.get.bind(states);
const writeState = states.set.bind(states);
const hasState = states.has.bind(states);
let createInstance;
function stateOf(value) {
    const state = typeof value === "object" && value !== null ? readState(value) : undefined;
    if (state === undefined)
        throw new EgretError("TEXTURE_INVALID");
    return state;
}
/** Snapshot every known field before validation; no callbacks occur at commit. */
function copyRegion(image, input) {
    if (input === undefined)
        return freeze({ x: 0, y: 0, width: image.width, height: image.height });
    try {
        if (input === null || typeof input !== "object")
            throw new TypeError("Texture region must be a record");
        const x = input.x, y = input.y, width = input.width, height = input.height;
        for (const [value, positive] of [
            [x, false],
            [y, false],
            [width, true],
            [height, true]
        ]) {
            if (typeof value !== "number")
                throw new TypeError("Texture region fields must be numbers");
            if (!Number.isSafeInteger(value) || (positive ? value <= 0 : value < 0))
                throw new RangeError("Texture region integer range");
        }
        const right = x + width, bottom = y + height;
        if (!Number.isSafeInteger(right) || !Number.isSafeInteger(bottom) || right > image.width || bottom > image.height) {
            throw new RangeError("Texture region exceeds its image");
        }
        return freeze({ x: x === 0 ? 0 : x, y: y === 0 ? 0 : y, width, height });
    }
    catch (cause) {
        throw new EgretError("TEXTURE_REGION_INVALID", { cause });
    }
}
function viewInteger(value, positive, maximum) {
    if (typeof value !== "number")
        throw new TypeFault("Texture view region fields must be numbers");
    if (!safeInteger(value) || (positive ? value <= 0 : value < 0) || value > maximum) {
        throw new RangeFault("Texture view region integer range");
    }
    return value === 0 ? 0 : value;
}
/** Stage the entire region before validation, then own both immutable records. */
function copyViewRegion(image, input) {
    try {
        if (typeof input !== "object" || input === null || isArray(input)) {
            throw new TypeFault("Texture view region must be a record");
        }
        const packedInput = input.packed;
        const logicalWidthInput = input.logicalWidth;
        const logicalHeightInput = input.logicalHeight;
        const trimXInput = input.trimX;
        const trimYInput = input.trimY;
        const quarterTurnInput = input.quarterTurn;
        // A late top-level getter outranks an earlier malformed packed record.
        if (typeof packedInput !== "object" || packedInput === null || isArray(packedInput)) {
            throw new TypeFault("Texture view region must be a record");
        }
        const xInput = packedInput.x;
        const yInput = packedInput.y;
        const widthInput = packedInput.width;
        const heightInput = packedInput.height;
        const x = viewInteger(xInput, false, 1048576);
        const y = viewInteger(yInput, false, 1048576);
        const width = viewInteger(widthInput, true, 1048576);
        const height = viewInteger(heightInput, true, 1048576);
        const logicalWidth = viewInteger(logicalWidthInput, true, 1048576);
        const logicalHeight = viewInteger(logicalHeightInput, true, 1048576);
        const trimX = viewInteger(trimXInput, false, 1048576);
        const trimY = viewInteger(trimYInput, false, 1048576);
        const quarterTurn = viewInteger(quarterTurnInput, false, 3);
        const right = x + width, bottom = y + height;
        if (!safeInteger(right) || !safeInteger(bottom) || right > image.width || bottom > image.height) {
            throw new RangeFault("Texture view region exceeds its image");
        }
        const rotated = quarterTurn === 1 || quarterTurn === 3;
        const contentWidth = rotated ? height : width;
        const contentHeight = rotated ? width : height;
        if (trimX + contentWidth > logicalWidth || trimY + contentHeight > logicalHeight) {
            throw new RangeFault("Texture view content exceeds its logical region");
        }
        const packed = freeze({ x, y, width, height });
        return freeze({ packed, logicalWidth, logicalHeight, trimX, trimY, quarterTurn: quarterTurn });
    }
    catch (cause) {
        throw new EgretError("TEXTURE_VIEW_REGION_INVALID", { cause });
    }
}
/** An immutable CPU image view with a separate, terminal wrapper lifetime. */
export class Texture {
    constructor(image, sourceRect, token, viewRegion) {
        if (token !== CREATION_TOKEN)
            throw new EgretError("TEXTURE_FACTORY_REQUIRED");
        // The original registry operation prevents descriptor callbacks from adding
        // a new callback between completed CPU ownership and identity publication.
        writeState(this, freeze({ image, sourceRect, viewRegion }));
    }
    static {
        createInstance = (image, sourceRect, viewRegion = null) => new Texture(image, sourceRect, CREATION_TOKEN, viewRegion);
    }
    /** The pixels of the image. A texture of a compressed image has none: read `compressedImageData` instead. */
    get imageData() {
        const image = readTextureSnapshot(this).image;
        if (isCompressedImageData2D(image))
            throw new EgretError("TEXTURE_IMAGE_COMPRESSED");
        return image;
    }
    /** The compressed image this texture shows, or null when it shows pixels. */
    get compressedImageData() {
        const image = readTextureSnapshot(this).image;
        return isCompressedImageData2D(image) ? image : null;
    }
    get sourceRect() {
        return stateOf(this).sourceRect;
    }
    get viewRegion() {
        return stateOf(this).viewRegion;
    }
    get width() {
        return stateOf(this).sourceRect.width;
    }
    get height() {
        return stateOf(this).sourceRect.height;
    }
    get isDisposed() {
        return stateOf(this).image === undefined;
    }
    /** Drop only the wrapper reference; saved image values keep their own pixels. */
    dispose() {
        const state = stateOf(this);
        if (state.image !== undefined)
            writeState(this, freeze({ image: undefined, sourceRect: state.sourceRect, viewRegion: state.viewRegion }));
    }
}
/** A texture of a whole image or of a rectangle of it. The image is pixels or a compressed image. */
export function createTexture(image, sourceRect) {
    if (!isImageData2D(image) && !isCompressedImageData2D(image))
        throw new EgretError("TEXTURE_IMAGE_INVALID", { cause: new TypeError("Authentic ImageData2D required") });
    return createInstance(image, copyRegion(image, sourceRect));
}
let imageWrites = 0;
/** How often the pixels of any texture were replaced: a stage that draws one has changed. */
export function textureWrites() {
    return imageWrites;
}
/**
 * A transparent texture of this size to write pixels to: a drawing board, a map with fog, a video frame, a page of
 * pictures made as they are needed. It keeps its pixels in memory, and they are sent again when the graphics device was
 * lost. At most 4,096 pixels on an edge.
 */
export function createWritableTexture(width, height) {
    let writable;
    try {
        writable = createImageData2D[Symbol.for("egret.contracts.imageData2D.writable")](width, height);
    }
    catch (cause) {
        throw new EgretError("TEXTURE_IMAGE_INVALID", { cause });
    }
    const texture = createTexture(writable.image);
    return Object.defineProperty(texture, "write", {
        value: (region, pixels) => {
            if (texture.isDisposed)
                throw new EgretError("TEXTURE_DISPOSED");
            const { x, y, width: across, height: down } = copyRegion(writable.image, region);
            try {
                writable.write(x, y, across, down, pixels instanceof Uint8ClampedArray
                    ? new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
                    : pixels);
            }
            catch (cause) {
                throw new EgretError("TEXTURE_IMAGE_INVALID", { cause });
            }
            imageWrites++;
        }
    });
}
/** Create an explicit logical view over an authentic CPU image, pixels or compressed. */
export function createTextureView(image, region) {
    if (!isImageData2D(image) && !isCompressedImageData2D(image))
        throw new EgretError("TEXTURE_IMAGE_INVALID", { cause: new TypeFault("Authentic ImageData2D required") });
    const viewRegion = copyViewRegion(image, region);
    // Instance allocation/registry failures are outside region-error wrapping.
    return createInstance(image, viewRegion.packed, viewRegion);
}
/** Brand-only: disposal does not change the identity of a Texture. */
export function isTexture(value) {
    return typeof value === "object" && value !== null && hasState(value);
}
/**
 * Whether a texture shows the whole of its picture: its whole image, or the crop of the picture's own size at the top
 * left of compressed blocks that cover it and less than one block more on each side, as a KTX2 picture whose sides are
 * not multiples of 4 is decoded. A sprite sheet and a sequence read their frames within the picture.
 */
export function showsWholePicture(snapshot) {
    const { image, sourceRect } = snapshot;
    if (snapshot.viewRegion !== null || sourceRect.x !== 0 || sourceRect.y !== 0)
        return false;
    if (sourceRect.width === image.width && sourceRect.height === image.height)
        return true;
    return isCompressedImageData2D(image) && image.width - sourceRect.width < 4 && image.height - sourceRect.height < 4;
}
/** The image alone, under the checks of `readTextureSnapshot` and without a record of its own. */
export function readTextureImage(texture) {
    const image = stateOf(texture).image;
    if (image === undefined)
        throw new EgretError("TEXTURE_DISPOSED");
    return image;
}
/** Runtime-private authority; never consult subclass-overridable getters. */
export function readTextureSnapshot(texture) {
    const state = stateOf(texture);
    if (state.image === undefined)
        throw new EgretError("TEXTURE_DISPOSED");
    return freeze({ image: state.image, sourceRect: state.sourceRect, viewRegion: state.viewRegion });
}
