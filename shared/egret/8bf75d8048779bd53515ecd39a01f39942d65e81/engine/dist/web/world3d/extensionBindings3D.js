// SPDX-License-Identifier: Apache-2.0
// The bind group layouts of World3D's WebGPU pipelines, and what a draw with a shader extension binds besides. The
// first four constants are the layouts every scene has always been drawn with; ExtensionBindings3D is made on a
// device when its first extended draw is.
//
// Textures a fragment of an extended draw may read, of the 16 every device allows a stage: the view's four
// (shadow map, sky, scene color, scene depth), the reflection probes, the material's seven and an extension's four.
import { World3DError } from '../../rendering/world3d/core3D.js';
import { customTextureCount3D, isCustomArray3D } from '../../rendering/world3d/Material3D.js';
import { FRAME_EXT_FLOATS_3D } from './frameExt3D.js';
import { EXTENSION_BINDINGS_3D } from './shaderExtensions3D.js';
const VERTEX = 1, FRAGMENT = 2, BOTH = VERTEX | FRAGMENT;
export const FRAME_LAYOUT_ENTRIES_3D = Object.freeze([
    { binding: 0, visibility: BOTH, buffer: {} },
    { binding: 1, visibility: FRAGMENT, texture: { sampleType: 'depth' } },
    { binding: 2, visibility: FRAGMENT, sampler: { type: 'comparison' } },
    { binding: 3, visibility: FRAGMENT, texture: { viewDimension: 'cube' } },
    { binding: 4, visibility: FRAGMENT, sampler: {} },
    { binding: 5, visibility: FRAGMENT, texture: {} },
    { binding: 6, visibility: FRAGMENT, sampler: {} },
    { binding: 7, visibility: FRAGMENT, texture: { sampleType: 'depth' } },
    { binding: 8, visibility: FRAGMENT, buffer: { type: 'read-only-storage' } }
]);
export const DEPTH_FRAME_LAYOUT_ENTRIES_3D = Object.freeze([{ binding: 0, visibility: BOTH, buffer: {} }]);
export const MATERIAL_LAYOUT_ENTRIES_3D = Object.freeze([
    { binding: 0, visibility: BOTH, buffer: {} },
    ...Array.from({ length: 7 }, (_, i) => [
        { binding: 1 + i * 2, visibility: FRAGMENT, texture: {} },
        { binding: 2 + i * 2, visibility: FRAGMENT, sampler: {} }
    ]).flat()
]);
export const DRAW_LAYOUT_ENTRIES_3D = Object.freeze([
    { binding: 0, visibility: VERTEX, buffer: { type: 'read-only-storage' } },
    { binding: 1, visibility: VERTEX, buffer: { type: 'read-only-storage' } }
]);
const FRAME_EXT_ENTRY = { binding: 9, visibility: BOTH, buffer: {} };
export class ExtensionBindings3D {
    /** `frameExt` of the view being drawn. */
    frameExt;
    #device;
    #memory;
    #colorFrame;
    #depthFrame;
    #zeros;
    #black;
    #noProbes;
    #materials = new Map();
    #draws = new Map();
    #layouts = new Map();
    // What the views' extensions give, and a number that goes up when any of it is another object.
    #storage;
    #previous;
    #cubes;
    #serial = 0;
    constructor(device, memory) {
        this.#device = device;
        this.#memory = memory;
        this.#colorFrame = device.createBindGroupLayout({
            label: 'extended frame',
            entries: [
                ...FRAME_LAYOUT_ENTRIES_3D,
                FRAME_EXT_ENTRY,
                { binding: 10, visibility: FRAGMENT, buffer: { type: 'read-only-storage' } },
                { binding: 11, visibility: FRAGMENT, texture: { viewDimension: 'cube-array' } },
                { binding: 12, visibility: VERTEX, buffer: { type: 'read-only-storage' } }
            ]
        });
        this.#depthFrame = device.createBindGroupLayout({
            label: 'extended depth frame',
            entries: [...DEPTH_FRAME_LAYOUT_ENTRIES_3D, FRAME_EXT_ENTRY]
        });
        [this.frameExt, this.#zeros, this.#black] = memory.prepare(() => [
            memory.buffer(device, 'internal', { size: FRAME_EXT_FLOATS_3D * 4, usage: 64 /* UNIFORM */ | 8 /* COPY_DST */ }),
            memory.buffer(device, 'internal', { size: 64, usage: 128 /* STORAGE */ }),
            // New textures hold zeros: black probes.
            memory.texture(device, 'internal', {
                size: [1, 1, 6],
                format: 'rgba8unorm',
                usage: 4 /* TEXTURE_BINDING */ | 2 /* COPY_DST */
            })
        ]);
        this.#noProbes = this.#black.createView({ dimension: 'cube-array' });
        this.#storage = this.#previous = this.#zeros;
        this.#cubes = this.#noProbes;
    }
    /** What a material of this program and these custom textures binds, or undefined for the default entries. */
    material(program, pictures) {
        if (program === undefined && pictures === 0)
            return undefined;
        const key = (program?.uniforms ? 'params ' : '') +
            (program?.textures.map(texture => texture.kind).join(' ') ?? '') +
            (pictures ? ' own' + pictures : '') +
            (program ? '|' + program.key : '');
        let bindings = this.#materials.get(key);
        if (!bindings) {
            const kinds = program?.textures.map(texture => texture.kind) ?? [], entries = [...MATERIAL_LAYOUT_ENTRIES_3D], count = customTextureCount3D(pictures);
            if (kinds.length + count > 4)
                throw new World3DError('WORLD3D_BUDGET', 'a material takes at most 4 textures for its extension and its custom shader together, not ' +
                    (kinds.length + count));
            if (program?.uniforms)
                entries.push({ binding: EXTENSION_BINDINGS_3D.params, visibility: BOTH, buffer: {} });
            kinds.forEach((viewDimension, i) => entries.push({ binding: EXTENSION_BINDINGS_3D.textures + i, visibility: BOTH, texture: { viewDimension } }));
            for (let i = 0; i < count; i++)
                entries.push({
                    binding: EXTENSION_BINDINGS_3D.customTexture0 - i,
                    visibility: BOTH,
                    texture: isCustomArray3D(pictures, i) ? { viewDimension: '2d-array' } : {}
                });
            if (kinds.length > 0)
                entries.push({ binding: EXTENSION_BINDINGS_3D.sampler, visibility: BOTH, sampler: {} });
            if (pictures > 0)
                entries.push({ binding: EXTENSION_BINDINGS_3D.customSampler, visibility: BOTH, sampler: {} });
            entries.sort((a, b) => a.binding - b.binding);
            bindings = { key, layout: this.#device.createBindGroupLayout({ label: key, entries }), program, pictures };
            this.#materials.set(key, bindings);
        }
        return bindings;
    }
    /** Group 3 with this many storage buffers after the bones and the morph targets. */
    draw(buffers) {
        let layout = this.#draws.get(buffers);
        if (!layout) {
            layout = this.#device.createBindGroupLayout({
                label: 'draw with ' + buffers + ' buffers',
                entries: [
                    ...DRAW_LAYOUT_ENTRIES_3D,
                    ...Array.from({ length: buffers }, (_, i) => ({
                        binding: 2 + i,
                        visibility: VERTEX,
                        buffer: { type: 'read-only-storage' }
                    }))
                ]
            });
            this.#draws.set(buffers, layout);
        }
        return layout;
    }
    /** The layout of a pipeline; `shared` are the renderer's default ones, with a wide object where `wide` says so. */
    pipeline(shared, depth, extended, material, buffers, wide = false) {
        const key = (depth ? 'depth' : 'color') +
            (extended ? '+' : '') +
            (wide ? ' wide' : '') +
            '/' +
            (material?.key ?? '') +
            '/' +
            buffers;
        let layout = this.#layouts.get(key);
        if (!layout) {
            layout = this.#device.createPipelineLayout({
                label: key,
                bindGroupLayouts: [
                    extended ? (depth ? this.#depthFrame : this.#colorFrame) : shared.frame,
                    material?.layout ?? shared.material,
                    shared.object,
                    buffers > 0 ? this.draw(buffers) : shared.draw
                ]
            });
            this.#layouts.set(key, layout);
        }
        return layout;
    }
    /** Take what the extensions active in a view give it, and the last frame's data where the view reads that. */
    gather(extensions, previous = this.#zeros) {
        let storage, cubes;
        for (const extension of extensions) {
            const own = extension.storage?.(), ownCubes = extension.cubeArray?.();
            if ((own && storage) || (ownCubes && cubes))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'scene extension "' + extension.key + '" gives a binding another active one gives already');
            storage ??= own;
            cubes ??= ownCubes;
        }
        storage ??= this.#zeros;
        cubes ??= this.#noProbes;
        if (storage === this.#storage && previous === this.#previous && cubes === this.#cubes)
            return;
        this.#storage = storage;
        this.#previous = previous;
        this.#cubes = cubes;
        this.#serial++;
    }
    /** Group 0 for an extended draw of this pass. */
    frame(binding) {
        if (binding.extended && (binding.depth || binding.serial === this.#serial))
            return binding.extended;
        const entries = [...binding.entries, { binding: 9, resource: { buffer: this.frameExt } }];
        if (!binding.depth)
            entries.push({ binding: 10, resource: { buffer: this.#storage } }, { binding: 11, resource: this.#cubes }, { binding: 12, resource: { buffer: this.#previous } });
        binding.serial = this.#serial;
        return (binding.extended = this.#device.createBindGroup({
            layout: binding.depth ? this.#depthFrame : this.#colorFrame,
            entries
        }));
    }
    /** `probeData` and `reflectionProbes` of the view last drawn. */
    get storage() {
        return this.#storage;
    }
    get cubes() {
        return this.#cubes;
    }
    /** Stands in for draw data nobody has. */
    get zeros() {
        return this.#zeros;
    }
    dispose() {
        this.#memory.destroy(this.frameExt);
        this.#memory.destroy(this.#zeros);
        this.#memory.destroy(this.#black);
    }
}
