import { Lod3D } from '../../rendering/world3d/helpers3D.js';
import { isMass3D, massSource3D } from '../../rendering/world3d/massSource3D.js';
import { drawsAfterPost3D } from './frame3D.js';
export function writesSceneDepth3D(item) {
    return (item.geometry.topology === 'triangles' &&
        item.material.depthWrite &&
        !item.material.billboard &&
        !item.material.screenSpace);
}
function transparent(material) {
    return material.isTransparent || material.transmission > 0;
}
/** A conservative superset before frustum, light and distance culling. Empty steps let the caller yield on large trees. */
export function* preparationDraws3D(scene, camera, color, after, shadowsEnabled, threshold) {
    const draws = [];
    const sizes = new Map();
    let light = false, caster = false, soft = false;
    const override = scene.overrideMaterial?.isDisposed ? undefined : scene.overrideMaterial;
    function add(mesh, material, mirrored, shadow, start, count) {
        if (!material.visible || material.isDisposed || count <= 0)
            return;
        const geometry = mesh.geometry;
        const item = { mesh, geometry, material, start, count, depth: 0 };
        if (!shadow && transparent(material) && material.softness > 0)
            soft = true;
        // Count possible matrix-only batches, including their ordinary draws in case culling breaks the batch.
        // Do not consult mesh.canInstance: its winding refers to the last world matrix update.
        const possible = threshold > 1 &&
            !mesh.isInstanced &&
            !mirrored &&
            !mesh.skeleton &&
            !geometry.morphTargets.length &&
            !material.billboard &&
            !material.screenSpace &&
            !material.wireframe &&
            !material.extension?.program.drawData.length &&
            (shadow ? !Array.isArray(mesh.material) : !transparent(material));
        const group = possible ? [geometry.id, material.id, shadow, shadow ? false : mesh.receiveShadow].join('/') : '';
        if (group)
            sizes.set(group, (sizes.get(group) ?? 0) + 1);
        draws.push({ item, mirrored, shadow, group });
    }
    /** Every level of a mass of instances, for those that fade and those that do not. */
    function* addMass(mesh, mirrored) {
        const casts = shadowsEnabled && mesh.castShadow, { parts, view } = massSource3D(mesh);
        caster ||= casts;
        for (const { geometry, material: own, impostor, pictured } of parts) {
            if (geometry.isDisposed || !geometry.drawCount)
                continue;
            const groups = Array.isArray(own) && geometry.groups.length ? geometry.groups : [undefined];
            for (const group of groups) {
                const material = Array.isArray(own) ? (own[group?.materialIndex ?? 0] ?? own[0]) : own;
                if (!material.visible || material.isDisposed)
                    continue;
                for (let massPart = 0; massPart < 2; massPart++) {
                    const item = {
                        mesh,
                        geometry,
                        start: group?.start ?? 0,
                        count: group?.count ?? geometry.drawCount,
                        depth: 0,
                        mass: view(0),
                        massPart
                    };
                    if (pictured && mesh.layers & camera.layerMask && !(impostor && override))
                        draws.push({ item: { ...item, material: override ?? material }, mirrored, shadow: false, group: '' });
                    if (casts && !impostor && geometry.topology === 'triangles' && !material.billboard)
                        draws.push({ item: { ...item, material }, mirrored, shadow: true, group: '' });
                }
                yield undefined;
            }
        }
    }
    function* visit(node, parentTurn, level = false) {
        yield undefined;
        if (!node.visible && !level)
            return;
        const s = node.scale;
        // A zero scale anywhere in the hierarchy leaves a plane. Its front face stays unchanged even under a mirror.
        const turn = parentTurn * Math.sign(s[0] * s[1] * s[2]);
        const mirrored = turn < 0;
        if (node.kind === 'light') {
            const source = node;
            if (source.castShadow && source.intensity > 0 && ['directional', 'spot', 'point'].includes(source.lightType))
                light = true;
        }
        else if (isMass3D(node))
            yield* addMass(node, mirrored);
        else if (node.kind === 'mesh') {
            const mesh = node, geometry = mesh.geometry;
            if (!geometry.isDisposed && geometry.drawCount && geometry.getAttribute('position')) {
                const casts = shadowsEnabled && mesh.castShadow;
                caster ||= casts;
                const range = (index, start, count) => {
                    const own = mesh.materialAt(index);
                    if (!own.visible)
                        return;
                    if (mesh.layers & camera.layerMask)
                        add(mesh, override ?? own, mirrored, false, start, count);
                    if (casts && geometry.topology === 'triangles' && !own.billboard)
                        add(mesh, own, mirrored, true, start, count);
                };
                if (Array.isArray(mesh.material) && geometry.groups.length) {
                    for (const group of geometry.groups) {
                        range(group.materialIndex, group.start, group.count);
                        yield undefined;
                    }
                }
                else
                    range(0, 0, geometry.drawCount);
            }
        }
        for (const child of node.children)
            yield* visit(child, turn, node instanceof Lod3D && node.levels.some(entry => entry.object === child));
    }
    let parentTurn = 1;
    for (let parent = scene.parent; parent; parent = parent.parent) {
        const s = parent.scale;
        parentTurn *= Math.sign(s[0] * s[1] * s[2]);
    }
    yield* visit(scene, parentTurn);
    const shadows = light && caster;
    for (const { item, mirrored, shadow, group } of draws) {
        if (shadow && !shadows) {
            yield undefined;
            continue;
        }
        const material = item.material;
        const later = after !== undefined && drawsAfterPost3D(material);
        const kind = shadow ? 'depth' : later ? after : color;
        const grab = !shadow && !later && material.transmission > 0 && material.shading === 'standard';
        const mayLoseShadows = !shadow && shadows && item.mesh.receiveShadow;
        const opaqueWithDepth = !shadow && soft && !transparent(material);
        const variants = group && (sizes.get(group) ?? 0) >= threshold ? 2 : 1;
        for (let index = 0; index < variants; index++) {
            const draw = { item, mirrored, kind, shadows, soft, grab, batch: index === 1 };
            yield draw;
            // Culling can independently remove the last caster and the last transparent soft surface.
            if (mayLoseShadows)
                yield { ...draw, shadows: false };
            if (opaqueWithDepth) {
                if (material.softness > 0) {
                    yield { ...draw, soft: false };
                    if (mayLoseShadows)
                        yield { ...draw, soft: false, shadows: false };
                }
                if (writesSceneDepth3D(item))
                    yield { ...draw, kind: 'scene-depth' };
            }
        }
    }
}
