// SPDX-License-Identifier: Apache-2.0
import { requireManifestByteSource } from './resources/ManifestByteSource.js';
import { createManifestPngTextureProvider } from './resources/BrowserTextureProvider.js';
import { EgretError } from '@egret/runtime';
import { createContentLoader } from '@egret/engine/resources';
import { createManifestByteSource } from './resources/ManifestByteSource.js';
import { createManifestKtx2TextureProvider, emptyKtx2TextureStatus } from './resources/ManifestKtx2TextureProvider.js';
import { readKtx2TextureOptions } from './ktx2/ktx2Textures.js';
export { createManifestByteSource } from './resources/ManifestByteSource.js';
/** Source authentication precedes every caller-controlled options read. */
export function createManifestTextureProvider(source, options) {
    const owner = requireManifestByteSource(source);
    let captured = Object.freeze({});
    if (options !== undefined) {
        if (typeof options !== 'object' ||
            options === null ||
            (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null))
            throw new EgretError('WEB_RESOURCE_OPTIONS_INVALID');
        for (const key of Reflect.ownKeys(options)) {
            if (key !== 'ports')
                throw new EgretError('WEB_RESOURCE_OPTIONS_INVALID');
            const property = Object.getOwnPropertyDescriptor(options, key);
            if (!property || !Object.hasOwn(property, 'value') || property.value === undefined)
                throw new EgretError('WEB_RESOURCE_OPTIONS_INVALID');
            captured = Object.freeze({ ports: property.value });
        }
    }
    return createManifestPngTextureProvider(owner, captured);
}
/** The options without `ktx2`, for the byte source to check as it checks its own, and `ktx2` checked. */
function loaderOptions(options) {
    if (typeof options !== 'object' || options === null)
        return { source: options, ktx2: undefined };
    const property = Object.getOwnPropertyDescriptor(options, 'ktx2');
    if (property === undefined)
        return { source: options, ktx2: undefined };
    const prototype = Object.getPrototypeOf(options);
    if (!Object.hasOwn(property, 'value') ||
        property.value === undefined ||
        (prototype !== Object.prototype && prototype !== null))
        throw new EgretError('WEB_RESOURCE_OPTIONS_INVALID');
    const source = Object.create(prototype);
    for (const key of Reflect.ownKeys(options))
        if (key !== 'ktx2')
            Object.defineProperty(source, key, Object.getOwnPropertyDescriptor(options, key));
    return { source, ktx2: readKtx2TextureOptions(property.value) };
}
/**
 * Integrity-checked PNG, KTX2 and UTF-8 transport plus the DOM-free content assembly. KTX2 images, those of the
 * `egret.ktx2-uastc` importer, are transcoded with `options.ktx2`.
 */
export function createManifestContentLoader(engine, manifest, options) {
    const { source: sourceOptions, ktx2 } = loaderOptions(options);
    let source;
    let provider;
    let compressed;
    let loader;
    try {
        loader = createContentLoader(engine, manifest, bindings => {
            // The images of the KTX2 importer; the core has checked each entry's format against its importer. A provider is
            // given the ref of an image's binding.
            const ktx2Ids = new Set(manifest.entries.filter(entry => entry.importer.id === 'egret.ktx2-uastc').map(entry => entry.id));
            const ktx2Refs = new Set(bindings
                .filter(row => row.kind === 'image' && ktx2Ids.has(row.id))
                .map(row => row.binding.ref));
            if (ktx2Refs.size > 0 && ktx2 === undefined)
                throw new EgretError('CONTENT_KTX2_TRANSCODER_REQUIRED');
            source = createManifestByteSource(manifest, bindings.map(row => row.binding), sourceOptions);
            provider = createManifestTextureProvider(source);
            const capturedSource = source, png = provider;
            if (ktx2Refs.size > 0)
                compressed = createManifestKtx2TextureProvider(requireManifestByteSource(source), ktx2);
            const kept = compressed;
            return {
                textures: kept === undefined
                    ? provider
                    : {
                        load(ref, context) {
                            return ktx2Refs.has(ref) ? kept.load(ref, context) : png.load(ref, context);
                        },
                        dispose(texture) {
                            if (kept.issued(texture))
                                kept.dispose(texture);
                            else
                                png.dispose(texture);
                        }
                    },
                metadata: {
                    async load(ref, context) {
                        const bytes = await capturedSource.readBytes(ref, context);
                        if (bytes.byteLength > 4194304)
                            throw new EgretError('CONTENT_METADATA_LIMIT');
                        // Decode verified bytes strictly; schema/relationships remain core authority.
                        return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
                    },
                    dispose() { }
                }
            };
        });
    }
    catch (cause) {
        // Construction has no public owner; close any host work already created.
        void compressed?.close().catch(() => { });
        void provider?.close().catch(() => { });
        void source?.close().catch(() => { });
        throw cause;
    }
    const byteSource = source, textures = provider, ktx2Textures = compressed;
    let closePromise;
    const facade = Object.freeze({
        get isDisposed() {
            if (this !== facade)
                throw new EgretError('CONTENT_LOADER_INVALID');
            return loader.isDisposed;
        },
        load(scope, roots, groupOptions) {
            if (this !== facade)
                throw new EgretError('CONTENT_LOADER_INVALID');
            return loader.load(scope, roots, groupOptions);
        },
        dispose() {
            if (this !== facade)
                throw new EgretError('CONTENT_LOADER_INVALID');
            loader.dispose();
        },
        close() {
            if (this !== facade)
                throw new EgretError('CONTENT_LOADER_INVALID');
            if (closePromise === undefined) {
                // Synchronous revocation precedes native cancellation and settlement.
                loader.dispose();
                closePromise = Promise.all([textures.close(), ktx2Textures?.close(), byteSource.close()]).then(() => { });
            }
            return closePromise;
        },
        getStatus() {
            if (this !== facade)
                throw new EgretError('CONTENT_LOADER_INVALID');
            return Object.freeze({
                source: byteSource.getStatus(),
                provider: textures.getStatus(),
                ktx2: ktx2Textures?.getStatus() ?? emptyKtx2TextureStatus()
            });
        }
    });
    return facade;
}
export { createManifestFontContentLoader } from './resources/ManifestFontContentLoader.js';
