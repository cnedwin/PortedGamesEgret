// SPDX-License-Identifier: Apache-2.0
// What the frames of a browser game hold of a frame's images: what the last frame drawn held, the frames not drawn
// for holding more images, effects or shapes than a frame may, and the warnings: one before a frame comes to its limit
// of images, and one when a frame is not drawn.
import { EgretError } from '@egret/runtime';
/**
 * What a frame that failed held too much of, or undefined when it failed for another reason. Such a frame is refused
 * before anything of it is drawn: as the stage is captured, or as the Host cuts its shapes and makes room for it. One
 * that holds less can be drawn after it.
 */
export function heldTooMuch(cause) {
    if (!(cause instanceof EgretError))
        return undefined;
    switch (cause.code) {
        // The Engine's own error, around what the Host threw.
        case 'FRAME_RENDER_FAILED':
            return heldTooMuch(cause.cause);
        case 'FRAME_IMAGE_BUDGET':
        case 'FRAME_EFFECT_BUDGET':
        case 'FRAME_SHADER_BUDGET':
        case 'FRAME_BUDGET_EXCEEDED':
            return cause.code;
        // Coordinates that are out of range have this code as well, and those a frame of less would keep.
        case 'WEBGL2_GEOMETRY_RANGE':
            return cause.cause?.reason === 'budget'
                ? 'FRAME_BUDGET_EXCEEDED'
                : undefined;
        // A canvas that is too large by itself, which takes no frame however little it holds, has a code of its own.
        case 'WEBGL2_FRAME_BUDGET':
        case 'WEBGPU_FRAME_BUDGET':
            return 'FRAME_BUDGET_EXCEEDED';
        default:
            return undefined;
    }
}
/**
 * Whether a frame was not drawn because the Host holds as much as it takes until earlier frames finish, or because the
 * device had no memory for it, after which the Host lets textures go. The next frame may be drawn as it is.
 */
export function waitsForRoom(cause) {
    if (!(cause instanceof EgretError))
        return false;
    if (cause.code === 'FRAME_RENDER_FAILED')
        return waitsForRoom(cause.cause);
    return /_(?:BACKPRESSURE|OUT_OF_MEMORY)$/.test(cause.code);
}
/** The usage of a game's frames, telling its warnings to `warn`. */
export function createGameFrameUsage(warn) {
    const FRAME_PAGES = 4096, FRAME_REGIONS = 4096, FRAME_IMAGE_BYTES = 1073741824;
    let usage = Object.freeze({
        pages: 0,
        regions: 0,
        imageBytes: 0,
        limits: Object.freeze({ pages: FRAME_PAGES, regions: FRAME_REGIONS, imageBytes: FRAME_IMAGE_BYTES }),
        refusedFrames: 0
    });
    let nearLimit = false;
    const told = new Set();
    const measure = (frame, preparation) => {
        let bytes = 0;
        for (const page of frame.pages)
            if (page.builtin === undefined)
                bytes += (page.compressedSource ?? page.source).byteLength;
        usage = Object.freeze({
            pages: frame.pages.length,
            regions: frame.regions.length,
            imageBytes: bytes,
            limits: usage.limits,
            refusedFrames: usage.refusedFrames,
            ...(preparation === undefined ? {} : { preparation })
        });
        told.clear();
        // Told when a frame first comes within a fifth of a limit, and again only after it has gone back below seven
        // tenths of every one.
        const share = Math.max(usage.pages / FRAME_PAGES, usage.regions / FRAME_REGIONS, usage.imageBytes / FRAME_IMAGE_BYTES);
        if (!nearLimit && share >= 0.8) {
            nearLimit = true;
            warn({
                code: 'FRAME_IMAGES_NEAR_LIMIT',
                message: 'A frame holds ' +
                    usage.pages +
                    ' of ' +
                    FRAME_PAGES +
                    ' images and ' +
                    usage.regions +
                    ' of ' +
                    FRAME_REGIONS +
                    ' regions, ' +
                    Math.ceil(usage.imageBytes / 1048576) +
                    ' of 1024 MiB. Labels of createAtlasLabel share images.',
                usage
            });
        }
        else if (nearLimit && share < 0.7)
            nearLimit = false;
    };
    return {
        current: () => usage,
        measure,
        refuse(code, cause) {
            usage = Object.freeze({ ...usage, refusedFrames: usage.refusedFrames + 1 });
            if (told.has(code))
                return;
            told.add(code);
            warn({
                code,
                message: 'A frame held more ' +
                    (code === 'FRAME_IMAGE_BUDGET'
                        ? 'images than a frame may (' + FRAME_PAGES + ' images, ' + FRAME_REGIONS + ' regions, 1 GiB)'
                        : code === 'FRAME_EFFECT_BUDGET'
                            ? 'effects than a frame may (32 nodes with a filter, a mask, a blur, a color matrix, a glow or an outline, nested 4 deep)'
                            : code === 'FRAME_SHADER_BUDGET'
                                ? 'custom shaders than a frame may (1,024 combinations of a shader and its extra pictures)'
                                : 'shapes than a frame may, or effects over a larger area (the cause tells which limit it was)') +
                    ', and was not drawn; the last frame stays on the screen until one fits.',
                usage,
                cause
            });
        }
    };
}
