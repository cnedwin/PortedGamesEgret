// SPDX-License-Identifier: Apache-2.0
import { EgretError } from '@egret/runtime';
import { createImageData2D } from '@egret/contracts';
import { createVideo } from '@egret/engine/video';
const invalid = () => new EgretError('VIDEO_OPTIONS_INVALID');
/** A list of files: not empty, no more than 16, each an address or an address and a type that are not empty. */
function choices(list) {
    return (Array.isArray(list) &&
        list.length > 0 &&
        list.length <= 16 &&
        list.every(item => typeof item === 'string'
            ? item.length > 0
            : item !== null &&
                typeof item === 'object' &&
                typeof item.src === 'string' &&
                item.src.length > 0 &&
                (item.type === undefined || (typeof item.type === 'string' && item.type.length > 0))));
}
/**
 * A video played by a page's video element and shown as a display object. Each picture the element presents is drawn
 * into a canvas of the size it is shown at, read back, and leased as a texture; a picture not yet changed is not read.
 */
export function createBrowserVideo(options) {
    if (options === null || typeof options !== 'object')
        throw invalid();
    const { assets, src, stream, element: given, loop = false, muted = true, volume = 1, maxWidth = 1280, crossOrigin } = options;
    const kinds = [src, stream, given].filter(value => value !== undefined).length;
    if (kinds !== 1 ||
        (src !== undefined && !(typeof src === 'string' ? src.length > 0 : choices(src))) ||
        (stream !== undefined && (typeof MediaStream === 'undefined' || !(stream instanceof MediaStream))) ||
        (given !== undefined && !(given instanceof HTMLVideoElement)) ||
        typeof loop !== 'boolean' ||
        typeof muted !== 'boolean' ||
        typeof volume !== 'number' ||
        !(volume >= 0 && volume <= 1) ||
        !Number.isSafeInteger(maxWidth) ||
        maxWidth < 1 ||
        maxWidth > 4096 ||
        (crossOrigin !== undefined && crossOrigin !== 'anonymous' && crossOrigin !== 'use-credentials'))
        throw invalid();
    const element = given ?? document.createElement('video');
    element.playsInline = true;
    element.preload = 'auto';
    element.loop = loop;
    element.muted = muted;
    element.volume = volume;
    if (crossOrigin !== undefined)
        element.crossOrigin = crossOrigin;
    let state = 'loading', fresh = false, frameTime = NaN, callback, closed = false;
    const surface = document.createElement('canvas'), context = surface.getContext('2d', { willReadFrequently: true });
    if (context === null)
        throw new EgretError('VIDEO_UNAVAILABLE');
    /** Where the element presents a new picture: each presented frame where the browser says so, otherwise each change of time. */
    const presented = typeof element.requestVideoFrameCallback === 'function';
    const watchFrames = () => {
        if (closed || !presented)
            return;
        callback = element.requestVideoFrameCallback((_now, metadata) => {
            fresh = true;
            frameTime = metadata.mediaTime;
            watchFrames();
        });
    };
    const size = () => {
        const w = element.videoWidth, h = element.videoHeight;
        if (w === 0 || h === 0)
            return { width: 0, height: 0 };
        const scale = Math.min(1, maxWidth / w);
        return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
    };
    const events = [
        [
            'loadeddata',
            () => {
                if (state === 'loading')
                    state = element.paused ? 'ready' : 'playing';
                fresh = true;
                frameTime = element.currentTime;
            }
        ],
        [
            'playing',
            () => {
                state = 'playing';
            }
        ],
        [
            'pause',
            () => {
                if (state !== 'ended' && state !== 'failed')
                    state = 'paused';
            }
        ],
        [
            'ended',
            () => {
                state = 'ended';
            }
        ],
        [
            'error',
            () => {
                state = 'failed';
            }
        ],
        [
            'seeked',
            () => {
                fresh = true;
                frameTime = element.currentTime;
            }
        ],
        [
            'timeupdate',
            () => {
                if (!presented) {
                    fresh = true;
                    frameTime = element.currentTime;
                }
            }
        ]
    ];
    for (const [name, listener] of events)
        element.addEventListener(name, listener);
    // A list of files becomes <source> children. One that cannot be loaded or played is told to its own child and
    // never to the element: when none is left the element only waits for another child, tells nothing, and leaves a
    // play asked of it unanswered for good. So the children are listened to, and the end of the list is told here.
    const children = [], unanswered = new Set();
    let exhausted = false;
    const nothingToPlay = () => new DOMException('None of the files of the video could be played.', 'NotSupportedError');
    const childFailed = (event) => {
        // A browser may stop telling before the last child: after a file that failed to load it passes over children
        // whose type it cannot play. The element waiting for a source, or the last child failing, ends the list.
        if (closed ||
            !(element.networkState === element.NETWORK_NO_SOURCE || event.currentTarget === children[children.length - 1]))
            return;
        exhausted = true;
        state = 'failed';
        for (const refuse of [...unanswered])
            refuse(nothingToPlay());
    };
    if (typeof src === 'string')
        element.src = src;
    else if (src !== undefined)
        for (const item of src) {
            const child = document.createElement('source');
            if (typeof item === 'string')
                child.src = item;
            else {
                child.src = item.src;
                if (item.type !== undefined)
                    child.type = item.type;
            }
            child.addEventListener('error', childFailed);
            children.push(child);
            element.appendChild(child);
        }
    else if (stream !== undefined)
        element.srcObject = stream;
    if (element.readyState >= 2) {
        state = element.paused ? 'ready' : 'playing';
        fresh = true;
        frameTime = element.currentTime;
    }
    watchFrames();
    const source = {
        get state() {
            return state;
        },
        get width() {
            return size().width;
        },
        get height() {
            return size().height;
        },
        get duration() {
            return element.duration;
        },
        get currentTime() {
            return element.currentTime;
        },
        get loop() {
            return element.loop;
        },
        set loop(value) {
            element.loop = value;
        },
        get muted() {
            return element.muted;
        },
        set muted(value) {
            element.muted = value;
        },
        get volume() {
            return element.volume;
        },
        set volume(value) {
            element.volume = value;
        },
        readFrame() {
            if (!fresh || element.readyState < 2)
                return undefined;
            const { width, height } = size();
            if (width === 0)
                return undefined;
            fresh = false;
            if (surface.width !== width || surface.height !== height) {
                surface.width = width;
                surface.height = height;
            }
            context.drawImage(element, 0, 0, width, height);
            const data = context.getImageData(0, 0, width, height).data;
            return {
                image: createImageData2D({
                    width,
                    height,
                    pixels: new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
                }),
                time: frameTime
            };
        },
        async play() {
            if (state === 'ended')
                state = 'paused';
            // Nothing of the list can be played and the element still waits for a file: it would never answer.
            if (exhausted && element.networkState === element.NETWORK_NO_SOURCE)
                throw nothingToPlay();
            await new Promise((resolve, reject) => {
                // Answered by the element, or by the end of the list where the element says nothing; the first one counts.
                const refuse = (cause) => {
                    unanswered.delete(refuse);
                    reject(cause);
                };
                unanswered.add(refuse);
                Promise.resolve(element.play()).then(() => {
                    unanswered.delete(refuse);
                    resolve();
                }, refuse);
            });
        },
        pause() {
            element.pause();
        },
        seek(seconds) {
            if (state === 'ended')
                state = 'paused';
            element.currentTime = seconds;
        },
        dispose() {
            closed = true;
            if (callback !== undefined && typeof element.cancelVideoFrameCallback === 'function')
                element.cancelVideoFrameCallback(callback);
            for (const [name, listener] of events)
                element.removeEventListener(name, listener);
            for (const child of children)
                child.removeEventListener('error', childFailed);
            element.pause();
            // A page's own element is left as it was given; one made here lets go of what it was playing.
            if (given === undefined) {
                element.removeAttribute('src');
                element.replaceChildren();
                element.srcObject = null;
                element.load();
            }
            surface.width = 0;
            surface.height = 0;
        }
    };
    const video = createVideo({ assets, source });
    return Object.freeze(Object.create(video, { element: { value: element, enumerable: true } }));
}
