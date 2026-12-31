// SPDX-License-Identifier: Apache-2.0
// Adapters for the two official WebAssembly decoders the engine does not
// reimplement: Google's Draco mesh decoder and the Basis Universal texture
// transcoder. The application loads the decoder module itself (the engine
// ships neither) and passes it here; the result plugs into `decodeDraco` and
// `transcodeKtx2`. The Basis adapter calls the module through the steps 2D
// pages share. Nothing in this file touches the DOM.
import { BASIS_TARGETS, Ktx2TranscodeError, basisFlag, callBasis, transcodeBasisLevels } from '../ktx2Basis.js';
import { World3DError } from './core3D.js';
import { readStoredKtx23D, registerBasisAdapter3D } from './Ktx23D.js';
const call = (object, name, ...args) => {
    const method = object[name];
    if (typeof method !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'decoder module has no ' + name);
    return method.apply(object, args);
};
/**
 * Turn an initialized Draco decoder module into the `decodeDraco` option of
 * the glTF loader. Only triangle meshes are decoded, as the glTF extension
 * requires.
 */
export function createDracoDecoder3D(draco) {
    if (!draco || typeof draco.Decoder !== 'function' || typeof draco._malloc !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'Draco decoder module');
    const types = {
        5120: [Int8Array, draco.DT_INT8],
        5121: [Uint8Array, draco.DT_UINT8],
        5122: [Int16Array, draco.DT_INT16],
        5123: [Uint16Array, draco.DT_UINT16],
        5125: [Uint32Array, draco.DT_UINT32],
        5126: [Float32Array, draco.DT_FLOAT32]
    };
    return request => {
        const decoder = new draco.Decoder(), buffer = new draco.DecoderBuffer(), mesh = new draco.Mesh();
        let pointer = 0;
        try {
            call(buffer, 'Init', request.bytes, request.bytes.byteLength);
            if (call(decoder, 'GetEncodedGeometryType', buffer) !== draco.TRIANGULAR_MESH)
                throw new World3DError('WORLD3D_GLTF_INVALID', 'Draco data is not a triangle mesh');
            const status = call(decoder, 'DecodeBufferToMesh', buffer, mesh);
            if (!call(status, 'ok'))
                throw new World3DError('WORLD3D_GLTF_INVALID', 'Draco decoding failed: ' + String(call(status, 'error_msg')));
            const points = call(mesh, 'num_points'), faces = call(mesh, 'num_faces');
            // The module writes into its own memory; each array is copied out before the memory is released.
            const read = (Type, length, fill) => {
                const bytes = length * Type.BYTES_PER_ELEMENT;
                pointer = draco._malloc(bytes);
                if (fill(bytes, pointer) === false)
                    throw new World3DError('WORLD3D_GLTF_INVALID', 'Draco attribute could not be read');
                const copy = new Type(draco.HEAPU8.buffer, pointer, length).slice();
                draco._free(pointer);
                pointer = 0;
                return copy;
            };
            const attributes = {};
            for (const [semantic, id] of Object.entries(request.attributes)) {
                const attribute = call(decoder, 'GetAttributeByUniqueId', mesh, id), entry = types[request.componentTypes[semantic] ?? 5126];
                if (!attribute || !entry)
                    throw new World3DError('WORLD3D_GLTF_INVALID', 'Draco attribute ' + semantic);
                const components = call(attribute, 'num_components');
                attributes[semantic] = read(entry[0], points * components, (bytes, at) => call(decoder, 'GetAttributeDataArrayForAllPoints', mesh, attribute, entry[1], bytes, at));
            }
            const wide = read(Uint32Array, faces * 3, (bytes, at) => call(decoder, 'GetTrianglesUInt32Array', mesh, bytes, at));
            // Index arrays are handed back in the width the accessor declares.
            const indices = request.indexComponentType === 5123 ? Uint16Array.from(wide) : wide;
            return request.indexComponentType === undefined ? { attributes } : { attributes, indices };
        }
        finally {
            if (pointer)
                draco._free(pointer);
            draco.destroy(mesh);
            draco.destroy(buffer);
            draco.destroy(decoder);
        }
    };
}
/** The colour space the data format descriptor names, read leniently: a file without a readable one is linear. */
function fileColorSpace(file) {
    // The transfer function byte of the data format descriptor says whether colors are sRGB.
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength), descriptor = view.getUint32(48, true);
    return descriptor > 0 && descriptor + 15 <= file.byteLength && file[descriptor + 14] === 2 ? 'srgb' : 'linear';
}
/** A shared step's refusal as the World3D error it always was. */
function world3dError(error) {
    if (!(error instanceof Ktx2TranscodeError))
        return error;
    return new World3DError('WORLD3D_INPUT_INVALID', error.reason === 'module' ? error.message : 'ktx2: ' + error.message);
}
/**
 * Turn an initialized Basis Universal transcoder module into the
 * `transcodeKtx2` option. `supports` reports which compressed formats the
 * device can sample in the texture's colour space (pass
 * `(format, colorSpace) => renderer.supportsCompressedFormat(format, colorSpace)`);
 * the best available one is chosen, with plain RGBA as the fallback. The
 * colour space is the one the loader was asked for, or else the file's own.
 * Only Basis Universal payloads (vkFormat 0) reach the module: a file of a
 * format the reader knows, wrapped in Zstandard or zlib, is read as
 * `parseKtx23D` reads it without a transcoder.
 */
export function createBasisTranscoder3D(basis, supports) {
    if (!basis || typeof basis.KTX2File !== 'function' || typeof supports !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'Basis transcoder module');
    let ready = false;
    return registerBasisAdapter3D(info => {
        if (typeof info.vkFormat === 'number' && info.vkFormat !== 0)
            return readStoredKtx23D(info.file, info.firstLevel);
        if (!ready) {
            basis.initializeBasis();
            ready = true;
        }
        const file = new basis.KTX2File(info.file);
        try {
            if (!callBasis(file, 'isValid'))
                throw new Ktx2TranscodeError('rejected', 'the transcoder rejected the file');
            const alpha = basisFlag(file, 'getHasAlpha'), uastc = basisFlag(file, 'isUASTC');
            // A device may offer a format for linear data only, so the choice below asks for the colour space the
            // texture will be made in.
            const colorSpace = info.colorSpace === 'srgb' || info.colorSpace === 'linear' ? info.colorSpace : fileColorSpace(info.file);
            // High-quality UASTC maps best onto ASTC and BC7; ETC1S is cheapest to turn into ETC.
            const opaqueEtc = 'etc2-rgb8', order = uastc
                ? ['astc-4x4', 'bc7', alpha ? 'etc2-rgba8' : opaqueEtc, alpha ? 'bc3' : 'bc1']
                : [alpha ? 'etc2-rgba8' : opaqueEtc, 'bc7', 'astc-4x4', alpha ? 'bc3' : 'bc1'];
            const format = order.find(candidate => supports(candidate, colorSpace)), target = BASIS_TARGETS[format ?? 'rgba8'];
            if (!callBasis(file, 'startTranscoding'))
                throw new Ktx2TranscodeError('start', 'transcoding could not start');
            // Basis indexes the original container. Keep the file intact and skip work before the selected mip.
            const first = info.firstLevel ?? 0;
            if (!Number.isInteger(first) || first < 0 || first >= info.levelCount)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'ktx2: firstLevel');
            const width = Math.max(1, info.width >> first), height = Math.max(1, info.height >> first);
            const levels = transcodeBasisLevels(file, target, first, format ? info.levelCount : first + 1);
            if (!format)
                return { source: { width, height, data: levels[0] }, colorSpace };
            return { source: { width, height, format, levels }, colorSpace };
        }
        catch (error) {
            throw world3dError(error);
        }
        finally {
            call(file, 'close');
            call(file, 'delete');
        }
    });
}
