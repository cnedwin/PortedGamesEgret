const sources = new WeakMap();
// Games without a mass ask for each of their meshes in each frame: a flag answers them.
let any = false;
/** Called once for each mass, when it is made. */
export function keepMassSource3D(mesh, source) {
    any = true;
    sources.set(mesh, source);
}
/** Whether a mesh is a mass of instances, for files that are not to import that class. */
export const isMass3D = (mesh) => any && mesh !== undefined && sources.has(mesh);
export const massSource3D = (mesh) => sources.get(mesh);
/** Name every draw of a view: each level with instances in it, once whole and once fading, for each of its materials. */
export function eachMassDraw3D(mesh, view, visit) {
    const { parts } = massSource3D(mesh), { starts } = view;
    for (let part = 0; part < parts.length * 2; part++) {
        if (starts[part] === starts[part + 1])
            continue;
        const { geometry, material } = parts[part >> 1], { groups } = geometry;
        if (geometry.isDisposed || geometry.drawCount === 0)
            continue;
        if (!Array.isArray(material) || groups.length === 0)
            visit(geometry, Array.isArray(material) ? material[0] : material, 0, geometry.drawCount, part);
        else
            for (let i = 0; i < groups.length; i++) {
                const { materialIndex, start, count } = groups[i];
                visit(geometry, material[materialIndex] ?? material[0], start, count, part);
            }
    }
}
/** The most draws one view of a mass takes. */
export function mostMassDraws3D(mesh) {
    let most = 0;
    for (const { geometry, material } of massSource3D(mesh).parts)
        most += 2 * (Array.isArray(material) ? Math.max(geometry.groups.length, 1) : 1);
    return most;
}
