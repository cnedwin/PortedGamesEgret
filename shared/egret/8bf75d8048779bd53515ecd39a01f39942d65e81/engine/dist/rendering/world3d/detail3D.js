const tiers = new WeakMap();
export function setDetailTier3D(owner, tier) {
    if (tier === 'high') {
        if (tiers.delete(owner))
            views.delete(owner);
    }
    else
        tiers.set(owner, tier);
}
export function detailTier3D(owner) {
    return tiers.get(owner) ?? 'high';
}
export const reflectionObservers3D = new WeakMap();
export const detailSubjects3D = new WeakMap();
// Keep a narrow release band per camera. A far secondary view must not clear the
// protection that the main view earned just before a small camera movement.
export function protectSize3D(near, key, size) {
    if (!(size > 0) || size >= 0.5) {
        near.add(key);
        return true;
    }
    if (size >= 0.45)
        return near.has(key);
    near.delete(key);
    return false;
}
// Fraction of the output height. A smaller drawing buffer must not move these thresholds.
// Use axial depth also for objects at the side of the view. Unknown bounds keep authored detail.
export function largeProjection3D(camera, sphere, near, key, depth) {
    const radius = sphere[3];
    if (!(radius > 0))
        return true;
    const p = camera.projectionMatrix;
    if (camera.customProjection &&
        (p[3] !== 0 ||
            p[7] !== 0 ||
            p[1] !== 0 ||
            p[9] !== 0 ||
            (camera.projectionKind === 'orthographic' ? p[11] !== 0 || p[15] !== 1 : p[11] !== -1 || p[15] !== 0)))
        return true;
    const scale = Math.abs(camera.projectionMatrix[5]);
    if (camera.projectionKind === 'orthographic')
        return protectSize3D(near, key, radius * scale);
    const v = camera.viewMatrix;
    const distance = depth ?? -(v[2] * sphere[0] + v[6] * sphere[1] + v[10] * sphere[2] + v[14]);
    return protectSize3D(near, key, distance > radius + camera.near ? (radius * scale) / distance : Infinity);
}
const views = new WeakMap();
export function beginDetailView3D(list, camera) {
    let view = views.get(list);
    if (!view) {
        const near = new WeakSet();
        view = { materials: new WeakMap(), cameras: new WeakMap(), near, frame: 0, shadowDepth: 0 };
        view.cameras.set(camera, near);
        views.set(list, view);
    }
    else {
        let near = view.cameras.get(camera);
        if (!near)
            view.cameras.set(camera, (near = new WeakSet()));
        view.near = near;
    }
    view.frame++;
    view.shadowDepth = 0;
    return view;
}
export function detailShadowDepth3D(list) {
    return detailTier3D(list) === 'high' ? 0 : (views.get(list)?.shadowDepth ?? 0);
}
export function detailShadowTier3D(list) {
    return detailShadowDepth3D(list) > 0 ? 'high' : detailTier3D(list);
}
function protectedMaterial(list, material) {
    const view = views.get(list);
    return !!view && view.materials.get(material) === view.frame;
}
// Keep overlays, cutouts, transparent surfaces and custom shader inputs at their authored precision.
export function detailMaterial3D(material, list, mirrorList) {
    return (material.toneMapped &&
        !material.screenSpace &&
        !material.billboard &&
        material.shading !== 'unlit' &&
        material.alphaMode === 'opaque' &&
        material.transmission === 0 &&
        !material.shader &&
        !material.extension &&
        !(list && protectedMaterial(list, material)) &&
        !(mirrorList && protectedMaterial(mirrorList, material)));
}
export function detailTexture3D(texture) {
    return (!('getContext' in texture.source || 'videoWidth' in texture.source) &&
        texture.mipmaps &&
        texture.minFilter === 'linear' &&
        texture.magFilter === 'linear' &&
        texture.anisotropy === 1);
}
export function detailMip3D(owner, width, height, maxMip) {
    const tier = detailTier3D(owner);
    if (tier === 'high' || !(maxMip >= 1 && width >= 512 && height >= 512))
        return 0;
    return tier === 'low' && maxMip >= 2 && width >= 1024 && height >= 1024 ? 2 : 1;
}
