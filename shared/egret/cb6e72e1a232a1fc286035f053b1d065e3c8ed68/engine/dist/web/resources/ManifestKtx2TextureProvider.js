// SPDX-License-Identifier: Apache-2.0
// The KTX2 images of a manifest. Their bytes come through the manifest's byte source, which checks each file's length
// and SHA-256 within the source's deadline, and they are transcoded under the source's two decode permits, which the
// PNG images share, with the transcoder the content loader was lent. A job the source cancels withdraws a transcode
// that has not started; the result of one that has is dropped. The module that transcodes is loaded the first time a
// KTX2 image is.
import { EgretError } from '@egret/runtime';
import { decodeKtx2Texture } from '../ktx2/ktx2Textures.js';
const zero = () => ({
    jobs: 0,
    encodedCreditBytes: 0,
    ownedEncodedBytes: 0,
    blobLogicalBytes: 0,
    activeDecodes: 0,
    bitmapLogicalBytes: 0,
    rasterLogicalBytes: 0,
    readbackCpuBytes: 0,
    materializedCpuBytes: 0,
    quarantinedJobs: 0,
    unknownNativeObjects: 0
});
/** The status of no KTX2 images: what a content loader without them reports. */
export function emptyKtx2TextureStatus() {
    return Object.freeze({ current: Object.freeze(zero()), highWater: Object.freeze(zero()), saturated: false });
}
/**
 * Loads the KTX2 images of the source `owner` serves. The status counts as the PNG provider's does: jobs, the verified
 * bytes they hold (`encodedCreditBytes` and `ownedEncodedBytes`), the transcodes running (`activeDecodes`) and the
 * bytes of transcoded images not yet given (`materializedCpuBytes`).
 */
export function createManifestKtx2TextureProvider(owner, ktx2) {
    const runs = new Map(), given = new WeakSet(), highWater = zero();
    let closed = false, closing, settle;
    const closedError = () => new EgretError('WEB_RESOURCE_SOURCE_CLOSED', { cause: new TypeError('The KTX2 texture provider is closed') });
    function current() {
        const counters = zero();
        counters.jobs = runs.size;
        for (const run of runs.values()) {
            counters.encodedCreditBytes += run.bytes;
            counters.ownedEncodedBytes += run.bytes;
            if (run.decoding)
                counters.activeDecodes++;
            counters.materializedCpuBytes += run.materialized;
        }
        return counters;
    }
    function sample() {
        const now = current();
        for (const key of Object.keys(now))
            if (now[key] > highWater[key])
                highWater[key] = now[key];
    }
    function settled() {
        if (closed && runs.size === 0)
            settle?.();
    }
    async function transcode(token, run) {
        const bytes = await owner.readActual(token);
        run.bytes = bytes.byteLength;
        sample();
        await owner.decode(token);
        run.decoding = true;
        sample();
        try {
            const texture = await decodeKtx2Texture(bytes, ktx2, token.context.signal);
            const image = texture.compressedImageData ?? texture.imageData;
            run.materialized = image.byteLength;
            sample();
            return texture;
        }
        finally {
            run.decoding = false;
            owner.decoded(token);
            sample();
        }
    }
    const provider = Object.freeze({
        load(ref, context) {
            if (closed)
                return Promise.reject(closedError());
            let token;
            try {
                token = owner.begin(ref, context);
            }
            catch (cause) {
                return Promise.reject(cause);
            }
            const run = { bytes: 0, decoding: false, materialized: 0 };
            runs.set(token, run);
            sample();
            const done = () => {
                runs.delete(token);
                owner.finish(token);
                sample();
                settled();
            };
            void transcode(token, run)
                .then(texture => {
                // A job cancelled while its picture was transcoded takes no texture: it is disposed here, and was never
                // given.
                if (owner.publish(token, texture))
                    given.add(texture);
                else
                    texture.dispose();
            }, cause => owner.reject(token, cause))
                .then(done, done);
            return owner.publication(token);
        },
        issued(texture) {
            return given.has(texture);
        },
        dispose(texture) {
            if (!given.delete(texture))
                throw new EgretError('KTX2_INVALID', { cause: new TypeError('ktx2 texture was not given by this provider') });
            texture.dispose();
        },
        close() {
            if (closing === undefined) {
                closed = true;
                closing = new Promise(resolve => {
                    settle = resolve;
                });
                for (const token of runs.keys())
                    owner.cancel(token, closedError());
                settled();
            }
            return closing;
        },
        getStatus() {
            return Object.freeze({
                current: Object.freeze(current()),
                highWater: Object.freeze({ ...highWater }),
                saturated: false
            });
        }
    });
    return provider;
}
