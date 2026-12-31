import { displayBatchOpen, setDisplayObservers } from './displayObserverPort.js';
import { assertLive, childLists, nodes, parents, roots, terminated } from './displayNodeState.js';
import { engineOf } from './engineAffinity.js';
import { EgretError } from './EgretError.js';
// Holding the returned stop function after disposal must not keep the scene or callbacks alive.
class Subscription {
    node;
    handlers;
    signal;
    constructor(node, handlers, signal) {
        this.node = node;
        this.handlers = handlers;
        this.signal = signal;
    }
    unsubscribe = () => {
        const { node, signal } = this;
        if (!node)
            return;
        this.node = undefined;
        this.signal = undefined;
        this.handlers = undefined;
        subscriptions--;
        const current = read(node);
        if (current?.length === 1)
            drop(node);
        else if (current) {
            const next = [];
            for (let i = 0; i < current.length; i++)
                if (current[i] !== this)
                    next[next.length] = current[i];
            put(node, next);
        }
        if (subscriptions === 0 && !first && !delivering)
            setDisplayObservers(undefined);
        try {
            signal?.removeEventListener('abort', this.unsubscribe);
        }
        catch (cause) {
            failure(node, cause, 'DISPLAY_OBSERVER_CLEANUP_FAILED');
        }
    };
}
// Use captured primitives for every read between the last validation and publication.
const registered = new WeakMap();
const read = registered.get.bind(registered);
const put = registered.set.bind(registered);
const drop = registered.delete.bind(registered);
const Table = Map;
const get = Function.call.bind(Map.prototype.get);
const set = Function.call.bind(Map.prototype.set);
const has = Function.call.bind(Map.prototype.has);
const parentOf = parents.get.bind(parents);
const childrenOf = childLists.get.bind(childLists);
const stageRoot = roots.has.bind(roots);
const dead = terminated.has.bind(terminated);
const freeze = Object.freeze;
const noop = () => { };
let subscriptions = 0;
let sequence = 0;
let notifications = 0;
let errors = 0;
let queuePeak = 0;
let pending = 0;
/** Read counters without retaining observed nodes or observer closures. */
export function getDisplayLifecycleStats() {
    return freeze({ notifications, errors, queuePeak, pending });
}
function failure(node, cause, code = 'DISPLAY_OBSERVER_FAILED') {
    errors++;
    try {
        engineOf(node)?.report({ code, cause, phase: 'display-tree', severity: 'error' });
    }
    catch {
        // A diagnostic has no authority over committed notifications or cleanup.
    }
}
function reportResult(node, result) {
    if (result != null &&
        (typeof result === 'object' || typeof result === 'function') &&
        'then' in result &&
        typeof result.then === 'function') {
        void Promise.resolve(result).catch((cause) => failure(node, cause));
        failure(node, new EgretError('ASYNC_EVENT_HANDLER'));
    }
}
let first;
let last;
let delivering = false;
let deferred = false;
let cascade = 0;
let limits;
const YIELD_AFTER = 128;
const MAX_FEEDBACK = 4096;
const MAX_QUEUED = 65536;
// An observer can repeatedly edit the tree. Reject runaway edits before mutation; never
// suppress the disposal of a node or drop the tail of an already committed change.
function admitEdit(reserved = 0) {
    if (delivering && (cascade >= MAX_FEEDBACK || pending + reserved >= MAX_QUEUED)) {
        const error = new EgretError('DISPLAY_OBSERVER_LIMIT');
        (limits ??= new WeakSet()).add(error);
        throw error;
    }
}
class Notices {
    optionalEdit;
    rows = [];
    next;
    commit = 0;
    constructor(optionalEdit = false) {
        this.optionalEdit = optionalEdit;
    }
    record(kind, node, oldParent, newParent, oldStage, newStage, reason) {
        const listeners = read(node);
        if (!listeners)
            return;
        if (kind !== 'disposed') {
            let i = 0;
            while (i < listeners.length && !listeners[i].handlers?.[kind])
                i++;
            if (i === listeners.length)
                return;
        }
        if (this.optionalEdit)
            admitEdit(this.rows.length);
        if (!this.commit)
            this.commit = ++sequence;
        const event = freeze({ kind, node, oldParent, newParent, oldStage, newStage, reason, commit: this.commit });
        this.rows[this.rows.length] = { event, listeners };
    }
    publish() {
        const count = this.rows.length;
        if (!count)
            return;
        // Charge at enqueue time, including edits produced in the same callback before its first return.
        if (delivering)
            cascade++;
        if (last)
            last.next = this;
        else
            first = this;
        last = this;
        pending += count;
        if (pending > queuePeak)
            queuePeak = pending;
        flush();
    }
}
function dispatch(row) {
    const { event, listeners } = row;
    // Every live listener is in the terminal snapshot. Release the table in one step.
    if (event.kind === 'disposed')
        drop(event.node);
    for (let i = 0; i < listeners.length; i++) {
        const subscription = listeners[i];
        if (!subscription.handlers)
            continue;
        const callback = subscription.handlers[event.kind];
        if (callback) {
            notifications++;
            try {
                reportResult(event.node, callback(event));
            }
            catch (cause) {
                // A thrown value may even be a revoked Proxy. Never inspect its prototype or properties.
                failure(event.node, cause, limits?.has(cause) ? 'DISPLAY_OBSERVER_LIMIT' : 'DISPLAY_OBSERVER_FAILED');
            }
        }
        if (event.kind === 'disposed')
            subscription.unsubscribe();
    }
}
function resume() {
    deferred = false;
    flush();
}
function flush() {
    if (delivering || deferred || displayBatchOpen())
        return;
    delivering = true;
    let feedback = 0;
    // A large scope teardown is not feedback. Defer only work produced by these callbacks.
    const tail = last;
    let reentered = false;
    try {
        while (first) {
            const batch = first;
            first = batch.next;
            if (!first)
                last = undefined;
            for (let i = 0; i < batch.rows.length; i++) {
                pending--;
                dispatch(batch.rows[i]);
            }
            if (batch === tail)
                reentered = true;
            if (reentered && first && ++feedback >= YIELD_AFTER) {
                deferred = true;
                void Promise.resolve().then(resume);
                break;
            }
        }
    }
    finally {
        delivering = false;
        if (!first) {
            cascade = 0;
            if (subscriptions === 0)
                setDisplayObservers(undefined);
        }
    }
}
// A removed node retains engine affinity. Only its actual ancestry determines stage membership.
function stageOf(node) {
    for (let n = node; n; n = parentOf(n)) {
        if (dead(n))
            break;
        if (stageRoot(n))
            return n;
    }
    return undefined;
}
/** Post-order leaves, pre-order enters. Walk each descendant at most once per transition. */
function membership(batch, root, before, after, from, to, reason, entering) {
    const stack = [root];
    const indices = [0];
    let top = 0;
    while (top >= 0) {
        const node = stack[top];
        const children = childrenOf(node);
        const index = indices[top];
        if (index === 0 && entering) {
            const parent = node === root ? undefined : parentOf(node);
            batch.record('addedToStage', node, node === root ? before : parent, node === root ? after : parent, from, to, reason);
        }
        if (children && index < children.length) {
            indices[top] = index + 1;
            stack[++top] = children[index];
            indices[top] = 0;
        }
        else {
            if (!entering) {
                const parent = node === root ? undefined : parentOf(node);
                batch.record('removedFromStage', node, node === root ? before : parent, node === root ? after : parent, from, to, reason);
            }
            top--;
        }
    }
}
function move(batch, node, after, reason) {
    const before = parentOf(node);
    if (before === after)
        return;
    const from = stageOf(before), to = stageOf(after);
    if (from && from !== to)
        membership(batch, node, before, after, from, to, reason, false);
    if (before)
        batch.record('detached', node, before, after, from, to, reason);
    if (after)
        batch.record('attached', node, before, after, from, to, reason);
    if (to && from !== to)
        membership(batch, node, before, after, from, to, reason, true);
}
function edge(node, parent, reason) {
    if (parentOf(node) === parent)
        return;
    const optional = reason === 'add' || reason === 'remove';
    if (optional)
        admitEdit();
    const batch = new Notices(optional);
    move(batch, node, parent, reason);
    return batch;
}
function clear(parent) {
    admitEdit();
    const batch = new Notices(true), list = childrenOf(parent);
    for (let i = 0; i < list.length; i++)
        move(batch, list[i], undefined, 'removeChildren');
    return batch;
}
function terminal(node) {
    const batch = new Notices();
    const before = parentOf(node);
    const from = stageOf(before);
    if (stageRoot(node)) {
        const children = childrenOf(node);
        for (let i = 0; i < children.length; i++)
            membership(batch, children[i], node, node, node, undefined, 'dispose', false);
    }
    else if (before)
        move(batch, node, undefined, 'dispose');
    batch.record('disposed', node, before, undefined, from, undefined, 'dispose');
    return batch;
}
// The UI can change both a row's parent and some of its descendants in one publication.
// Compare the old and proposed graphs. Skip unchanged sibling trees, and visit nested edits
// through their highest changed ancestor to avoid manufacturing extra leave/enter pairs.
function replace(rows, reason) {
    admitEdit();
    const batch = new Notices(true);
    const nextParents = new Table();
    const nextChildren = new Table();
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        set(nextChildren, row.parent, row.next);
        for (let j = 0; j < row.previous.length; j++)
            set(nextParents, row.previous[j], undefined);
    }
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        for (let j = 0; j < row.next.length; j++)
            set(nextParents, row.next[j], row.parent);
    }
    const nextParent = (node) => has(nextParents, node) ? get(nextParents, node) : parentOf(node);
    const destination = (node) => {
        for (let p = node; p; p = nextParent(p)) {
            if (dead(p))
                break;
            if (stageRoot(p))
                return p;
        }
        return undefined;
    };
    const changed = (node) => parentOf(node) !== nextParent(node);
    const record = (node, entering) => {
        if (!read(node))
            return;
        const before = parentOf(node), after = nextParent(node);
        const from = stageOf(before), to = destination(after);
        if (entering) {
            if (after && before !== after)
                batch.record('attached', node, before, after, from, to, reason);
            if (to && from !== to)
                batch.record('addedToStage', node, before, after, from, to, reason);
        }
        else {
            if (from && from !== to)
                batch.record('removedFromStage', node, before, after, from, to, reason);
            if (before && before !== after)
                batch.record('detached', node, before, after, from, to, reason);
        }
    };
    function visit(root, entering) {
        const getParent = entering ? nextParent : parentOf;
        for (let p = getParent(root); p; p = getParent(p))
            if (changed(p))
                return;
        const stack = [root];
        const indices = [0];
        let top = 0;
        while (top >= 0) {
            const node = stack[top];
            const parent = node;
            const list = (entering ? get(nextChildren, parent) : undefined) ?? childrenOf(parent);
            const index = indices[top];
            if (index === 0 && entering)
                record(node, true);
            if (list && index < list.length) {
                indices[top] = index + 1;
                stack[++top] = list[index];
                indices[top] = 0;
            }
            else {
                if (!entering)
                    record(node, false);
                top--;
            }
        }
    }
    // Detached roots may still contain changed edges. Include them on both sides.
    for (let pass = 0; pass < 2; pass++) {
        const entering = pass === 1;
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const list = entering ? row.next : row.previous;
            for (let j = 0; j < list.length; j++)
                if (changed(list[j]))
                    visit(list[j], entering);
        }
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const list = entering ? row.previous : row.next;
            for (let j = 0; j < list.length; j++) {
                const node = list[j];
                if ((entering ? nextParent(node) : parentOf(node)) === undefined)
                    visit(node, entering);
            }
        }
    }
    return batch;
}
const port = { edge, clear, terminal, replace, flush };
/**
 * Watch future changes to this node. A listener added during a notification never sees
 * earlier commits. The returned function and cancellation both stop observation immediately.
 */
export function observeDisplay(node, handlers, options = {}) {
    if (!nodes.has(node))
        throw new EgretError('INVALID_DISPLAY_OBJECT');
    assertLive(node);
    if (!handlers || typeof handlers !== 'object' || !options || typeof options !== 'object')
        throw new EgretError('DISPLAY_OBSERVER_INVALID');
    const captured = Object.create(null);
    let found = false;
    for (const key of ['attached', 'detached', 'addedToStage', 'removedFromStage', 'disposed']) {
        const handler = handlers[key];
        if (handler === undefined)
            continue;
        if (typeof handler !== 'function')
            throw new EgretError('DISPLAY_OBSERVER_INVALID');
        Object.defineProperty(captured, key, { value: handler });
        found = true;
    }
    if (!found)
        throw new EgretError('DISPLAY_OBSERVER_INVALID');
    const signal = options.signal;
    if (signal?.aborted)
        return noop;
    // Disposal itself is unconditional. Bound feedback that creates a new observer on each terminal event.
    admitEdit();
    assertLive(node);
    engineOf(node)?.assertOpen();
    const subscription = new Subscription(node, captured, signal);
    // Replace, never mutate, the list held by earlier notifications.
    const previous = read(node);
    put(node, previous ? [...previous, subscription] : [subscription]);
    subscriptions++;
    setDisplayObservers(port);
    try {
        signal?.addEventListener('abort', subscription.unsubscribe, { once: true });
        if (signal?.aborted)
            subscription.unsubscribe();
        assertLive(node);
    }
    catch (cause) {
        subscription.unsubscribe();
        throw new EgretError('EVENT_SUBSCRIPTION_FAILED', { cause });
    }
    return subscription.unsubscribe;
}
