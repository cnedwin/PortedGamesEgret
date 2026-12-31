import { LIGHT3D_LIMITS } from '../../rendering/world3d/Light3D.js';
import { detailShadowDepth3D, detailTier3D } from '../../rendering/world3d/detail3D.js';
import { fitShadowAtlas3D } from '../../rendering/world3d/ShadowPlan3D.js';
export { cascadeSplits3D } from '../../rendering/world3d/ShadowPlan3D.js';
/**
 * Whether a material's fragment hook source uses `discard`. Such a hook runs in shadow and depth passes as well, so
 * a cut-out casts and occludes as it is drawn.
 */
export function hookDiscards3D(source) {
    return source !== undefined && /\bdiscard\b/.test(source);
}
/** Half-float targets keep scene-referred light until composition. */
export function outputToneMapping3D(toneMapping, target) {
    return target?.format === 'rgba16f' ? 'none' : toneMapping;
}
/**
 * The curve a view is drawn with, before its target has a say. A planar reflection takes its own curve, or else the
 * renderer's; while the renderer post-processes, the main view's chain maps the whole frame, the mirror included, so
 * an inherited mirror keeps linear light and is mapped there once.
 */
export function viewToneMapping3D(toneMapping, postProcessing, reflection) {
    if (!reflection)
        return toneMapping;
    return reflection.toneMapping ?? (postProcessing ? 'none' : toneMapping);
}
/**
 * Whether a draw of a post-processed frame waits for the chain and is drawn over the finished picture, where neither
 * the tone curve nor bloom reaches it: a material with `toneMapped` false. An opaque or cutout one without a depth
 * test is placed by draw order beneath what follows it, as an underlay screen layer is, so it stays in the scene.
 */
export function drawsAfterPost3D(material) {
    return !material.toneMapped && (material.depthTest || material.isTransparent || material.transmission > 0);
}
/** Size in floats of the Frame uniform block. */
export const FRAME_BLOCK_FLOATS_3D = 360;
/** Offsets, in floats, of the Frame block members. */
export const FRAME_OFFSETS_3D = Object.freeze({
    viewProjection: 0,
    view: 16,
    cameraPosition: 32,
    fogColor: 36,
    /** The fourth float is no part of the fog: the levels off at which a picture gathered from frames reads its maps. */
    fogParams: 40,
    ambient: 44,
    hemisphereSky: 48,
    hemisphereGround: 52,
    lightCounts: 56,
    directionalDirection: 60,
    directionalColor: 76,
    pointPosition: 92,
    pointColor: 124,
    spotPosition: 156,
    spotDirection: 172,
    spotColor: 188,
    spotCone: 204,
    shadowMatrix: 220,
    shadowRect: 284,
    shadowParams: 300,
    output: 316,
    cascadeSplits: 320,
    cascadeInfo: 324,
    pointShadow: 328,
    clipPlanes: 332,
    clipInfo: 348,
    tileGrid: 352,
    tileInfo: 356
});
const F = FRAME_OFFSETS_3D;
/** Fill camera, fog, light and output members. Shadow members are written by planShadows3D. */
export function writeFrameBlock3D(data, scene, camera, list, shadowSlots, output) {
    data.set(camera.viewProjectionMatrix, F.viewProjection);
    data.set(camera.viewMatrix, F.view);
    data.set(camera.matrixWorld.subarray(12, 15), F.cameraPosition);
    const fog = scene.fog;
    data.fill(0, F.fogColor, F.fogParams + 4);
    if (fog) {
        data.set(fog.color, F.fogColor);
        if (fog.kind === 'linear') {
            data[F.fogParams] = 1;
            data[F.fogParams + 1] = fog.near;
            data[F.fogParams + 2] = fog.far;
        }
        else {
            data[F.fogParams] = 2;
            data[F.fogParams + 1] = fog.density;
        }
    }
    data.set(list.ambient, F.ambient);
    data.set(list.hemisphereSky, F.hemisphereSky);
    data.set(list.hemisphereGround, F.hemisphereGround);
    data[F.lightCounts] = list.directionalLights.length;
    data[F.lightCounts + 1] = list.pointLights.length;
    data[F.lightCounts + 2] = list.spotLights.length;
    // What a shader needs to turn stored depth back into distance: two projection terms and whether the view is orthographic.
    data[F.lightCounts + 3] = camera.projectionMatrix[15] === 1 ? 1 : 0;
    data[F.pointShadow + 2] = camera.projectionMatrix[10];
    data[F.pointShadow + 3] = camera.projectionMatrix[14];
    const direction = (light, offset) => {
        // Lights shine along their local negative Z axis.
        const m = light.matrixWorld, x = -m[8], y = -m[9], z = -m[10], length = Math.hypot(x, y, z) || 1;
        data[offset] = x / length;
        data[offset + 1] = y / length;
        data[offset + 2] = z / length;
    };
    const color = (light, offset) => {
        data[offset] = light.color[0] * light.intensity;
        data[offset + 1] = light.color[1] * light.intensity;
        data[offset + 2] = light.color[2] * light.intensity;
    };
    list.directionalLights.forEach((light, i) => {
        direction(light, F.directionalDirection + i * 4);
        data[F.directionalDirection + i * 4 + 3] = shadowSlots.get(light) ?? -1;
        color(light, F.directionalColor + i * 4);
    });
    list.pointLights.forEach((light, i) => {
        data.set(light.matrixWorld.subarray(12, 15), F.pointPosition + i * 4);
        data[F.pointPosition + i * 4 + 3] = light.range;
        color(light, F.pointColor + i * 4);
    });
    list.spotLights.forEach((light, i) => {
        data.set(light.matrixWorld.subarray(12, 15), F.spotPosition + i * 4);
        data[F.spotPosition + i * 4 + 3] = light.range;
        direction(light, F.spotDirection + i * 4);
        data[F.spotDirection + i * 4 + 3] = shadowSlots.get(light) ?? -1;
        color(light, F.spotColor + i * 4);
        const outer = Math.min(Math.max(light.angle, 0.001), Math.PI / 2), inner = outer * (1 - Math.min(Math.max(light.penumbra, 0), 1));
        data[F.spotCone + i * 4] = Math.cos(outer);
        // Keep the inner cosine strictly above the outer one so smoothstep stays defined.
        data[F.spotCone + i * 4 + 1] = Math.max(Math.cos(inner), Math.cos(outer) + 1e-4);
    });
    const planes = scene.clippingPlanes, planeCount = Math.min(planes.length, 4);
    for (let i = 0; i < planeCount; i++)
        data.set(planes[i], F.clipPlanes + i * 4);
    data[F.clipInfo] = planeCount;
    data[F.output] = scene.environmentIntensity;
    data[F.output + 1] = output.environmentMaxMip;
    data[F.output + 2] = output.exposure;
    data[F.output + 3] = output.toneMapping === 'aces' ? 2 : output.toneMapping === 'reinhard' ? 1 : 0;
}
/** Preserve the shared planner's GL convention; convert only the browser atlas's texture origin and write the existing uniform block. */
export function planShadows3D(data, list, atlasSize, enabled, flipY, slots, camera) {
    // The last two floats of pointShadow belong to the camera, written with the rest of the frame.
    data.fill(0, F.cascadeSplits, F.pointShadow + 2);
    data[F.cascadeInfo] = -1;
    data[F.pointShadow] = -1;
    const tier = detailTier3D(list);
    const tileLimit = tier === 'low' ? 256 : tier === 'medium' ? 512 : atlasSize >> 1;
    const plan = fitShadowAtlas3D(list, atlasSize, enabled, camera, slots, tileLimit, detailShadowDepth3D(list));
    for (const { slot, x, y, tile, matrix, bias, normalBias, radiusPixels } of plan.tiles) {
        data.set(matrix, F.shadowMatrix + slot * 16);
        data[F.shadowRect + slot * 4] = x / atlasSize;
        data[F.shadowRect + slot * 4 + 1] = (flipY ? y + tile : y) / atlasSize;
        data[F.shadowRect + slot * 4 + 2] = tile / atlasSize;
        data[F.shadowRect + slot * 4 + 3] = (flipY ? -tile : tile) / atlasSize;
        data[F.shadowParams + slot * 4] = bias;
        data[F.shadowParams + slot * 4 + 1] = normalBias;
        data[F.shadowParams + slot * 4 + 2] = radiusPixels / atlasSize;
        data[F.shadowParams + slot * 4 + 3] = 0;
    }
    if (plan.cascade) {
        const { index, splits, blend } = plan.cascade;
        for (let i = 0; i < splits.length; i++)
            data[F.cascadeSplits + i] = splits[i];
        data[F.cascadeInfo] = index;
        data[F.cascadeInfo + 1] = splits.length;
        data[F.cascadeInfo + 2] = blend;
    }
    if (plan.point) {
        data[F.pointShadow] = plan.point.index;
        data[F.pointShadow + 1] = plan.point.slot;
    }
    return plan.tiles;
}
/**
 * The tiled light list: point lights past the eight a frame lights directly, and for each screen tile the lights
 * whose range reaches into it. One RGBA32F table of `TILED_LIGHTS_3D.width` texels a row: lights from texel 0
 * (two texels each: position and range, then colour), tile headers from `headerBase` (first index and count),
 * then light indices four to a texel from `indexBase`.
 */
export const TILED_LIGHTS_3D = Object.freeze({
    width: 512,
    rows: 17,
    maxLights: 256,
    headerBase: 512,
    maxTiles: 4096,
    indexBase: 512 + 4096,
    maxIndices: 16384,
    maxPerTile: 32
});
/**
 * Fills `table` with the lights and their tiles for a viewport of `width` by `height` pixels, and the tile members
 * of the frame block. With no lights the frame block says so and the table is left alone. `yDown` is true where
 * fragment coordinates count rows from the top (WebGPU), false where from the bottom (WebGL2). `originX` and
 * `originY` are where the viewport starts in fragment coordinates.
 */
export function writeTiledLights3D(data, table, lights, viewProjection, width, height, yDown, originX = 0, originY = 0) {
    const T = TILED_LIGHTS_3D;
    const count = Math.min(lights.length, T.maxLights);
    if (count === 0 || !(width > 0) || !(height > 0)) {
        data.fill(0, F.tileGrid, F.tileInfo + 4);
        return 0;
    }
    // Tiles of at least 32 pixels, larger where the viewport would need more tiles than the table holds.
    let tile = 32;
    while (Math.ceil(width / tile) * Math.ceil(height / tile) > T.maxTiles)
        tile *= 2;
    const tilesX = Math.ceil(width / tile), tilesY = Math.ceil(height / tile), tiles = tilesX * tilesY;
    const lists = Array.from({ length: tiles }, () => []);
    const m = viewProjection;
    for (let i = 0; i < count; i++) {
        const light = lights[i], w = light.matrixWorld, x = w[12], y = w[13], z = w[14], r = light.range;
        table[i * 8] = x;
        table[i * 8 + 1] = y;
        table[i * 8 + 2] = z;
        table[i * 8 + 3] = r;
        table[i * 8 + 4] = light.color[0] * light.intensity;
        table[i * 8 + 5] = light.color[1] * light.intensity;
        table[i * 8 + 6] = light.color[2] * light.intensity;
        table[i * 8 + 7] = 0;
        // The screen rectangle of the light's bounding cube; a cube reaching behind the camera covers the screen.
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, behind = false, inFront = false;
        for (let corner = 0; corner < 8; corner++) {
            const cx = x + (corner & 1 ? r : -r), cy = y + (corner & 2 ? r : -r), cz = z + (corner & 4 ? r : -r);
            const pw = m[3] * cx + m[7] * cy + m[11] * cz + m[15];
            if (pw <= 1e-6) {
                behind = true;
                continue;
            }
            inFront = true;
            const px = (m[0] * cx + m[4] * cy + m[8] * cz + m[12]) / pw, py = (m[1] * cx + m[5] * cy + m[9] * cz + m[13]) / pw;
            minX = Math.min(minX, px);
            maxX = Math.max(maxX, px);
            minY = Math.min(minY, py);
            maxY = Math.max(maxY, py);
        }
        if (!inFront)
            continue;
        if (behind)
            (minX = -1), (minY = -1), (maxX = 1), (maxY = 1);
        if (maxX < -1 || minX > 1 || maxY < -1 || minY > 1)
            continue;
        // Choose the fragment's coordinate origin before dividing by the tile size.
        // Flipping tile indices would mirror the padding in a partial tile too.
        const left = Math.max(0, Math.floor((((Math.max(minX, -1) + 1) / 2) * width) / tile)), right = Math.min(tilesX - 1, Math.floor((((Math.min(maxX, 1) + 1) / 2) * width) / tile)), ndcMinY = Math.max(minY, -1), ndcMaxY = Math.min(maxY, 1), firstY = (yDown ? 1 - ndcMaxY : 1 + ndcMinY) * 0.5 * height, lastY = (yDown ? 1 - ndcMinY : 1 + ndcMaxY) * 0.5 * height, firstRow = Math.floor(firstY / tile), lastRow = Math.min(tilesY - 1, Math.floor(lastY / tile));
        for (let ty = firstRow; ty <= lastRow; ty++)
            for (let tx = left; tx <= right; tx++) {
                const list = lists[ty * tilesX + tx];
                if (list.length < T.maxPerTile)
                    list.push(i);
            }
    }
    let used = 0;
    for (let t = 0; t < tiles; t++) {
        const list = lists[t], take = Math.min(list.length, T.maxIndices - used);
        const header = (T.headerBase + t) * 4;
        table[header] = used;
        table[header + 1] = take;
        table[header + 2] = table[header + 3] = 0;
        for (let k = 0; k < take; k++)
            table[T.indexBase * 4 + used + k] = list[k];
        used += take;
    }
    data[F.tileGrid] = tilesX;
    data[F.tileGrid + 1] = tilesY;
    data[F.tileGrid + 2] = tile;
    // Where the viewport starts in fragment coordinates, so a viewport off the corner finds its tiles.
    data[F.tileGrid + 3] = originX;
    data[F.tileInfo] = count;
    data[F.tileInfo + 1] = T.headerBase;
    data[F.tileInfo + 2] = T.indexBase;
    data[F.tileInfo + 3] = originY;
    return count;
}
