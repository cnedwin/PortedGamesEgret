// SPDX-License-Identifier: Apache-2.0
// KTX2 pictures as textures, for the loaders of the browser entries: the kit's image decoder and provider, the browser
// game and the manifest content loader. A KTX2 picture is known by its first 12 bytes. The module that transcodes it
// is loaded the first time one comes, so a page that meets none does not load it.
import { createTexture, EgretError } from '@egret/runtime';
export { isKtx2File } from '../../rendering/ktx2Container.js';
let loaded;
/** The module that transcodes, loaded once; a failed load is tried again by the next picture. */
function ktx2Module() {
    loaded ??= import('./BrowserKtx2.js').catch((cause) => {
        loaded = undefined;
        throw new EgretError('KTX2_TRANSCODE_FAILED', { cause });
    });
    return loaded;
}
function refused(why, cause) {
    return new EgretError('KTX2_INVALID', {
        cause: new TypeError('ktx2 ' + why, cause === undefined ? undefined : { cause })
    });
}
function field(value, key) {
    try {
        return value[key];
    }
    catch (cause) {
        throw refused(key + ' could not be read', cause);
    }
}
function transcoderOf(value) {
    if ((typeof value !== 'object' || value === null) && typeof value !== 'function')
        return undefined;
    return typeof field(value, 'transcode') === 'function' ? value : undefined;
}
/**
 * The `ktx2` option of a loader of textures, checked when the loader takes it: a transcoder, and a list of block
 * formats or a function that gives one. An option of another shape is refused with `KTX2_INVALID`, its cause saying
 * what is wrong. The list is read, or the function called, as each picture is decoded.
 */
export function readKtx2TextureOptions(value) {
    if (value === undefined)
        return undefined;
    if (typeof value !== 'object' || value === null)
        throw refused('is { transcoder, formats }');
    const transcoder = transcoderOf(field(value, 'transcoder')), formats = field(value, 'formats');
    if (transcoder === undefined)
        throw refused('transcoder is not a KTX2 transcoder: it has no transcode function');
    if (!Array.isArray(formats) && typeof formats !== 'function')
        throw refused('formats is a list of block formats or a function that gives one');
    return Object.freeze({ transcoder, formats: formats });
}
/**
 * The `ktx2` option of a browser game, checked when the game is made: `{ transcoder }`, or `{ transcoderUrl, wasmUrl,
 * workers }` with two addresses and 1 to 4 workers, never both. What it holds is copied; an option of another shape
 * throws a TypeError that says what is wrong, for the game to refuse it with its own code.
 */
export function readBrowserKtx2Options(value) {
    if (value === undefined)
        return undefined;
    const shape = 'ktx2 is { transcoder } or { transcoderUrl, wasmUrl, workers }';
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        throw new TypeError(shape);
    const option = value;
    const lent = option.transcoder, transcoderUrl = option.transcoderUrl, wasmUrl = option.wasmUrl, workers = option.workers;
    if (lent !== undefined) {
        if (transcoderUrl !== undefined || wasmUrl !== undefined || workers !== undefined)
            throw new TypeError(shape);
        let transcoder;
        try {
            transcoder = transcoderOf(lent);
        }
        catch (cause) {
            throw new TypeError('ktx2.transcoder could not be read', { cause });
        }
        if (transcoder === undefined)
            throw new TypeError('ktx2.transcoder is not a KTX2 transcoder');
        return Object.freeze({ transcoder });
    }
    if (typeof transcoderUrl !== 'string' || transcoderUrl === '' || typeof wasmUrl !== 'string' || wasmUrl === '')
        throw new TypeError(shape);
    if (workers !== undefined &&
        (typeof workers !== 'number' || !Number.isSafeInteger(workers) || workers < 1 || workers > 4))
        throw new TypeError('ktx2.workers is a whole number from 1 to 4');
    return Object.freeze({ transcoderUrl, wasmUrl, ...(workers === undefined ? {} : { workers }) });
}
/** The transcoder of a game for an option `readBrowserKtx2Options` has checked. */
export function createGameKtx2Transcoder(option) {
    if ('transcoder' in option) {
        const lent = Promise.resolve(option.transcoder);
        return Object.freeze({ get: () => lent, close() { } });
    }
    let made, closed = false;
    return Object.freeze({
        get() {
            if (closed)
                return Promise.reject(new EgretError('KTX2_TRANSCODER_CLOSED'));
            if (made === undefined) {
                const making = ktx2Module().then(module => {
                    if (closed)
                        throw new EgretError('KTX2_TRANSCODER_CLOSED');
                    return module.createBasisWorkerTranscoder2D(option);
                });
                made = making;
                // A transcoder that could not be made is asked for again by the next picture.
                making.catch(() => {
                    if (made === making)
                        made = undefined;
                });
            }
            return made;
        },
        close() {
            if (closed)
                return;
            closed = true;
            void made?.then(transcoder => transcoder.close(), () => { });
        }
    });
}
/**
 * A texture of a KTX2 picture, transcoded for the formats `ktx2` gives when the picture is decoded: to blocks of the
 * first of ASTC 4x4, BC7 and ETC2 RGBA8 listed, or to RGBA when the list is empty. Blocks cover the picture with its
 * sides rounded up to multiples of 4; the texture is then the crop of the picture's own size at their top left, so its
 * width, height, hit area and repeat are the picture's. Without `ktx2` the picture is refused with
 * `KTX2_TRANSCODER_REQUIRED`. A signal aborted while the picture is decoded rejects with its reason.
 */
export async function decodeKtx2Texture(bytes, ktx2, signal) {
    if (ktx2 === undefined)
        throw new EgretError('KTX2_TRANSCODER_REQUIRED');
    const { decodeKtx2Image2D } = await ktx2Module();
    let formats;
    try {
        // Read now: a Host lists the formats of the context or device it has at this moment.
        formats = typeof ktx2.formats === 'function' ? ktx2.formats() : ktx2.formats;
    }
    catch (cause) {
        throw refused('formats could not be read', cause);
    }
    const { image, width, height } = await decodeKtx2Image2D(bytes, { transcoder: ktx2.transcoder, formats }, signal);
    return image.width === width && image.height === height
        ? createTexture(image)
        : createTexture(image, { x: 0, y: 0, width, height });
}
