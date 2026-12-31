// SPDX-License-Identifier: Apache-2.0
// The bookkeeping both shared Hosts keep for their kept 2D layers: the slot behind each handle, the revision a slot
// shows, the frames that pin a revision, and the revisions waiting to be released. It makes no native call; each Host
// releases a revision and refuses in its own way.
import { EgretError } from '@egret/runtime';
import { targetSamples } from '#egret-textured-frame-state';
import { deferred } from './sharedHostDeferred.js';
export class SharedLayerLedger2D {
    /** The slot behind each live handle. */
    slots = new Map();
    /** Revisions no slot shows and no frame samples, which the Host releases when it next sweeps. */
    garbage = new Set();
    // Samples in painter order pin the exact revision for the duration of this submission.
    sampled;
    accepts(frame) {
        if (frame.targetProfile === undefined)
            return true;
        if (frame.targetProfile !== 'egret.target2d/1')
            return false;
        for (const command of frame.commands) {
            if (command.kind !== 'rect' || command.target2D === undefined)
                continue;
            const surface = targetSamples.get(command.target2D);
            if (surface?.state !== 'ready' || !this.slots.has(surface))
                return false;
        }
        return true;
    }
    sample(record, token) {
        const handle = targetSamples.get(token);
        const revision = handle && this.slots.get(handle)?.ready;
        if (!revision?.retained)
            throw new EgretError('RENDER_TARGET_STALE');
        const registry = (this.sampled ??= new WeakMap());
        let held = registry.get(record);
        if (!held)
            registry.set(record, (held = new Set()));
        if (!held.has(revision)) {
            held.add(revision);
            revision.pins++;
        }
        return revision;
    }
    releaseSamples(record) {
        const held = this.sampled?.get(record);
        if (!held)
            return;
        this.sampled.delete(record);
        for (const revision of held)
            this.unpin(revision);
    }
    /** Only the previous, unpublished back buffer of a two-image target may be overwritten. */
    charge(write, bytes, target) {
        write.target = target;
        write.reuse = target && write.slot.ready?.pins === 0;
        return write.reuse ? bytes : 0;
    }
    recycle(write) {
        const value = write.slot.ready;
        if (!write.reuse || !value || value.pins !== 0)
            return;
        write.slot.ready = undefined;
        value.retained = false;
        value.pins = 1;
        write.revision = value;
        return value;
    }
    /** A slot for a new handle, which the Host puts in `slots` once the handle is made. */
    open() {
        return { ready: undefined, pending: undefined, wasReady: false, disposed: false };
    }
    /** What a handle tells of its slot; `ready` says whether a revision is ready on the Host as it is. */
    state(slot, hostState, ready) {
        if (slot.disposed || hostState === 'closing' || hostState === 'closed')
            return 'disposed';
        if (hostState === 'active' && ready(slot.ready))
            return 'ready';
        return slot.wasReady ? 'stale' : 'empty';
    }
    /** How many slots show a ready revision and how many bake one, with the bytes the Host keeps for them. */
    status(ready, residentBytes) {
        let readyLayers = 0, pendingLayers = 0;
        for (const slot of this.slots.values()) {
            if (ready(slot.ready))
                readyLayers++;
            if (slot.pending)
                pendingLayers++;
        }
        return Object.freeze({ readyLayers, pendingLayers, residentBytes });
    }
    /** Starts a bake of a slot; a refusal before its frame is submitted leaves the slot as it was. */
    write(slot, port) {
        const done = deferred();
        const write = { slot, done, submitted: false, short: false, revision: undefined };
        try {
            if (slot.disposed)
                throw port.disposed();
            port.admit();
            if (slot.pending)
                throw port.pending();
            slot.pending = write;
            port.render(write);
        }
        catch (cause) {
            if (!write.submitted && slot.pending === write)
                slot.pending = undefined;
            done.reject(cause);
        }
        return done.promise;
    }
    /**
     * Disposes a handle's slot: its bake is refused with `disposed()` and its revision let go of. Gives false when the
     * slot was disposed already, so that the Host sweeps only once.
     */
    retire(handle, slot, disposed) {
        if (slot.disposed)
            return false;
        slot.disposed = true;
        this.slots.delete(handle);
        slot.pending?.done.reject(disposed());
        this.drop(slot);
        return true;
    }
    /** The slot lets go of its ready revision; the revision is released once no frame samples it. */
    drop(slot) {
        const revision = slot.ready;
        slot.ready = undefined;
        if (revision) {
            revision.retained = false;
            if (revision.pins === 0)
                this.garbage.add(revision);
        }
    }
    /** Every slot lets go of its ready revision, as when the Host closes or loses what baked them. */
    dropAll() {
        for (const slot of this.slots.values())
            this.drop(slot);
    }
    /** A frame that sampled a revision, or baked it, lets go of it. */
    unpin(revision) {
        revision.pins--;
        if (revision.pins === 0 && !revision.retained)
            this.garbage.add(revision);
    }
    /** A bake's revision becomes the one its slot shows. Frames that sample the old revision keep their own pins. */
    publish(slot, revision) {
        this.drop(slot);
        revision.retained = true;
        slot.ready = revision;
        slot.wasReady = true;
    }
}
