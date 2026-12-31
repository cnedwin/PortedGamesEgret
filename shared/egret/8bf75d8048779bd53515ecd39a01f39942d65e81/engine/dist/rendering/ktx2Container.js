// SPDX-License-Identifier: Apache-2.0
// KTX 2.0 container reading shared by 2D pages and World3D: the identifier, the header, the level index and the
// basic data format descriptor, checked against the file's own length before anything is read from a range. It
// reads no key/value data and decodes no payload. Errors carry a neutral reason; each caller turns them into its
// own error type.
/** The twelve bytes every KTX 2.0 file starts with. */
const IDENTIFIER = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];
/** The colour model of a Basis Universal UASTC payload in the data format descriptor. */
export const KTX2_COLOR_MODEL_UASTC = 166;
/** The colour model of a Basis Universal ETC1S payload. */
export const KTX2_COLOR_MODEL_ETC1S = 163;
/** The sRGB transfer function in the data format descriptor. */
export const KTX2_TRANSFER_SRGB = 2;
/** The flag of the data format descriptor that says colours are premultiplied by alpha. */
export const KTX2_FLAG_ALPHA_PREMULTIPLIED = 1;
/** Supercompression schemes: none, BasisLZ, Zstandard and zlib. */
export const KTX2_SUPERCOMPRESSION = Object.freeze({ none: 0, basisLZ: 1, zstd: 2, zlib: 3 });
/** A refused KTX 2.0 file: `reason` names the check and the message says what it found. */
export class Ktx2ContainerError extends Error {
    reason;
    shape;
    constructor(reason, message, 
    /** For `shape`: what the header holds. */
    shape) {
        super(message);
        this.reason = reason;
        this.shape = shape;
    }
}
function fail(reason, message) {
    throw new Ktx2ContainerError(reason, message);
}
/** True when `bytes` starts with the KTX 2.0 file identifier. */
export function isKtx2File(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength < 12)
        return false;
    for (let i = 0; i < 12; i++)
        if (bytes[i] !== IDENTIFIER[i])
            return false;
    return true;
}
/** Where the basic descriptor block starts and how it reads, or undefined when the file has none. */
function readDataFormat(bytes, view, offset, length) {
    if (length === 0 && offset === 0)
        return undefined;
    // The descriptor starts with its own total size; the basic block follows it, with one sample at least.
    if (offset < 80 || length < 4 + 24 + 16 || length > bytes.byteLength - offset)
        fail('descriptor', 'data format descriptor range');
    const total = view.getUint32(offset, true);
    if (total !== length)
        fail('descriptor', 'data format descriptor size');
    const block = offset + 4;
    // Khronos is vendor 0 and the basic block is type 0.
    if ((view.getUint32(block, true) & 0x1ffff) !== 0 || view.getUint32(block, true) >>> 17 !== 0)
        fail('descriptor', 'data format descriptor block type');
    const blockSize = view.getUint16(block + 6, true);
    if (blockSize < 24 + 16 || blockSize > length - 4)
        fail('descriptor', 'data format descriptor block size');
    return {
        colorModel: bytes[block + 8],
        colorPrimaries: bytes[block + 9],
        transferFunction: bytes[block + 10],
        flags: bytes[block + 11],
        // Each dimension is stored minus one, including the two unused dimensions.
        block4x4: bytes[block + 12] === 3 && bytes[block + 13] === 3 && bytes[block + 14] === 0 && bytes[block + 15] === 0,
        firstChannel: bytes[block + 24 + 3] & 0x0f
    };
}
/**
 * The header, level index and data format of a file holding one 2D texture (`faces` 1) or one cube map (`faces` 6),
 * at most `maxEdge` pixels on a side and `maxLevels` levels. With `descriptor` false the data format descriptor is
 * neither read nor checked, for a reader that takes the format from the header alone.
 */
export function readKtx2Container(bytes, faces, maxEdge, maxLevels, descriptor = true) {
    if (!isKtx2File(bytes))
        fail('identifier', 'identifier');
    if (bytes.byteLength < 80)
        fail('header', 'header');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const vkFormat = view.getUint32(12, true), typeSize = view.getUint32(16, true), width = view.getUint32(20, true), height = view.getUint32(24, true);
    const depth = view.getUint32(28, true), layers = view.getUint32(32, true), faceCount = view.getUint32(36, true);
    const levelCount = Math.max(1, view.getUint32(40, true)), supercompression = view.getUint32(44, true);
    if (width === 0 || height === 0 || width > maxEdge || height > maxEdge)
        fail('size', 'size');
    if (depth !== 0 || layers !== 0 || faceCount !== faces)
        throw new Ktx2ContainerError('shape', 'shape', { depth, layers, faces: faceCount });
    if (faces === 6 && width !== height)
        fail('cube-not-square', 'cube faces are not square');
    if (levelCount > maxLevels || 80 + levelCount * 24 > bytes.byteLength)
        fail('level-index', 'level index');
    if (levelCount > 1 + Math.floor(Math.log2(Math.max(width, height))))
        fail('level-count', 'level count exceeds mip chain');
    const levels = [], unpackedSizes = [];
    for (let level = 0; level < levelCount; level++) {
        const base = 80 + level * 24;
        // Offsets are 64-bit; files this reader accepts fit comfortably in the low 53 bits.
        const offset = Number(view.getBigUint64(base, true)), length = Number(view.getBigUint64(base + 8, true));
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || length > bytes.byteLength - offset)
            fail('level-range', 'level range');
        levels.push(bytes.subarray(offset, offset + length));
        unpackedSizes.push(Number(view.getBigUint64(base + 16, true)));
    }
    const dataFormat = descriptor
        ? readDataFormat(bytes, view, view.getUint32(48, true), view.getUint32(52, true))
        : undefined;
    return { vkFormat, typeSize, width, height, faces, levelCount, supercompression, levels, unpackedSizes, dataFormat };
}
/** The largest file a 2D page is read from: the manifest's limit for an image. */
export const KTX2_PAGE_MAX_BYTES_2D = 8388608;
/**
 * Checks that a file is a 2D page as the Egret content build writes it: one UASTC LDR 4 x 4 image of the Basis
 * Universal payload (vkFormat 0), sRGB, one level, no layers, depth or faces, stored as it is or in Zstandard, within
 * the 2D image limits, and colours premultiplied by alpha when it stores alpha. Nothing is guessed: a file that
 * differs in any of these is refused with reason `profile`. The sides may be any size: the blocks cover the picture
 * rounded up to whole blocks, and those rounded sides must fit `maxPixels` too, as a compressed image holds them.
 * The returned size is the picture's own.
 */
export function readKtx2Page2D(bytes, maxEdge, maxPixels) {
    if (bytes.byteLength > KTX2_PAGE_MAX_BYTES_2D)
        fail('profile', 'file is larger than 8 MiB');
    const container = readKtx2Container(bytes, 1, maxEdge, 1);
    const { width, height, dataFormat } = container;
    // Each UASTC block covers 16 pixels and occupies 16 bytes before supercompression.
    const blockBytes = Math.ceil(width / 4) * Math.ceil(height / 4) * 16;
    if (width * height > maxPixels || blockBytes > maxPixels)
        fail('size', 'size');
    if (container.vkFormat !== 0 || container.typeSize !== 1)
        fail('profile', 'not a Basis Universal payload (vkFormat ' + container.vkFormat + ')');
    if (container.supercompression !== 0 && container.supercompression !== 2)
        fail('profile', 'supercompression ' + container.supercompression + ' is not none or Zstandard');
    if (container.levelCount !== 1)
        fail('profile', 'more than one level');
    if (dataFormat === undefined)
        fail('descriptor', 'no data format descriptor');
    if (dataFormat.colorModel !== KTX2_COLOR_MODEL_UASTC)
        fail('profile', 'colour model ' + dataFormat.colorModel + ' is not UASTC');
    if (dataFormat.transferFunction !== KTX2_TRANSFER_SRGB)
        fail('profile', 'colours are not sRGB');
    if (!dataFormat.block4x4)
        fail('profile', 'UASTC texel blocks must be 4 x 4');
    // The one-level 2D profile places image data after the index and the descriptor.
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const descriptorStart = header.getUint32(48, true);
    const descriptorEnd = descriptorStart + header.getUint32(52, true);
    if (descriptorStart < 104 || container.levels[0].byteOffset - bytes.byteOffset < descriptorEnd)
        fail('profile', 'overlapping UASTC metadata');
    const storedBytes = container.levels[0].byteLength;
    if (container.unpackedSizes[0] !== blockBytes)
        fail('profile', 'wrong uncompressed UASTC level length');
    // Zstandard may change the stored length in either direction. The shared reader already checked the file range.
    if (storedBytes === 0 || (container.supercompression === 0 && storedBytes !== blockBytes))
        fail('profile', 'wrong stored UASTC level length');
    const channel = dataFormat.firstChannel;
    if (channel !== 0 && channel !== 3)
        fail('profile', 'channels are not RGB or RGBA');
    const hasAlpha = channel === 3;
    if (hasAlpha && (dataFormat.flags & KTX2_FLAG_ALPHA_PREMULTIPLIED) === 0)
        fail('profile', 'colours with alpha are not premultiplied');
    return { width, height, hasAlpha, supercompression: container.supercompression };
}
