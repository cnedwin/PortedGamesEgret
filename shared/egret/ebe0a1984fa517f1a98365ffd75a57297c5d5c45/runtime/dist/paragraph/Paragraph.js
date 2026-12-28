import { Bitmap } from '../Bitmap.js';
import { DisplayObjectContainer } from '../DisplayObjectContainer.js';
import { CancellationController } from '../CancellationController.js';
import { EgretError } from '../EgretError.js';
import { Scope } from '../Scope.js';
import { assertTextFieldScope } from '../textDisplayState.js';
import { claimOwner, prepareChildInsertion, publishPreparedChildInsertion } from '../ownership.js';
import { beginDisplayBatch, displayObservers, endDisplayBatch } from '../displayObserverPort.js';
import { childCountOf, parentOf, removeNode } from '../displayTreeState.js';
import { assertManagedEdgeMutable } from '../ui/managedState.js';
import { Event } from '../Event.js';
import { snapshotParagraphRequest } from './request.js';
import { TextEvent, paragraphLinkAt, paragraphLinksOf } from './links.js';
const states = new WeakMap();
const useScope = Scope.prototype.use, disposeContainer = DisplayObjectContainer.prototype.dispose, listen = DisplayObjectContainer.prototype.on, dispatch = DisplayObjectContainer.prototype.dispatchEvent, toLocal = DisplayObjectContainer.prototype.globalToLocal;
const NO_LINKS = Object.freeze([]);
const creationToken = Symbol('egret.paragraph.factory');
function stateOf(node) {
    const s = states.get(node);
    if (!s)
        throw new EgretError('PARAGRAPH_INVALID');
    return s;
}
function live(s) {
    if (s.disposed)
        throw new EgretError('PARAGRAPH_DISPOSED');
    s.cache.assertOpen();
    assertTextFieldScope(s.scope);
}
function cancel(s, code) {
    const demand = s.pending;
    s.pending = undefined;
    if (demand) {
        const error = new EgretError(code);
        demand.reject(error);
        demand.controller.abort(error);
    }
}
class ParagraphNode extends DisplayObjectContainer {
    constructor(scope, cache, token) {
        super();
        if (token !== creationToken)
            throw new EgretError('PARAGRAPH_FACTORY_REQUIRED');
        const s = {
            scope,
            cache,
            disposed: false,
            revision: 0,
            request: undefined,
            committedRevision: undefined,
            committedGeneration: undefined,
            metrics: undefined,
            image: undefined,
            committed: undefined,
            pending: undefined,
            links: NO_LINKS,
            activations: new Map()
        };
        states.set(this, s);
        live(s);
        Reflect.apply(useScope, scope, [this]);
    }
    setRequest(input) {
        const s = stateOf(this);
        live(s);
        const request = snapshotParagraphRequest(input);
        live(s);
        if (s.request !== undefined && JSON.stringify(s.request) === JSON.stringify(request))
            return;
        if (!Number.isSafeInteger(s.revision + 1))
            throw new EgretError('PARAGRAPH_REVISION_EXHAUSTED');
        s.revision++;
        s.request = request;
        cancel(s, 'PARAGRAPH_STALE');
    }
    prepare() {
        const s = stateOf(this);
        try {
            live(s);
            const request = s.request;
            if (!request)
                throw new EgretError('PARAGRAPH_REQUEST_REQUIRED');
            const revision = s.revision, generation = s.cache.generation();
            if (s.pending?.revision === revision && s.pending.generation === generation)
                return s.pending.promise;
            if (s.committedRevision === revision && s.committedGeneration === generation && s.metrics)
                return Promise.resolve(s.metrics);
            cancel(s, 'PARAGRAPH_STALE');
            const controller = new CancellationController();
            let fulfill, reject;
            const promise = new Promise((resolve, fail) => {
                fulfill = resolve;
                reject = fail;
            });
            // Demand authority exists before an injected provider can synchronously reenter.
            s.pending = { revision, generation, controller, promise, reject };
            const work = s.cache
                .acquire(request, controller.signal)
                .then(prepared => {
                let image, published = false;
                try {
                    live(s);
                    if (s.revision !== revision || s.cache.generation() !== generation || controller.signal.aborted)
                        throw new EgretError('PARAGRAPH_STALE');
                    // The links are shown with the image they were laid out for, and never before it.
                    const links = paragraphLinksOf(request, prepared.geometry);
                    image = new Bitmap(prepared.lease);
                    // The paragraph retires its internal bitmap; share Scope identity without
                    // appending a retained Scope registration for every text replacement.
                    claimOwner(image, s.scope);
                    image.x = prepared.offsetX;
                    image.y = prepared.offsetY;
                    image.scaleX = 1 / prepared.density;
                    image.scaleY = 1 / prepared.density;
                    const previousImage = s.image, previous = s.committed;
                    // Capture and validate the private insertion without invoking public subclass hooks.
                    assertManagedEdgeMutable(this, image);
                    const insertion = prepareChildInsertion(this, image, childCountOf(this));
                    live(s);
                    if (s.revision !== revision || s.cache.generation() !== generation || controller.signal.aborted)
                        throw new EgretError('PARAGRAPH_STALE');
                    assertManagedEdgeMutable(this, image);
                    if (previousImage && parentOf(previousImage) === this)
                        assertManagedEdgeMutable(this, previousImage);
                    // This new image has never been exposed. Only the old image can already have observers.
                    const notice = previousImage && parentOf(previousImage) === this
                        ? displayObservers?.edge(previousImage, undefined, 'paragraph')
                        : undefined;
                    beginDisplayBatch();
                    try {
                        // Private publication and removal contain no overridable hooks or external callbacks.
                        publishPreparedChildInsertion(insertion);
                        if (previousImage && parentOf(previousImage) === this)
                            removeNode(this, previousImage);
                        s.image = image;
                        s.committed = prepared;
                        s.links = links;
                        s.metrics = prepared.metrics;
                        s.committedRevision = revision;
                        s.committedGeneration = generation;
                        published = true;
                        notice?.publish();
                        if (s.pending?.controller === controller)
                            s.pending = undefined;
                        try {
                            previousImage?.dispose();
                        }
                        finally {
                            previous?.lease.release();
                        }
                    }
                    finally {
                        endDisplayBatch();
                    }
                    return prepared.metrics;
                }
                finally {
                    if (!published) {
                        image?.dispose();
                        prepared.lease.release();
                    }
                }
            })
                .catch(cause => {
                if (s.pending?.controller === controller)
                    s.pending = undefined;
                throw cause;
            });
            void work.then(fulfill, reject);
            return promise;
        }
        catch (cause) {
            return Promise.reject(cause);
        }
    }
    getStatus() {
        const s = stateOf(this);
        return Object.freeze({
            state: s.disposed ? 'disposed' : s.metrics ? 'ready' : 'unprepared',
            desiredRevision: s.revision,
            committedRevision: s.committedRevision,
            pending: s.pending !== undefined,
            metrics: s.metrics,
            ...(s.committed?.geometry ? { geometry: s.committed.geometry } : {})
        });
    }
    getLinks() {
        return stateOf(this).links;
    }
    linkAt(x, y) {
        return paragraphLinkAt(stateOf(this).links, x, y);
    }
    activateLink(link) {
        const s = stateOf(this);
        live(s);
        // Only a link the paragraph shows now: one read before a later layout names text that may be gone.
        if (!s.links.includes(link))
            return false;
        Reflect.apply(dispatch, this, [new Event(TextEvent.LINK, link)]);
        return true;
    }
    activateLinksWith(type, options = {}) {
        const s = stateOf(this);
        live(s);
        if (type === null || typeof type !== 'object' || options === null || typeof options !== 'object')
            throw new EgretError('PARAGRAPH_REQUEST_INVALID');
        const signal = options.signal;
        if (signal?.aborted)
            return () => { };
        let held = s.activations.get(type);
        if (held === undefined) {
            const stop = Reflect.apply(listen, this, [
                type,
                (event) => {
                    // The paragraph itself was picked: an event on its way to or from another node is not its activation.
                    if (event.target !== this || s.disposed)
                        return;
                    const payload = event.payload;
                    if (payload === null || typeof payload !== 'object')
                        return;
                    const { globalX, globalY } = payload;
                    if (typeof globalX !== 'number' || !Number.isFinite(globalX))
                        return;
                    if (typeof globalY !== 'number' || !Number.isFinite(globalY))
                        return;
                    const point = Reflect.apply(toLocal, this, [globalX, globalY]);
                    const link = paragraphLinkAt(s.links, point.x, point.y);
                    if (link !== undefined)
                        Reflect.apply(dispatch, this, [new Event(TextEvent.LINK, link)]);
                }
            ]);
            held = { holders: 0, stop };
            s.activations.set(type, held);
        }
        const binding = held;
        binding.holders++;
        let holding = true;
        const release = () => {
            if (!holding)
                return;
            holding = false;
            signal?.removeEventListener('abort', release);
            if (--binding.holders === 0 && s.activations.get(type) === binding) {
                s.activations.delete(type);
                binding.stop();
            }
        };
        try {
            signal?.addEventListener('abort', release, { once: true });
            // A signal that aborts while its listener is added has ended this hold already.
            if (signal?.aborted)
                release();
        }
        catch (cause) {
            release();
            throw cause;
        }
        return release;
    }
    dispose() {
        const s = stateOf(this);
        if (s.disposed)
            return;
        s.disposed = true;
        const committed = s.committed;
        s.committed = undefined;
        s.image = undefined;
        s.request = undefined;
        s.links = NO_LINKS;
        // The node's own listeners end with it; the activations it held are forgotten.
        s.activations.clear();
        // Scope closure cancels pending demand before native work can publish a late result.
        try {
            cancel(s, 'PARAGRAPH_DISPOSED');
        }
        finally {
            try {
                Reflect.apply(disposeContainer, this, []);
            }
            finally {
                committed?.lease.release();
            }
        }
    }
}
export function createParagraphNode(scope, cache) {
    return new ParagraphNode(scope, cache, creationToken);
}
