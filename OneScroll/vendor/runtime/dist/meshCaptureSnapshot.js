import { isAssetLease, readAssetLeaseValue } from './AssetLease.js';
import { isTexture, readTextureImage, readTextureSnapshot } from './Texture.js';
import { EgretError } from './EgretError.js';
/** Exact lease entitlement precedes Texture brand and live-image authority. */
export function readMeshCaptureImage(slot) {
    if (!isAssetLease(slot.lease))
        throw new EgretError('MESH_LEASE_INVALID');
    const value = readAssetLeaseValue(slot.lease);
    if (!isTexture(value))
        throw new EgretError('MESH_TEXTURE_INVALID');
    return readTextureSnapshot(value);
}
/** The live image of a mesh slot under the exact checks of `readMeshCaptureImage`, without allocating a snapshot record. */
export function readMeshCaptureSource(slot) {
    if (!isAssetLease(slot.lease))
        throw new EgretError('MESH_LEASE_INVALID');
    const value = readAssetLeaseValue(slot.lease);
    if (!isTexture(value))
        throw new EgretError('MESH_TEXTURE_INVALID');
    return readTextureImage(value);
}
