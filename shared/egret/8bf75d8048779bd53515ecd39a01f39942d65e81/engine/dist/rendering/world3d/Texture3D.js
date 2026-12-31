// SPDX-License-Identifier: Apache-2.0
// CPU-side texture descriptions. The pixel source is either owned RGBA bytes
// or an opaque host image (ImageBitmap, canvas, video) that only a backend
// interprets, which keeps this module DOM-free.
import { Resource3D, World3DError, requireCount3D } from './core3D.js';
import { cubeFaceDirection3D } from './cubeFace3D.js';
/** The largest texture edge and size. */
export const TEXTURE3D_LIMITS = Object.freeze({ maxEdge: 8192, maxBytes: 268435456 });
const originalBlockBytes = {
    'bc1': 8,
    'bc3': 16,
    'bc7': 16,
    'etc2-rgb8': 8,
    'etc2-rgba8': 16,
    'astc-4x4': 16
};
/** Bytes per 4x4 block for all eight formats, including BC5 and unsigned BC6H. */
export const BLOCK_BYTES_3D = Object.freeze({
    ...originalBlockBytes,
    bc5: 16,
    bc6h: 16
});
/**
 * Bytes per 4x4 block for the six original formats. Use BLOCK_BYTES_3D for all eight.
 * Keep the original key set for typed copies, enumeration and exhaustive lookups.
 */
export const COMPRESSED_BLOCK_BYTES_3D = Object.freeze(Object.defineProperties(originalBlockBytes, {
    bc5: { value: BLOCK_BYTES_3D.bc5 },
    bc6h: { value: BLOCK_BYTES_3D.bc6h }
}));
/** Whether a value holds half-float pixels. */
export function isHalfFloatPixels3D(source) {
    return typeof source === 'object' && source !== null && source.data instanceof Uint16Array;
}
/** Whether a source stores numbers no sRGB texture format holds, so that its texture is always linear. */
export function linearOnlySource3D(source) {
    return isHalfFloatPixels3D(source) || (isBlockPixels3D(source) && linearOnlyFormat3D(source.format));
}
/** Whether a block format has no sRGB variant. */
export function linearOnlyFormat3D(format) {
    return format === 'bc5' || format === 'bc6h';
}
/** Every level of half-float pixels, largest first. */
export function halfFloatLevels3D(source) {
    return source.mips ? [source.data, ...source.mips] : [source.data];
}
/** Whether the value holds a block chain in one of the six original formats. */
export function isCompressedPixels3D(source) {
    return isBlockPixels3D(source) && !linearOnlyFormat3D(source.format);
}
/** Whether a value has the shape of a block chain, including BC5 and BC6H. */
export function isBlockPixels3D(source) {
    return (typeof source === 'object' &&
        source !== null &&
        'levels' in source &&
        Array.isArray(source.levels) &&
        'format' in source &&
        typeof source.format === 'string' &&
        Object.prototype.hasOwnProperty.call(BLOCK_BYTES_3D, source.format));
}
/** Whether a value holds plain pixels. */
export function isTexturePixels3D(source) {
    return typeof source === 'object' && source !== null && source.data instanceof Uint8Array;
}
/**
 * How a renderer lays out a block-compressed chain whose size and level count are valid. With `wholeBlocks`, as WebGPU
 * requires of block formats, the texture's base is rounded up to whole blocks, its levels halve that base, and each
 * level is uploaded as the blocks the chain stores for it, counted from the level's own size; where rounding gives a
 * small level one block more than the chain stores, as for an 18-texel edge at its 5-texel level, that block is not
 * written. Without it, as WebGL2 takes them, the texture and every upload keep the chain's own sizes.
 */
export function compressedChainLayout3D(source, wholeBlocks) {
    const block = BLOCK_BYTES_3D[source.format];
    const width = wholeBlocks ? Math.ceil(source.width / 4) * 4 : source.width, height = wholeBlocks ? Math.ceil(source.height / 4) * 4 : source.height;
    const levels = [];
    for (let level = 0; level < source.levels.length; level++) {
        const own = [Math.max(1, source.width >> level), Math.max(1, source.height >> level)];
        const columns = Math.ceil(own[0] / 4), rows = Math.ceil(own[1] / 4);
        levels.push({
            width: own[0],
            height: own[1],
            allocatedWidth: Math.max(1, width >> level),
            allocatedHeight: Math.max(1, height >> level),
            uploadWidth: wholeBlocks ? columns * 4 : own[0],
            uploadHeight: wholeBlocks ? rows * 4 : own[1],
            byteLength: columns * rows * block,
            bytesPerRow: columns * block,
            rows
        });
    }
    return { width, height, levels, contentScale: [source.width / width, source.height / height] };
}
/** Refuse a source no renderer could upload. */
export function checkSource(source) {
    if (typeof source !== 'object' || source === null)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'texture source');
    if ('levels' in source && Array.isArray(source.levels) && 'format' in source && typeof source.format === 'string') {
        if (!isBlockPixels3D(source))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'compressed format');
        const width = requireCount3D(source.width, 'texture width', TEXTURE3D_LIMITS.maxEdge), height = requireCount3D(source.height, 'texture height', TEXTURE3D_LIMITS.maxEdge);
        // A chain ends at its 1x1 level: a texture has no level past it on any device.
        if (width === 0 ||
            height === 0 ||
            source.levels.length === 0 ||
            source.levels.length > 1 + Math.floor(Math.log2(Math.max(width, height))))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'compressed levels');
        // Every level stores whole 4x4 blocks, so a level of 2x2 or 1x1 texels still holds one block.
        const layout = compressedChainLayout3D(source, false);
        source.levels.forEach((level, index) => {
            if (!(level instanceof Uint8Array) || level.byteLength !== layout.levels[index].byteLength)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'compressed level size');
        });
        return;
    }
    if (isHalfFloatPixels3D(source)) {
        const width = requireCount3D(source.width, 'texture width', TEXTURE3D_LIMITS.maxEdge), height = requireCount3D(source.height, 'texture height', TEXTURE3D_LIMITS.maxEdge);
        const levels = halfFloatLevels3D(source);
        if (width === 0 ||
            height === 0 ||
            levels.length > 1 + Math.floor(Math.log2(Math.max(width, height))) ||
            levels.some((level, i) => !(level instanceof Uint16Array) || level.length !== Math.max(1, width >> i) * Math.max(1, height >> i) * 4))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'half-float texture pixels');
        return;
    }
    if (!isTexturePixels3D(source))
        return;
    const width = requireCount3D(source.width, 'texture width', TEXTURE3D_LIMITS.maxEdge);
    const height = requireCount3D(source.height, 'texture height', TEXTURE3D_LIMITS.maxEdge);
    if (width === 0 || height === 0 || source.data.byteLength !== width * height * 4)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'texture pixels');
}
/** The colour space of a texture made from `source`: linear for a source that holds nothing else. */
function sourceColorSpace(source, asked) {
    if (!linearOnlySource3D(source))
        return asked;
    if (asked === 'srgb')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'a ' +
            (isBlockPixels3D(source) ? source.format : 'half-float') +
            " texture holds linear data only: leave colorSpace out or give 'linear'");
    return 'linear';
}
/** What every kind of texture has. */
export class TextureBase3D extends Resource3D {
    wrapS;
    wrapT;
    magFilter;
    minFilter;
    /** Generate a full mip chain and sample it trilinearly. */
    mipmaps;
    /** Color textures are 'srgb'; data textures (normal, roughness, occlusion) are 'linear'. */
    colorSpace;
    /**
     * Flip rows at upload so V = 0 addresses the bottom row. glTF textures keep this false.
     * WebGL ignores the flag for ImageBitmap sources: decode those with `imageOrientation: 'flipY'`
     * instead, as loadTexture3D does.
     */
    flipY;
    anisotropy;
    /**
     * Texture coordinate set used when this texture is a material's occlusion
     * or emissive map: 0 reads `uv`, 1 reads `uv1`, the usual home of baked
     * lighting. Other map slots always use `uv`.
     */
    channel;
    constructor(options) {
        super();
        if (options.channel !== undefined && options.channel !== 0 && options.channel !== 1)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'texture channel');
        this.channel = options.channel ?? 0;
        this.name = options.name ?? '';
        this.wrapS = options.wrapS ?? 'repeat';
        this.wrapT = options.wrapT ?? 'repeat';
        this.magFilter = options.magFilter ?? 'linear';
        this.minFilter = options.minFilter ?? 'linear';
        this.mipmaps = options.mipmaps ?? true;
        this.colorSpace = options.colorSpace ?? 'srgb';
        this.flipY = options.flipY ?? false;
        this.anisotropy = options.anisotropy ?? 1;
    }
}
/** A texture for 3D materials; set its source to change its picture. */
export class Texture3D extends TextureBase3D {
    #source;
    /** UV transform applied as: uv' = rotate(uv * repeat) + offset. */
    offset = new Float32Array([0, 0]);
    repeat = new Float32Array([1, 1]);
    rotation = 0;
    constructor(source, options = {}) {
        super(options);
        checkSource(source);
        this.colorSpace = sourceColorSpace(source, options.colorSpace) ?? this.colorSpace;
        this.#source = source;
    }
    get source() {
        return this.#source;
    }
    /** Replace the pixel source and schedule a backend upload. */
    setSource(source) {
        this.assertLive();
        checkSource(source);
        if (linearOnlySource3D(source))
            sourceColorSpace(source, this.colorSpace);
        this.#source = source;
        this.touch();
    }
    /** True when offset, repeat or rotation differ from the identity transform. */
    get hasTransform() {
        return (this.offset[0] !== 0 ||
            this.offset[1] !== 0 ||
            this.repeat[0] !== 1 ||
            this.repeat[1] !== 1 ||
            this.rotation !== 0);
    }
}
/** Six square faces in +X, -X, +Y, -Y, +Z, -Z order. */
export class CubeTexture3D extends TextureBase3D {
    faces;
    constructor(faces, options = {}) {
        super({ wrapS: 'clamp', wrapT: 'clamp', ...options });
        if (!Array.isArray(faces) || faces.length !== 6)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'cube faces');
        for (const face of faces) {
            checkSource(face);
            this.colorSpace = sourceColorSpace(face, options.colorSpace) ?? this.colorSpace;
        }
        this.faces = Object.freeze([...faces]);
    }
}
/** Single-color 1x1 texture, useful as a placeholder or constant map. */
export function createSolidTexture3D(r, g, b, a = 255, options = {}) {
    return new Texture3D({ width: 1, height: 1, data: new Uint8Array([r, g, b, a]) }, { mipmaps: false, ...options });
}
/**
 * Off-screen color target. Render a scene into it, then use `texture` as any
 * material map. A backend owns the pixels; the CPU side only carries the size.
 */
export class RenderTarget3D extends Resource3D {
    #width;
    #height;
    depth;
    format;
    depthTexture;
    /** Sampled view of the color attachment; its source is this target. */
    texture;
    constructor(width, height, options = {}) {
        super();
        this.name = options.name ?? '';
        this.#width = requireCount3D(width, 'target width', TEXTURE3D_LIMITS.maxEdge);
        this.#height = requireCount3D(height, 'target height', TEXTURE3D_LIMITS.maxEdge);
        if (this.#width === 0 || this.#height === 0)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'target size');
        this.depth = options.depth ?? true;
        if (options.format !== undefined && options.format !== 'rgba8' && options.format !== 'rgba16f')
            throw new World3DError('WORLD3D_INPUT_INVALID', 'target format');
        this.format = options.format ?? 'rgba8';
        this.depthTexture = this.depth && (options.depthTexture ?? false);
        this.texture = new Texture3D(this, {
            mipmaps: false,
            wrapS: options.wrapS ?? 'clamp',
            wrapT: options.wrapT ?? 'clamp',
            magFilter: options.magFilter ?? 'linear',
            minFilter: options.minFilter ?? 'linear',
            colorSpace: this.format === 'rgba16f' ? 'linear' : 'srgb'
        });
    }
    get width() {
        return this.#width;
    }
    get height() {
        return this.#height;
    }
    /** Reallocate the attachments at a new size; previous contents are discarded. */
    setSize(width, height) {
        this.assertLive();
        const w = requireCount3D(width, 'target width', TEXTURE3D_LIMITS.maxEdge), h = requireCount3D(height, 'target height', TEXTURE3D_LIMITS.maxEdge);
        if (w === 0 || h === 0)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'target size');
        if (w === this.#width && h === this.#height)
            return;
        this.#width = w;
        this.#height = h;
        this.touch();
    }
    dispose() {
        try {
            this.texture.dispose();
        }
        finally {
            super.dispose();
        }
    }
}
/**
 * Procedural sky cube: a vertical gradient from `ground` through `horizon` to
 * `zenith`, in sRGB. Useful as a background and a soft light probe.
 *
 * Colours are bytes, 0 to 255. Colours whose nine numbers are all from 0 to 1,
 * as the other colours of the 3D world are written, are read as fractions of
 * 255: `[0.4, 0.6, 1]` is the same sky as `[102, 153, 255]`. (Given as
 * fractions before this, a sky was nearly black.)
 */
export function createGradientCubeTexture3D(zenith, horizon, ground, size = 32) {
    const edge = requireCount3D(size, 'cube size', 1024);
    if (edge < 2)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'cube size');
    const all = [...zenith, ...horizon, ...ground];
    if (all.length !== 9 || !all.every(v => typeof v === 'number' && v >= 0 && v <= 255))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'sky colour');
    if (all.every(v => v <= 1)) {
        const bytes = (c) => c.map(v => v * 255);
        zenith = bytes(zenith);
        horizon = bytes(horizon);
        ground = bytes(ground);
    }
    const direction = [0, 0, 0];
    const faces = [];
    for (let face = 0; face < 6; face++) {
        const data = new Uint8Array(edge * edge * 4);
        for (let y = 0; y < edge; y++) {
            for (let x = 0; x < edge; x++) {
                // Texel center on the cube surface, following the OpenGL cube-map face layout.
                const s = ((x + 0.5) / edge) * 2 - 1, t = ((y + 0.5) / edge) * 2 - 1;
                cubeFaceDirection3D(face, s, t, direction);
                const [dx, dy, dz] = direction;
                const up = dy / Math.hypot(dx, dy, dz), from = up >= 0 ? horizon : ground, to = up >= 0 ? zenith : ground;
                const k = up >= 0 ? Math.pow(up, 0.6) : Math.min(1, -up * 4), o = (y * edge + x) * 4;
                const base = up >= 0 ? from : horizon;
                for (let c = 0; c < 3; c++)
                    data[o + c] = Math.round(base[c] + (to[c] - base[c]) * k);
                data[o + 3] = 255;
            }
        }
        faces.push({ width: edge, height: edge, data });
    }
    return new CubeTexture3D(faces, { mipmaps: true });
}
