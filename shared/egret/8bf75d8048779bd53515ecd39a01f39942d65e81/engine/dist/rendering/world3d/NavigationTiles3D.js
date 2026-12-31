// SPDX-License-Identifier: Apache-2.0
// Navigation for large worlds. The walkable ground is kept as square tiles around
// the players: tiles are built as they come near and let go when they are left
// behind, and an obstacle put down or taken away rebuilds only the tiles it
// touches. Building and long searches run in a worker, or in short slices each
// frame where there is none, with the same results.
import { World3DError, requireCount3D, requireFinite3D, requirePositive3D } from './core3D.js';
import { Geometry3D, createGeometry3D } from './Geometry3D.js';
import { MassInstances3D } from './MassInstances3D.js';
import { Mesh3D } from './Mesh3D.js';
import { Object3D } from './Object3D.js';
import {} from './navTileBuild3D.js';
import { NavTileCore3D, navClock3D } from './navTileCore3D.js';
import { NavTileStore3D, navTileKey3D } from './navTileStore3D.js';
/** The most tiles, sources, connections and cells a side a tiled navigation mesh has. */
export const NAV_TILES3D_LIMITS = Object.freeze({
    maxTiles: 8192,
    maxSources: 262144,
    maxLinks: 4096,
    maxTileCells: 256
});
/** Ports with a mesh at this end. */
const taken = new WeakSet();
let opened = 0;
const point = (value, field) => {
    if (!value || value.length < 3)
        throw new World3DError('WORLD3D_INPUT_INVALID', field + ' needs x, y and z');
    return [requireFinite3D(value[0], field), requireFinite3D(value[1], field), requireFinite3D(value[2], field)];
};
/** Something a tiled navigation mesh is built around: a mesh, a height field or an obstacle. */
export class NavSourceHandle3D {
    id;
    #mesh;
    /** @internal */
    constructor(mesh, id) {
        this.#mesh = mesh;
        this.id = id;
    }
    /** Take it away again; the ground it touched is rebuilt. */
    remove() {
        this.#mesh.removeSource(this);
    }
}
/** An obstacle on a tiled navigation mesh: move it or take it away. */
export class NavObstacle3D extends NavSourceHandle3D {
    #place;
    /** @internal */
    constructor(mesh, id, place) {
        super(mesh, id);
        this.#place = place;
    }
    /** Put it somewhere else. Only the tiles it left and the tiles it reached are rebuilt. */
    move(x, y, z, yaw = 0) {
        this.#place(requireFinite3D(x, 'obstacle x'), requireFinite3D(y, 'obstacle y'), requireFinite3D(z, 'obstacle z'), requireFinite3D(yaw, 'obstacle yaw'));
    }
}
/** A jump, climb, ladder or teleport between two places of a tiled navigation mesh. */
export class NavLink3D {
    id;
    from;
    to;
    type;
    ability;
    bidirectional;
    userData;
    #cost;
    #enabled;
    #snap;
    #mesh;
    /** @internal */
    constructor(mesh, id, options) {
        this.#mesh = mesh;
        this.id = id;
        this.from = point(options.from, 'link from');
        this.to = point(options.to, 'link to');
        if (typeof options.type !== 'string' || options.type === '')
            throw new World3DError('WORLD3D_INPUT_INVALID', "a link needs a type, such as 'jump'");
        this.type = options.type;
        this.ability = options.ability ?? options.type;
        this.bidirectional = options.bidirectional === true;
        this.userData = options.userData;
        this.#cost = price(options.cost ?? Math.hypot(this.to[0] - this.from[0], this.to[1] - this.from[1], this.to[2] - this.from[2]));
        this.#enabled = options.enabled !== false;
        this.#snap = requirePositive3D(options.snapDistance ?? mesh.agentRadius * 2 + mesh.cellSize, 'link snapDistance');
        if (this.#snap > mesh.tileSize * 2)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'link snapDistance must be at most two tiles');
    }
    get cost() {
        return this.#cost;
    }
    set cost(value) {
        if (this.#cost === price(value))
            return;
        this.#cost = value;
        this.#mesh.sendLink(this);
    }
    /** Close or open it, as for a drawbridge or a portal without power. */
    get enabled() {
        return this.#enabled;
    }
    set enabled(value) {
        if (this.#enabled === value)
            return;
        this.#enabled = value;
        this.#mesh.sendLink(this);
    }
    /** True when both ends stand on loaded, walkable ground, without which no path uses it. */
    get attached() {
        return this.#mesh.isAttached(this);
    }
    remove() {
        this.#mesh.removeLink(this);
    }
    /** @internal */ get record() {
        return {
            id: this.id,
            from: this.from,
            to: this.to,
            twoWay: this.bidirectional,
            cost: this.#cost,
            ability: this.ability,
            snap: this.#snap,
            enabled: this.#enabled
        };
    }
}
const price = (value) => {
    if (requireFinite3D(value, 'link cost') < 0)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'link cost cannot be below zero');
    return value;
};
/**
 * The walkable ground of a large world, in tiles. Add ground and obstacles, call `update` once a frame, and ask for
 * paths. Questions such as `findPath`, `raycast` and `findNearest` read the tiles in place at that moment.
 */
export class TiledNavMesh3D {
    tileSize;
    cellSize;
    agentRadius;
    agentHeight;
    loadRadius;
    /** Whether paths come out alike in every run, as asked for when it was made. */
    replayable;
    /** Milliseconds `update` may use on this thread. */
    frameBudgetMs;
    stats;
    /** Told when a tile could not be built or a request not carried out. */
    onError;
    /** Raised each time a tile comes, changes or goes. */
    revision = 0;
    #store;
    #open;
    #core;
    #port;
    /** Everything asked of a worker that has not answered yet, to be done here if it never does. */
    #unheard;
    /** Milliseconds left for a worker to answer, counted from update to update. */
    #patience;
    #seen = navClock3D();
    #inbox = [];
    #read = 0;
    #disposed = false;
    #next = 1;
    #seq = 0;
    #doneSeq = 0;
    /** Changes not yet taken in: the number of each and when it was made, two numbers a change, oldest first. */
    #changes = [];
    #sources = new Map();
    #geometry = new Map();
    #links = new Map();
    /** Connections taken away from a replayable mesh while paths asked for before that may still use them. */
    #goneLinks = new Map();
    #asked = new Map();
    #waits = [];
    /** @internal */ watchers = new Set();
    #focus = [];
    #focusTile = NaN;
    #listener = (event) => {
        const reply = event.data;
        // Until it answers this mesh, a worker used before is still sending what its last mesh asked for.
        if (reply.t === 'ready') {
            if (reply.id === this.#open.id)
                this.#unheard = undefined;
        }
        else if (!this.#unheard)
            this.#inbox.push(reply);
    };
    constructor(options = {}) {
        const cell = (this.cellSize = requirePositive3D(options.cellSize ?? 0.25, 'cellSize')), size = (this.tileSize = requirePositive3D(options.tileSize ?? 32, 'tileSize')), cells = Math.round(size / cell);
        if (cells < 8 || cells > NAV_TILES3D_LIMITS.maxTileCells || Math.abs(cells * cell - size) > size * 1e-9)
            throw new World3DError('WORLD3D_INPUT_INVALID', `tileSize must be a whole number of cells, from 8 to ${NAV_TILES3D_LIMITS.maxTileCells}; ${size} / ${cell} is ${size / cell}`);
        this.agentRadius = requireFinite3D(options.agentRadius ?? 0.4, 'agentRadius');
        if (this.agentRadius < 0 || this.agentRadius > size / 4)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'agentRadius must be from 0 to a quarter of tileSize');
        this.agentHeight = requirePositive3D(options.agentHeight ?? 1.8, 'agentHeight');
        const slope = requirePositive3D(options.slopeLimit ?? Math.PI / 4, 'slopeLimit');
        if (slope >= 1.5)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'slopeLimit must be under 1.5 radians');
        // Two neighboring cells of the steepest walkable slope must count as one step.
        const climb = Math.max(requireFinite3D(options.stepHeight ?? 0.4, 'stepHeight'), cell * Math.tan(slope) + 1e-3);
        if (climb * 2 >= this.agentHeight)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'agentHeight must be over twice stepHeight, and over twice cellSize times the tangent of slopeLimit; use smaller cells or a gentler slope');
        this.loadRadius =
            options.loadRadius === undefined || options.loadRadius === Infinity
                ? Infinity
                : requirePositive3D(options.loadRadius, 'loadRadius');
        const maxTiles = requireCount3D(options.maxTiles ?? 1024, 'maxTiles', NAV_TILES3D_LIMITS.maxTiles);
        if (maxTiles < 1)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'maxTiles must be at least 1');
        this.frameBudgetMs = requirePositive3D(options.frameBudgetMs ?? 0.5, 'frameBudgetMs');
        this.onError = options.onError;
        this.replayable = options.replayable === true;
        const config = {
            cell,
            cells,
            radius: this.agentRadius,
            height: this.agentHeight,
            climb,
            minUp: Math.cos(slope) - 1e-9
        };
        this.#store = new NavTileStore3D(config);
        this.#open = {
            t: 'open',
            id: ++opened,
            options: { config, radius: this.loadRadius, maxTiles, replayable: this.replayable }
        };
        this.#patience = requirePositive3D(options.portTimeoutMs ?? 5000, 'portTimeoutMs');
        this.stats = {
            mode: options.port ? 'worker' : 'main',
            tiles: 0,
            polygons: 0,
            bytes: 0,
            missingTiles: 0,
            changedTiles: 0,
            skippedTiles: 0,
            updateMs: 0,
            changeMs: 0
        };
        if (options.port) {
            if (typeof options.port.postMessage !== 'function')
                throw new World3DError('WORLD3D_INPUT_INVALID', 'port');
            if (taken.has(options.port))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'this port already serves another navigation mesh; give each mesh a worker of its own');
            taken.add(options.port);
            this.#port = options.port;
            this.#unheard = [];
            this.#port.addEventListener('message', this.#listener);
            this.#port.start?.();
            this.#send(this.#open);
        }
        else
            this.#core = new NavTileCore3D(this.#open.options, reply => this.#inbox.push(reply));
    }
    get isDisposed() {
        return this.#disposed;
    }
    #live() {
        if (this.#disposed)
            throw new World3DError('WORLD3D_DISPOSED', 'tiled navigation mesh');
    }
    #send(message) {
        if (this.#core) {
            this.#core.handle(message);
            return;
        }
        this.#unheard?.push(message);
        this.#port?.postMessage(message);
    }
    /** Do the work here after all: the worker never answered. */
    #takeOver() {
        const unheard = this.#unheard;
        this.#unheard = undefined;
        this.#release();
        this.stats.mode = 'main';
        this.#core = new NavTileCore3D(this.#open.options, reply => this.#inbox.push(reply));
        for (const message of unheard)
            if (message.t !== 'open')
                this.#core.handle(message);
        this.onError?.(new World3DError('WORLD3D_RESOURCE_FAILED', 'the navigation worker did not answer; its work is done on this thread'));
    }
    /** Let go of the worker, which stops its work should it still come to it. */
    #release() {
        if (!this.#port)
            return;
        this.#port.postMessage({ t: 'close' });
        this.#port.removeEventListener('message', this.#listener);
        taken.delete(this.#port);
        this.#port = undefined;
    }
    #change() {
        this.#seq++;
        if (this.#changes.length < 1024)
            this.#changes.push(this.#seq, navClock3D());
        return this.#seq;
    }
    // ---- ground and obstacles ------------------------------------------------------
    #room() {
        this.#live();
        if (this.#sources.size >= NAV_TILES3D_LIMITS.maxSources)
            throw new World3DError('WORLD3D_BUDGET', 'navigation sources; merge small ones into fewer geometries');
        return this.#next++;
    }
    #share(source) {
        const attribute = source instanceof Geometry3D ? source.getAttribute('position') : undefined, version = source instanceof Geometry3D ? [source.version, attribute?.version, source.index?.version].join() : '', known = this.#geometry.get(source);
        if (known && known.version === version && source instanceof Geometry3D) {
            known.uses++;
            return known;
        }
        if (source instanceof Geometry3D && source.topology !== 'triangles')
            throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation needs a geometry of triangles');
        const positions = Float32Array.from(source instanceof Geometry3D ? (attribute?.data ?? []) : source.positions), given = source instanceof Geometry3D ? source.index?.data : source.indices, count = positions.length / 3, indices = new Uint32Array(given ? given.length : count);
        for (let i = 0; i < indices.length; i++) {
            const at = given ? given[i] : i;
            if (!Number.isInteger(at) || at < 0 || at >= count)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation index ' + String(at));
            indices[i] = at;
        }
        if (indices.length === 0 || indices.length % 3 !== 0 || !Number.isInteger(count))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation triangles need three corners of x, y and z each');
        const bounds = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
        for (let i = 0; i < positions.length; i += 3)
            for (let k = 0; k < 3; k++) {
                const value = requireFinite3D(positions[i + k], 'navigation position');
                if (value < bounds[k])
                    bounds[k] = value;
                if (value > bounds[k + 3])
                    bounds[k + 3] = value;
            }
        const shared = {
            id: this.#next++,
            key: source,
            version,
            bounds,
            uses: 1
        };
        this.#geometry.set(source, shared);
        this.#send({ t: 'geometry', id: shared.id, triangles: { positions, indices } });
        return shared;
    }
    #unshare(shared) {
        if (--shared.uses > 0)
            return;
        if (this.#geometry.get(shared.key) === shared)
            this.#geometry.delete(shared.key);
        this.#send({ t: 'forget', id: shared.id });
    }
    #place(source) {
        const b = source.bounds, far = 32000 * this.tileSize;
        for (let i = 0; i < 6; i++)
            if (!Number.isFinite(b[i]) || (i % 3 !== 2 && Math.abs(b[i]) > far))
                throw new World3DError('WORLD3D_INPUT_INVALID', `navigation source lies past ${far} units from the origin`);
        this.#send({ t: 'source', seq: this.#change(), source });
    }
    /**
     * Add triangles: a level's floor and walls, a bridge, a rock. Geometry added many times at different places is sent
     * and kept once.
     */
    addGeometry(source, options = {}) {
        const id = this.#room();
        if (!source || !(source instanceof Geometry3D || 'positions' in source))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation source needs a geometry or positions');
        let matrix;
        if (options.matrix) {
            if (options.matrix.length !== 16)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'matrix needs 16 numbers');
            matrix = Array.from(options.matrix, value => requireFinite3D(value, 'matrix'));
        }
        const shared = this.#share(source), l = shared.bounds, bounds = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
        for (let corner = 0; corner < 8; corner++) {
            const x = l[corner & 1 ? 3 : 0], y = l[corner & 2 ? 4 : 1], z = l[corner & 4 ? 5 : 2], m = matrix;
            const wx = m ? m[0] * x + m[4] * y + m[8] * z + m[12] : x, wy = m ? m[1] * x + m[5] * y + m[9] * z + m[13] : y, wz = m ? m[2] * x + m[6] * y + m[10] * z + m[14] : z;
            bounds[0] = Math.min(bounds[0], wx);
            bounds[1] = Math.min(bounds[1], wz);
            bounds[2] = Math.min(bounds[2], wy);
            bounds[3] = Math.max(bounds[3], wx);
            bounds[4] = Math.max(bounds[4], wz);
            bounds[5] = Math.max(bounds[5], wy);
        }
        try {
            this.#place({ kind: 'mesh', id, bounds, walkable: options.walkable !== false, matrix, geometry: shared.id });
        }
        catch (error) {
            this.#unshare(shared);
            throw error;
        }
        const handle = new NavSourceHandle3D(this, id);
        this.#sources.set(id, { handle, geometry: shared });
        return handle;
    }
    /**
     * Add every mesh under a node where it stands now, or none when one is refused. Instanced and skinned meshes are left
     * out; add an instanced mesh's geometry once per place with `addGeometry`.
     */
    addObject(object, options = {}) {
        if (!(object instanceof Object3D))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation object');
        let root = object;
        while (root.parent)
            root = root.parent;
        root.updateWorldMatrices(true);
        const handles = [];
        try {
            object.traverse(node => {
                if (node instanceof Mesh3D &&
                    !node.isInstanced &&
                    !(node instanceof MassInstances3D) &&
                    node.skeleton === undefined &&
                    node.geometry.topology === 'triangles' &&
                    (node.geometry.index ?? node.geometry.getAttribute('position'))?.count)
                    handles.push(this.addGeometry(node.geometry, { matrix: node.matrixWorld, walkable: options.walkable !== false }));
            });
        }
        catch (error) {
            for (const handle of handles)
                handle.remove();
            throw error;
        }
        return handles;
    }
    /** Add the ground of a height field. After changing its heights, remove it and add it again. */
    addHeightField(field, options = {}) {
        const id = this.#room(), [x, y, z] = point(options.position ?? [0, 0, 0], 'position');
        if (!field || !(field.heights instanceof Float32Array))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'navigation height field');
        const source = {
            kind: 'field',
            id,
            bounds: new Float64Array([
                x - field.width / 2,
                z - field.depth / 2,
                y + field.minHeight,
                x + field.width / 2,
                z + field.depth / 2,
                y + field.maxHeight
            ]),
            walkable: true,
            columns: field.columns,
            rows: field.rows,
            width: field.width,
            depth: field.depth,
            // A copy: a tile may be built in several slices, and the caller may write new heights meanwhile.
            // The same for the copy kept until a worker answers. A worker that did has one of its own.
            heights: this.#core || this.#unheard ? field.heights.slice() : field.heights,
            x,
            y,
            z,
            floor: options.minHeight === undefined ? -Infinity : requireFinite3D(options.minHeight, 'minHeight')
        };
        this.#place(source);
        const handle = new NavSourceHandle3D(this, id);
        this.#sources.set(id, { handle, geometry: undefined });
        return handle;
    }
    /** Put down an obstacle. Paths asked for from now on with `requestPath` go around it. */
    addObstacle(options) {
        const id = this.#room(), box = options?.shape === 'box';
        if (!box && options?.shape !== 'cylinder')
            throw new World3DError('WORLD3D_INPUT_INVALID', "obstacle shape must be 'box' or 'cylinder'");
        const [px, py, pz] = point(options.position, 'obstacle position');
        const size = box ? point(options.size, 'obstacle size') : undefined, width = size
            ? requirePositive3D(size[0], 'obstacle size') / 2
            : requirePositive3D(options.radius, 'obstacle radius'), half = (size ? requirePositive3D(size[1], 'obstacle size') : requirePositive3D(options.height, 'obstacle height')) / 2, depth = size ? requirePositive3D(size[2], 'obstacle size') / 2 : 0, walkable = options.walkable === true;
        const place = (x, y, z, yaw) => {
            const cos = Math.cos(yaw), sin = Math.sin(yaw), reachX = box ? Math.abs(cos) * width + Math.abs(sin) * depth : width, reachZ = box ? Math.abs(sin) * width + Math.abs(cos) * depth : width;
            const source = {
                kind: 'block',
                id,
                bounds: new Float64Array([x - reachX, z - reachZ, y - half, x + reachX, z + reachZ, y + half]),
                walkable,
                x,
                z,
                width,
                depth,
                sin,
                cos
            };
            this.#place(source);
        };
        place(px, py, pz, requireFinite3D(options.yaw ?? 0, 'obstacle yaw'));
        const handle = new NavObstacle3D(this, id, (x, y, z, yaw) => {
            this.#live();
            if (!this.#sources.has(id))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'this obstacle was removed');
            place(x, y, z, yaw);
        });
        this.#sources.set(id, { handle, geometry: undefined });
        return handle;
    }
    /** Take away a source or an obstacle; does nothing the second time. */
    removeSource(handle) {
        const entry = this.#sources.get(handle.id);
        if (this.#disposed || entry?.handle !== handle)
            return;
        this.#sources.delete(handle.id);
        this.#send({ t: 'remove', seq: this.#change(), id: handle.id });
        if (entry.geometry)
            this.#unshare(entry.geometry);
    }
    // ---- connections ---------------------------------------------------------------
    /** Connect two places a body cannot walk between: a jump, a climb, a ladder, a teleport. */
    addLink(options) {
        this.#live();
        if (this.#links.size >= NAV_TILES3D_LIMITS.maxLinks)
            throw new World3DError('WORLD3D_BUDGET', 'navigation links');
        if (!options)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'link options');
        const link = new NavLink3D(this, this.#next++, options);
        this.#links.set(link.id, link);
        this.sendLink(link);
        return link;
    }
    removeLink(link) {
        if (this.#disposed || this.#links.get(link.id) !== link)
            return;
        this.#links.delete(link.id);
        if (this.replayable && this.#asked.size > 0)
            this.#goneLinks.set(link.id, link);
        this.#store.deleteLink(link.id);
        this.#send({ t: 'unlink', id: link.id });
    }
    get links() {
        return this.#links.values();
    }
    /** @internal */ sendLink(link) {
        if (this.#disposed || this.#links.get(link.id) !== link)
            return;
        this.#store.setLink(link.record);
        this.#send({ t: 'link', link: link.record });
    }
    /** @internal */ isAttached(link) {
        return this.#store.isLinkAttached(link.id);
    }
    // ---- each frame ----------------------------------------------------------------
    /**
     * Take in finished tiles and paths, and without a worker build a little more, within the frame's budget. `focus` is
     * the place, or places, tiles are held around. Call it once a frame, and with a larger budget behind a loading
     * screen.
     */
    update(focus, budgetMs = this.frameBudgetMs) {
        this.#live();
        if (!(budgetMs >= 0))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'the budget of an update must be 0 or more');
        const start = navClock3D(), stats = this.stats;
        if (this.#unheard) {
            // One long frame, as while a level is made, counts little: the answer may be waiting for it to end.
            this.#patience -= Math.min(start - this.#seen, 100);
            this.#seen = start;
            if (this.#patience < 0)
                this.#takeOver();
        }
        if (focus)
            this.#look(focus);
        // A slice may run a little over, so stop just short of the budget.
        const until = start + budgetMs * 0.9;
        for (;;) {
            if (this.#read < this.#inbox.length)
                this.#take(this.#inbox[this.#read++]);
            else if (!this.#core || !this.#core.step()) {
                if (this.#read < this.#inbox.length)
                    continue;
                break;
            }
            if (navClock3D() >= until)
                break;
        }
        if (this.#read > 0 && this.#read === this.#inbox.length)
            this.#inbox.length = this.#read = 0;
        stats.tiles = this.#store.tiles.size;
        stats.polygons = this.#store.polygons;
        stats.bytes = this.#store.bytes;
        stats.updateMs = navClock3D() - start;
    }
    /**
     * Pass a focus on only when it has moved far enough to matter: an eighth of a tile, which the core allows for. A
     * replayable mesh passes on the middle of the tile a place is in, so the way it came there makes no difference.
     */
    #look(focus) {
        const many = typeof focus[0] !== 'number', count = many ? focus.length : 1, places = this.#focus, size = this.tileSize, step = this.replayable ? 0 : this.loadRadius === Infinity ? size : size / 8, place = (value) => (this.replayable ? (Math.floor(value / size) + 0.5) * size : value);
        let moved = places.length !== count * 2 || Number.isNaN(this.#focusTile);
        for (let i = 0; i < count; i++) {
            const p = (many ? focus[i] : focus), x = place(p[0]), z = place(p[2]);
            if (!Number.isFinite(x) || !Number.isFinite(z))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'focus');
            if (Math.hypot(x - places[i * 2], z - places[i * 2 + 1]) > step)
                moved = true;
        }
        if (!moved)
            return;
        places.length = count * 2;
        this.#focusTile = 0;
        // Every place is brought up to date, not only the one that moved far enough.
        for (let i = 0; i < count; i++) {
            const p = (many ? focus[i] : focus);
            places[i * 2] = place(p[0]);
            places[i * 2 + 1] = place(p[2]);
        }
        this.#send({ t: 'focus', seq: ++this.#seq, points: places.slice() });
    }
    #take(m) {
        const stats = this.stats;
        switch (m.t) {
            case 'tile': {
                this.#store.put(m.data);
                this.revision++;
                const key = navTileKey3D(m.data.tx, m.data.tz);
                for (const watcher of this.watchers)
                    watcher(key);
                break;
            }
            case 'drop':
                this.#store.drop(m.key);
                this.revision++;
                for (const watcher of this.watchers)
                    watcher(m.key);
                break;
            case 'path': {
                const waiting = this.#asked.get(m.id);
                if (!waiting)
                    break;
                this.#asked.delete(m.id);
                // A connection taken away since the search is no way through; ask again.
                if (m.path && !this.#linksKnown(m.path))
                    this.#ask(m.id, waiting);
                else {
                    const path = m.path && this.#finish(m.path);
                    if (this.#asked.size === 0)
                        this.#goneLinks.clear();
                    waiting.answer(path);
                }
                break;
            }
            case 'progress': {
                stats.missingTiles = m.missing;
                stats.changedTiles = m.changed;
                stats.skippedTiles = m.skipped;
                if (m.seq > this.#doneSeq)
                    this.#doneSeq = m.seq;
                let taken = 0;
                while (taken < this.#changes.length && this.#changes[taken] <= this.#doneSeq)
                    taken += 2;
                if (taken > 0) {
                    stats.changeMs = navClock3D() - this.#changes[1];
                    this.#changes.splice(0, taken);
                }
                for (let i = this.#waits.length - 1; i >= 0; i--) {
                    const wait = this.#waits[i];
                    if (m.seq < wait.seq || (wait.all && m.missing + m.changed > 0))
                        continue;
                    this.#waits.splice(i, 1);
                    wait.resolve();
                }
                break;
            }
            case 'error':
                this.onError?.(new World3DError(m.code, m.about + ': ' + m.message));
                break;
        }
    }
    /**
     * True when every tile near the focus is built and shows every change made so far. Questions answered at once, such as
     * `findPath`, `raycast` and `moveAlong`, and a crowd, then see the same ground in every run.
     */
    get settled() {
        return this.#doneSeq >= this.#seq && this.stats.missingTiles + this.stats.changedTiles === 0;
    }
    /** Paths asked for, by `requestPath` and by crowds, that have not come back yet. */
    get pendingPaths() {
        return this.#asked.size;
    }
    /** @internal Changes with the ground: for a replayable mesh with what was asked, not with how often it was built. */
    get era() {
        return this.replayable ? this.#seq : this.revision;
    }
    /** Resolves when every change made so far shows in the tiles that were already loaded. `update` must keep running. */
    whenChangesApplied() {
        return this.#wait(false);
    }
    /** Resolves when every tile near the focus is built and up to date. `update` must keep running. */
    whenLoaded() {
        return this.#wait(true);
    }
    #wait(all) {
        this.#live();
        if (all ? this.settled : this.#doneSeq >= this.#seq)
            return Promise.resolve();
        return new Promise(resolve => this.#waits.push({ seq: this.#seq, all, resolve }));
    }
    // ---- questions -----------------------------------------------------------------
    /** The nearest walkable place within `maxDistance` that is loaded, or undefined. */
    findNearest(position, maxDistance = Math.min(2, this.tileSize * 2)) {
        const [x, y, z] = point(position, 'position'), store = this.#store;
        if (!(maxDistance > 0 && maxDistance <= this.tileSize * 2))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'maxDistance must be above 0 and at most two tiles');
        return store.nearest(x, y, z, maxDistance) ? [store.outX, store.outY, store.outZ] : undefined;
    }
    /** True when a body can stand at a place, with the ground at most `tolerance` above or below it. */
    isWalkable(position, tolerance = 0.5) {
        return this.#store.locate(position[0], position[1], position[2], tolerance);
    }
    /** How far a straight walk gets, from 0 to 1; 1 means nothing is in the way. 0 when the start is off the mesh. */
    raycast(from, x, z) {
        const store = this.#store;
        if (!Number.isFinite(x) || !Number.isFinite(z))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'raycast target');
        if (!store.locate(from[0], from[1], from[2], this.agentHeight))
            return 0;
        return store.trace(store.outTile, store.outPoly, from[0], from[2], x, z);
    }
    /**
     * Walk from a place toward a ground position, sliding along edges. Writes the place reached to `out` and returns
     * it, or undefined when `from` is not on the mesh.
     */
    moveAlong(from, x, z, out = [0, 0, 0]) {
        const store = this.#store;
        if (!Number.isFinite(x) || !Number.isFinite(z))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'move target');
        if (!store.move(from[0], from[1], from[2], x, z))
            return undefined;
        out[0] = store.outX;
        out[1] = store.outY;
        out[2] = store.outZ;
        return out;
    }
    /** @internal Whether an edge stopped the latest `moveAlong`. */
    get blocked() {
        return this.#store.blocked;
    }
    #search(start, end, options) {
        this.#live();
        const snap = requirePositive3D(options.snapDistance ?? Math.min(2, this.tileSize * 2), 'snapDistance');
        if (snap > this.tileSize * 2)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'snapDistance must be at most two tiles');
        if (options.abilities !== undefined && !Array.isArray(options.abilities))
            throw new World3DError('WORLD3D_INPUT_INVALID', "abilities must be a list such as ['jump', 'ladder']");
        return {
            start: point(start, 'path start'),
            end: point(end, 'path end'),
            snap,
            abilities: options.abilities && [...options.abilities],
            followSurface: options.followSurface === true
        };
    }
    /**
     * Find a path at once, on this thread, over the tiles in place now. For long distances use `requestPath`, which
     * does not hold up the frame. Undefined when either end is too far from walkable ground.
     */
    findPath(start, end, options = {}) {
        const steps = this.#store.search(this.#search(start, end, options));
        for (;;) {
            const { done, value } = steps.next();
            if (done)
                return value ? this.#finish(value) : undefined;
        }
    }
    /**
     * Ask for a path. It is searched for in the worker, or in slices by `update`, after every change made before this
     * call, and arrives in a later `update`. A change made after this call may be in it too, unless the mesh is
     * `replayable`. Undefined when either end is too far from walkable ground, or when the mesh was disposed of first.
     */
    requestPath(start, end, options = {}) {
        const search = this.#search(start, end, options);
        return new Promise(resolve => this.#ask(this.#next++, { ask: search, answer: resolve }));
    }
    /** @internal */ ask(start, end, options, answer) {
        const id = this.#next++;
        this.#ask(id, { ask: this.#search(start, end, options), answer });
        return id;
    }
    /** @internal */ cancel(id) {
        if (this.#asked.delete(id))
            this.#send({ t: 'cancel', id });
    }
    #ask(id, waiting) {
        this.#asked.set(id, waiting);
        this.#send({ t: 'path', id, seq: this.#seq, ask: waiting.ask });
    }
    /** True when the walked parts of a path are still open and its connections still usable. */
    isPathClear(path) {
        const flat = [];
        for (const p of path.points)
            flat.push(p[0], p[1], p[2]);
        let next = 0;
        for (let i = 0; i + 1 < path.points.length; i++) {
            const used = path.links[next];
            if (used?.at === i) {
                next++;
                if (!used.link.enabled || !used.link.attached)
                    return false;
            }
            else if (!this.#store.isStraight(flat, i * 3, i * 3 + 3))
                return false;
        }
        return true;
    }
    #link(id) {
        return this.#links.get(id) ?? this.#goneLinks.get(id);
    }
    #linksKnown(found) {
        for (let i = 1; i < found.links.length; i += 3)
            if (!this.#link(found.links[i]))
                return false;
        return true;
    }
    #finish(found) {
        const points = [], links = [];
        for (let i = 0; i < found.points.length; i += 3)
            points.push([found.points[i], found.points[i + 1], found.points[i + 2]]);
        for (let i = 0; i < found.links.length; i += 3)
            links.push({
                at: found.links[i],
                link: this.#link(found.links[i + 1]),
                reversed: found.links[i + 2] === 1
            });
        let length = 0;
        for (let i = 1, k = 0; i < points.length; i++) {
            const a = points[i - 1], b = points[i];
            if (links[k]?.at === i - 1)
                k++;
            else
                length += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        }
        return {
            points,
            complete: found.complete,
            beyond: found.beyond,
            length,
            cost: found.cost,
            links,
            tiles: found.tiles
        };
    }
    /**
     * Geometry of the mesh within `radius` of a place, for looking at while tuning: 'lines' around its rectangles, or
     * the 'triangles' of its ground.
     */
    createDebugGeometry(center, radius, topology = 'lines', lift = 0.05) {
        const positions = this.#store.draw(requireFinite3D(center[0], 'center'), requireFinite3D(center[2], 'center'), requirePositive3D(radius, 'radius'), lift, topology === 'lines');
        return positions.length === 0 ? undefined : createGeometry3D({ positions, topology });
    }
    /** Stop all work and answer every waiting request. The worker itself is the caller's to end. */
    dispose() {
        if (this.#disposed)
            return;
        this.#disposed = true;
        this.#release();
        this.#core = this.#unheard = undefined;
        this.#inbox.length = this.#read = 0;
        for (const key of [...this.#store.tiles.keys()])
            this.#store.drop(key);
        this.#sources.clear();
        this.#geometry.clear();
        this.#links.clear();
        this.#goneLinks.clear();
        this.watchers.clear();
        const asked = [...this.#asked.values()], waits = this.#waits.splice(0);
        this.#asked.clear();
        for (const waiting of asked)
            waiting.answer(undefined);
        for (const wait of waits)
            wait.resolve();
    }
}
/** Makes a navigation mesh in tiles, for worlds too large to build, or to rebuild, at once. */
export function createTiledNavMesh3D(options) {
    return new TiledNavMesh3D(options);
}
