// SPDX-License-Identifier: Apache-2.0
// Keyframe animation: tracks, clips and a mixer that blends any number of
// weighted actions onto a node hierarchy. Time is explicit; the mixer never
// reads a clock, so callers drive it from the Engine game clock.
import { World3DError, renderBuilds3D, requireCount3D, requireFinite3D } from './core3D.js';
import { quatNormalize } from './math3D.js';
import { Mesh3D } from './Mesh3D.js';
/** The most tracks, keys and actions animations hold. */
export const ANIMATION3D_LIMITS = Object.freeze({ maxTracks: 4096, maxKeys: 1048576, maxActions: 256 });
/** A named animation: its tracks and its length in seconds. */
export class AnimationClip3D {
    name;
    tracks;
    duration;
    constructor(name, tracks, duration) {
        if (typeof name !== 'string')
            throw new World3DError('WORLD3D_INPUT_INVALID', 'clip name');
        requireCount3D(tracks.length, 'tracks', ANIMATION3D_LIMITS.maxTracks);
        let end = 0;
        this.tracks = Object.freeze(tracks.map(input => {
            const times = Float32Array.from(input.times), values = Float32Array.from(input.values);
            const interpolation = input.interpolation ?? 'linear';
            requireCount3D(times.length, 'keys', ANIMATION3D_LIMITS.maxKeys);
            if (times.length === 0 || typeof input.targetName !== 'string')
                throw new World3DError('WORLD3D_INPUT_INVALID', 'track');
            for (let i = 0; i < times.length; i++) {
                if (!Number.isFinite(times[i]) || times[i] < 0 || (i > 0 && times[i] <= times[i - 1]))
                    throw new World3DError('WORLD3D_INPUT_INVALID', 'track times');
            }
            const perKey = values.length / times.length / (interpolation === 'cubic' ? 3 : 1);
            const fixed = input.path === 'quaternion' ? 4 : input.path === 'weights' ? perKey : 3;
            if (!Number.isSafeInteger(perKey) || perKey < 1 || perKey !== fixed)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'track values');
            end = Math.max(end, times[times.length - 1]);
            return Object.freeze({
                targetName: input.targetName,
                path: input.path,
                times,
                values,
                interpolation,
                size: perKey
            });
        }));
        this.name = name;
        this.duration = duration === undefined ? end : requireFinite3D(duration, 'clip duration');
    }
}
/** Makes a clip from its name and tracks; malformed tracks are refused. */
export function createAnimationClip3D(input) {
    return new AnimationClip3D(input.name ?? '', input.tracks, input.duration);
}
/** `quatSlerp` between two keys inside one array: a view per key would be thousands of short-lived objects a frame. */
function slerpKeys(out, values, a, b, t) {
    const ax = values[a], ay = values[a + 1], az = values[a + 2], aw = values[a + 3];
    let bx = values[b], by = values[b + 1], bz = values[b + 2], bw = values[b + 3], cosine = ax * bx + ay * by + az * bz + aw * bw;
    if (cosine < 0) {
        cosine = -cosine;
        bx = -bx;
        by = -by;
        bz = -bz;
        bw = -bw;
    }
    let s0 = 1 - t, s1 = t;
    if (1 - cosine > 1e-6) {
        const omega = Math.acos(cosine), sine = Math.sin(omega);
        s0 = Math.sin((1 - t) * omega) / sine;
        s1 = Math.sin(t * omega) / sine;
    }
    out[0] = s0 * ax + s1 * bx;
    out[1] = s0 * ay + s1 * by;
    out[2] = s0 * az + s1 * bz;
    out[3] = s0 * aw + s1 * bw;
}
/** Evaluate one track at `time` into `out`; `hint` caches the last key index. */
export function sampleAnimationTrack3D(track, time, out, hint) {
    sampleClock[0] = time;
    sampleAt(track, sampleClock, out, hint);
}
const sampleClock = new Float64Array(2);
// The time comes in an array because a number given to a call this large is boxed, once per track per frame.
function sampleAt(track, clock, out, hint) {
    const time = clock[0], times = track.times, values = track.values, size = track.size, last = times.length - 1;
    const cubic = track.interpolation === 'cubic', stride = cubic ? size * 3 : size, valueOffset = cubic ? size : 0;
    if (time <= times[0] || last === 0) {
        for (let i = 0; i < size; i++)
            out[i] = values[valueOffset + i];
        return;
    }
    if (time >= times[last]) {
        for (let i = 0; i < size; i++)
            out[i] = values[last * stride + valueOffset + i];
        return;
    }
    // Playback usually advances monotonically: try the cached interval, then
    // its successor, before falling back to binary search.
    let index = hint.index;
    if (!(index >= 0 && index < last && times[index] <= time && time < times[index + 1])) {
        if (index + 1 < last && times[index + 1] <= time && time < times[index + 2])
            index++;
        else {
            let low = 0, high = last;
            while (high - low > 1) {
                const middle = (low + high) >> 1;
                if (times[middle] <= time)
                    low = middle;
                else
                    high = middle;
            }
            index = low;
        }
        hint.index = index;
    }
    const t0 = times[index], span = times[index + 1] - t0, t = (time - t0) / span;
    const a = index * stride + valueOffset, b = a + stride;
    if (track.interpolation === 'step') {
        for (let i = 0; i < size; i++)
            out[i] = values[a + i];
    }
    else if (cubic) {
        // Hermite spline with glTF tangents scaled by the key interval.
        const t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = (t3 - 2 * t2 + t) * span, h01 = -2 * t3 + 3 * t2, h11 = (t3 - t2) * span;
        for (let i = 0; i < size; i++) {
            out[i] = h00 * values[a + i] + h10 * values[a + size + i] + h01 * values[b + i] + h11 * values[b - size + i];
        }
        if (track.path === 'quaternion')
            quatNormalize(out, out);
    }
    else if (track.path === 'quaternion') {
        slerpKeys(out, values, a, b, t);
    }
    else {
        for (let i = 0; i < size; i++)
            out[i] = values[a + i] + (values[b + i] - values[a + i]) * t;
    }
}
/** Accumulates weighted samples for one animated property of one node. */
class PropertyMix {
    target;
    path;
    size;
    accumulated;
    rest;
    weight = 0;
    #overlay;
    #hadOverlay = false;
    constructor(target, path, size) {
        this.target = target;
        this.path = path;
        this.size = size;
        this.accumulated = new Float32Array(size);
        this.rest = Float32Array.from(this.storage());
    }
    storage() {
        const target = this.target;
        if (this.path === 'position')
            return target.position;
        if (this.path === 'quaternion')
            return target.quaternion;
        if (this.path === 'scale')
            return target.scale;
        return target.morphWeights;
    }
    /** The weight is the second number of `clock`; the first is the time the sample was taken at. */
    add(sample, clock) {
        const weight = clock[1], accumulated = this.accumulated, size = this.size;
        if (this.weight === 0) {
            for (let i = 0; i < size; i++)
                accumulated[i] = sample[i] * weight;
        }
        else if (this.path === 'quaternion') {
            // Keep both rotations in the same hemisphere before the weighted sum.
            const sign = accumulated[0] * sample[0] +
                accumulated[1] * sample[1] +
                accumulated[2] * sample[2] +
                accumulated[3] * sample[3] <
                0
                ? -weight
                : weight;
            for (let i = 0; i < 4; i++)
                accumulated[i] += sample[i] * sign;
        }
        else {
            for (let i = 0; i < size; i++)
                accumulated[i] += sample[i] * weight;
        }
        this.weight += weight;
    }
    /** Allocated only for properties reached by an upper layer. */
    overlay() {
        return (this.#overlay ??= new PropertyMix(this.target, this.path, this.size));
    }
    /** Blend the base first, then let the masked layer fade against this frame's moving pose. */
    apply() {
        const upper = this.#overlay;
        if (this.weight === 0 && !upper?.weight && !this.#hadOverlay)
            return;
        const storage = this.storage();
        if (this.weight > 0)
            this.write(storage, this.rest);
        else if (storage.length >= this.rest.length)
            storage.set(this.rest);
        else
            storage.set(this.rest.subarray(0, storage.length));
        this.#hadOverlay = !!upper?.weight;
        if (upper?.weight)
            upper.write(storage, storage);
        if (this.path !== 'weights')
            this.target.markTransformDirty();
    }
    write(storage, base) {
        const weight = this.weight, accumulated = this.accumulated, size = Math.min(this.size, storage.length);
        if (weight < 1) {
            sampleClock[1] = 1 - weight;
            this.add(base, sampleClock);
        }
        const total = this.weight;
        if (this.path === 'quaternion') {
            const x = accumulated[0], y = accumulated[1], z = accumulated[2], w = accumulated[3], length = Math.sqrt(x * x + y * y + z * z + w * w);
            if (length === 0)
                quatNormalize(storage, accumulated);
            else {
                const inverse = 1 / length;
                storage[0] = x * inverse;
                storage[1] = y * inverse;
                storage[2] = z * inverse;
                storage[3] = w * inverse;
            }
        }
        else
            for (let i = 0; i < size; i++)
                storage[i] = accumulated[i] / total;
        this.weight = 0;
    }
    restore() {
        this.storage().set(this.rest.subarray(0, this.storage().length));
        if (this.path !== 'weights')
            this.target.markTransformDirty();
    }
}
// These reach into the classes below by private methods. A static block that hands the fields out would keep both classes
// in the bundle of every game, animated or not.
export const readPlayback3D = (action, out) => action['readPlayback'](out);
export const mixerActions3D = (mixer) => mixer['actions']();
/** One clip playing on a mixer: play, stop and reset it, fade it in or out, or cross-fade to another. */
export class AnimationAction3D {
    clip;
    /** Blend weight before fading is applied. */
    weight = 1;
    timeScale = 1;
    loop = 'repeat';
    /** Hold the last frame after a 'once' action ends instead of releasing the pose. */
    clampWhenFinished = false;
    paused = false;
    /** Invoked once when a non-repeating action reaches its end. */
    onFinished;
    #time = 0;
    #running = false;
    #direction = 1;
    #fadeFrom = 1;
    #fadeTo = 1;
    #fadeDuration = 0;
    #fadeElapsed = 0;
    #bound;
    #active;
    #from = 0;
    #to = 0;
    #fromRoundoff = 0;
    #toRoundoff = 0;
    #path = 'once';
    #played = 0;
    #playedFrom = 0;
    #playedTo = 0;
    #playedTime = 0;
    /** @internal Created by AnimationMixer3D.clipAction(). */
    constructor(clip, bound) {
        this.clip = clip;
        this.#bound = this.#active = bound;
    }
    readPlayback(out) {
        out.from = this.#playedFrom;
        out.to = this.#playedTo;
        out.time = this.#playedTime;
        out.loop = this.#path;
        out.weight = this.#played;
        out.overlay = this.#active !== this.#bound;
        out.tracks = this.#active;
    }
    /**
     * Blend this clip over the base actions only on named subtrees. A weight of 1 overrides
     * the moving base pose there. Omit the mask to restore ordinary weighted blending.
     * The subtree membership is captured now, so there is no per-frame bone lookup.
     */
    setOverlay(roots) {
        if (roots === undefined) {
            this.#active = this.#bound;
            return this;
        }
        if (!Array.isArray(roots))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'overlay roots');
        requireCount3D(roots.length, 'overlay roots', ANIMATION3D_LIMITS.maxTracks);
        const names = new Set();
        for (const name of roots) {
            if (typeof name !== 'string' || name.length === 0)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'overlay root');
            names.add(name);
        }
        const selected = [];
        for (const binding of this.#bound) {
            for (let node = binding.mix.target; node; node = node.parent) {
                if (!names.has(node.name))
                    continue;
                selected.push({ ...binding, mix: binding.mix.overlay() });
                break;
            }
        }
        this.#active = selected;
        return this;
    }
    /**
     * Number of times playback reached this clip time (seconds) in the most recent update.
     * The start is excluded, the arrival included. A seek or reset clears the interval.
     * Calling this again reads the same count. Even a long frame costs constant time.
     */
    markerCrossings(seconds) {
        const time = requireFinite3D(seconds, 'marker'), duration = this.clip.duration, from = this.#from, to = this.#to;
        if (time < 0 || time > duration)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'marker');
        if (from === to || duration <= 0)
            return 0;
        if (this.#path === 'once')
            return Number(to > from ? from < time && time <= to : to <= time && time < from);
        // Count whole periods separately. Compare the same folded endpoint here and at the next
        // update's start: (1.2 - 0.2) is exactly 1, but 1.2 % 1 is just below 0.2.
        const pingpong = this.#path === 'pingpong', forward = to > from, period = pingpong ? 2 * duration : duration, remainder = to % period, periods = Math.round((to - remainder) / period) - Number(remainder < 0), reflected = pingpong && (remainder < 0 ? remainder + period : remainder) > duration;
        // At a repeat seam use the arriving endpoint. A ping-pong turn is one visit.
        const interior = time > 0 && time < duration, visits = pingpong && interior ? 2 : 1, marker = !pingpong && !interior ? (forward ? duration : 0) : time;
        // Roundoff is relative to the clip, never a fixed number of seconds. Do not merge close
        // markers with either turn, even when the whole clip is shorter than machine epsilon.
        const reached = (at, error, reverse = false) => {
            const tolerance = interior
                ? Math.min(Math.max(error, Number.EPSILON * period), marker / 2, (duration - marker) / 2)
                : error;
            const distance = reverse ? marker - at : at - marker;
            return Number(forward ? distance >= -tolerance : distance > tolerance);
        };
        const end = reflected
            ? Number(marker < duration) + reached(this.#time, this.#toRoundoff, true)
            : reached(this.#time, this.#toRoundoff);
        return Math.abs(periods * visits + end - reached(from, this.#fromRoundoff));
    }
    get time() {
        return this.#time;
    }
    set time(value) {
        this.#time = Math.max(0, Math.min(this.clip.duration, requireFinite3D(value, 'time')));
        this.#from = this.#to = this.#fromRoundoff = this.#toRoundoff = 0;
    }
    get isRunning() {
        return this.#running;
    }
    /** Weight actually applied this frame, including any fade in progress. */
    get effectiveWeight() {
        if (!this.#running)
            return 0;
        const fade = this.#fadeDuration > 0
            ? this.#fadeFrom + (this.#fadeTo - this.#fadeFrom) * Math.min(1, this.#fadeElapsed / this.#fadeDuration)
            : this.#fadeTo;
        return this.weight * fade;
    }
    play() {
        this.#running = true;
        return this;
    }
    /** Stop contributing and rewind. */
    stop() {
        this.#running = false;
        return this.reset();
    }
    reset() {
        this.#time = 0;
        this.#from = this.#to = this.#fromRoundoff = this.#toRoundoff = 0;
        this.#direction = 1;
        this.paused = false;
        this.#fadeFrom = this.#fadeTo = 1;
        this.#fadeDuration = this.#fadeElapsed = 0;
        return this;
    }
    fadeIn(seconds) {
        return this.fade(0, 1, seconds);
    }
    fadeOut(seconds) {
        return this.fade(this.currentFade(), 0, seconds);
    }
    /** Fade this action out while fading `next` in over the same interval. */
    crossFadeTo(next, seconds) {
        this.fadeOut(seconds);
        next.reset().play().fadeIn(seconds);
        return this;
    }
    currentFade() {
        return this.#fadeDuration > 0
            ? this.#fadeFrom + (this.#fadeTo - this.#fadeFrom) * Math.min(1, this.#fadeElapsed / this.#fadeDuration)
            : this.#fadeTo;
    }
    fade(from, to, seconds) {
        this.#fadeFrom = from;
        this.#fadeTo = to;
        this.#fadeDuration = Math.max(0, requireFinite3D(seconds, 'fade seconds'));
        this.#fadeElapsed = 0;
        if (this.#fadeDuration === 0)
            this.#fadeFrom = to;
        return this;
    }
    /**
     * @internal Advance time and add this action's samples to the property mixes. Without `pose`, time, fades and the
     * end still advance but nothing is sampled, as when the mixer's meshes were not drawn.
     */
    advance(delta, scratch, pose = true) {
        this.#from = this.#to = this.#time;
        this.#played = 0;
        if (!this.#running)
            return;
        const duration = this.clip.duration;
        let finished = false;
        if (!this.paused) {
            if (this.#fadeDuration > 0) {
                this.#fadeElapsed += Math.abs(delta);
                // A completed fade-out retires the action.
                if (this.#fadeElapsed >= this.#fadeDuration && this.#fadeTo === 0) {
                    this.#running = false;
                    return;
                }
            }
            let time = requireFinite3D(this.#time + delta * this.timeScale * this.#direction, 'playback time');
            this.#path = this.loop;
            this.#to = time;
            this.#fromRoundoff = this.#toRoundoff;
            if (time !== this.#time)
                this.#toRoundoff =
                    Number.EPSILON *
                        4 *
                        (time < 0 || time > duration ? Math.max(duration, Math.abs(time)) : Math.abs(time - this.#time));
            if (duration <= 0)
                time = 0;
            else if (this.loop === 'repeat') {
                time %= duration;
                if (time < 0)
                    time += duration;
            }
            else if (this.loop === 'pingpong') {
                if (time > duration || time < 0) {
                    const period = 2 * duration;
                    let phase = time % period;
                    if (phase < 0)
                        phase += period;
                    // Exact turns retain the arriving direction until playback moves past them.
                    if (phase > duration || (phase === duration && time < 0) || (phase === 0 && time > 0))
                        this.#direction = -this.#direction;
                    time = phase > duration ? period - phase : phase;
                }
            }
            else if (time >= duration || time < 0) {
                time = time < 0 ? 0 : duration;
                finished = true;
            }
            if (this.loop === 'once')
                this.#to = time;
            this.#time = time;
        }
        const weight = (this.#played = this.effectiveWeight);
        this.#playedFrom = this.#from;
        this.#playedTo = this.#to;
        this.#playedTime = this.#time;
        if (weight > 0 && pose) {
            sampleClock[0] = this.#time;
            sampleClock[1] = weight;
            for (const bound of this.#active) {
                sampleAt(bound.track, sampleClock, scratch, bound.hint);
                bound.mix.add(scratch, sampleClock);
            }
        }
        if (finished) {
            if (this.clampWhenFinished)
                this.paused = true;
            else
                this.#running = false;
            this.onFinished?.(this);
        }
    }
}
/** Plays clips on the subtree under `root`, blending concurrent actions by weight. */
export class AnimationMixer3D {
    root;
    timeScale = 1;
    /**
     * Leave the pose unwritten while none of the meshes this mixer moves was drawn since its last update, by any render
     * list: in a view, a reflection or a shadow map. Time, fades and `onFinished` still advance, so the first update
     * after a mesh is drawn again writes the right pose. Off by default. A mixer that moves no mesh, such as one that
     * animates a camera, a light or an empty node, always writes; so does an update with no build since the last one.
     * The meshes are found under `root` when an action is made: a mesh that is a target or lies below one, and a skinned
     * mesh whose skeleton has such a bone.
     */
    cullWhenNotDrawn = false;
    #mixes = new Map();
    #actions = new Map();
    #scratch = new Float32Array(16);
    #driven;
    // Render-list builds counted at the last update, -1 before it.
    #updatedAt = -1;
    #culled = false;
    constructor(root) {
        this.root = root;
    }
    actions() {
        return this.#actions;
    }
    /** True when the last update left the pose unwritten because none of the mixer's meshes had been drawn. */
    get isCulled() {
        return this.#culled;
    }
    /** Create (or return the existing) action for a clip. Tracks whose target is missing are skipped. */
    clipAction(clip) {
        const existing = this.#actions.get(clip);
        if (existing)
            return existing;
        requireCount3D(this.#actions.size + 1, 'actions', ANIMATION3D_LIMITS.maxActions);
        const names = new Map();
        this.root.traverse(object => {
            if (object.name && !names.has(object.name))
                names.set(object.name, object);
        });
        const bound = [];
        for (const track of clip.tracks) {
            const target = names.get(track.targetName);
            if (!target)
                continue;
            if (track.path === 'weights') {
                if (!(target instanceof Mesh3D))
                    continue;
                target.syncMorphWeights();
                if (target.morphWeights.length < track.size)
                    continue;
            }
            const key = target.id + ':' + track.path;
            let mix = this.#mixes.get(key);
            if (!mix)
                this.#mixes.set(key, (mix = new PropertyMix(target, track.path, track.size)));
            if (track.size > this.#scratch.length)
                this.#scratch = new Float32Array(track.size);
            bound.push({ track, mix, hint: { index: 0 } });
        }
        const action = new AnimationAction3D(clip, bound);
        this.#actions.set(clip, action);
        this.#driven = undefined;
        return action;
    }
    /** Advance every running action by `deltaSeconds` and write the blended pose; see `cullWhenNotDrawn`. */
    update(deltaSeconds) {
        const delta = requireFinite3D(deltaSeconds, 'deltaSeconds') * this.timeScale;
        const builds = renderBuilds3D(), since = this.#updatedAt;
        this.#updatedAt = builds;
        // Without a build since the last update there is no frame to judge by.
        const culled = this.cullWhenNotDrawn && since >= 0 && builds !== since && !this.drawnAfter(since);
        this.#culled = culled;
        for (const action of this.#actions.values())
            action.advance(delta, this.#scratch, !culled);
        if (!culled)
            for (const mix of this.#mixes.values())
                mix.apply();
    }
    /** Whether a mesh this mixer moves was drawn by a build after `build`; true when it moves none. */
    drawnAfter(build) {
        const meshes = (this.#driven ??= this.drivenMeshes());
        if (meshes.length === 0)
            return true;
        for (let i = 0; i < meshes.length; i++)
            if (meshes[i].lastDrawnBuild > build)
                return true;
        return false;
    }
    /** Meshes under the root that a bound property moves: targets and what lies below them, and skins on such bones. */
    drivenMeshes() {
        const moved = new Set();
        for (const mix of this.#mixes.values())
            if (!moved.has(mix.target))
                mix.target.traverse(object => void moved.add(object));
        const meshes = [];
        this.root.traverse(object => {
            if (!(object instanceof Mesh3D))
                return;
            if (moved.has(object) || object.skeleton?.bones.some(bone => moved.has(bone)))
                meshes.push(object);
        });
        return meshes;
    }
    stopAll() {
        for (const action of this.#actions.values())
            action.stop();
    }
    /** Stop every action and restore the pose captured when each property was first bound. */
    restorePose() {
        this.stopAll();
        for (const mix of this.#mixes.values())
            mix.restore();
    }
    /** Forget an action so its clip can be collected. */
    uncache(clip) {
        this.#actions.delete(clip);
    }
}
