// SPDX-License-Identifier: Apache-2.0
// What the engine's full-screen effects (reflections, exposure, color table, motion blur) share: a pass that keeps
// what it draws with, on top of what the chain hands an effect.
import { FRAME_EXT_OFFSETS_3D } from './frameExt3D.js';
const ENTRIES = {
    uniform: { buffer: {} },
    storage: { buffer: { type: 'read-only-storage' } },
    texture: { texture: {} },
    load: { texture: { sampleType: 'unfilterable-float' } },
    depth: { texture: { sampleType: 'depth' } },
    cube: { texture: { viewDimension: 'cube' } },
    cubes: { texture: { viewDimension: 'cube-array' } },
    sampler: { sampler: {} }
};
const FRAGMENT = 0x2;
/** One full-screen program of an effect. Binding `i` of its shader is of the kind `bindings[i]`. */
export class FxPass3D {
    name;
    label;
    wgsl;
    bindings;
    format;
    #layout;
    constructor(
    /** Tells it from the effect's other programs. */
    name, 
    /** What a measured frame calls it. */
    label, wgsl, bindings, format) {
        this.name = name;
        this.label = label;
        this.wgsl = wgsl;
        this.bindings = bindings;
        this.format = format;
    }
    layout(device) {
        return (this.#layout ??= device.createBindGroupLayout({
            label: 'post/' + this.name,
            entries: this.bindings.map((kind, binding) => ({ binding, visibility: FRAGMENT, ...ENTRIES[kind] }))
        }));
    }
    /** The caller keeps the array of `resources`. A program drawn several times a frame names its groups apart. */
    draw(context, output, width, height, resources, group = this.name) {
        const layout = this.layout(context.device);
        context.fullscreen(this.label, context.pipeline(this.name, this.wgsl, layout, this.format), context.group(group, layout, resources), output, width, height);
    }
    warm(maker) {
        maker.pipeline(this.name, this.wgsl, this.layout(maker.device), this.format);
    }
    /** The device is gone. */
    forget() {
        this.#layout = undefined;
    }
}
/** The cuts every view has drawn already, and of which settings: others start with a count of their own. */
export class SeenCuts3D {
    #views = new WeakMap();
    /** Whether a cut is new to this view; the next call knows it. */
    take(view, settings) {
        const seen = this.#views.get(view), { cuts } = settings;
        if (!seen) {
            this.#views.set(view, { of: settings, cuts });
            return cuts > 0;
        }
        const cut = cuts !== (seen.of === settings ? seen.cuts : 0);
        seen.of = settings;
        seen.cuts = cuts;
        return cut;
    }
    forget(view) {
        this.#views.delete(view);
    }
    clear() {
        this.#views = new WeakMap();
    }
}
/** Where the numbers these effects read sit in the frame's block. */
export const FX_FRAME_3D = Object.freeze({
    viewProjection: FRAME_EXT_OFFSETS_3D.viewProjection,
    previousViewProjection: FRAME_EXT_OFFSETS_3D.previousViewProjection,
    inverseViewProjection: FRAME_EXT_OFFSETS_3D.inverseViewProjection,
    deltaSeconds: FRAME_EXT_OFFSETS_3D.time + 3
});
