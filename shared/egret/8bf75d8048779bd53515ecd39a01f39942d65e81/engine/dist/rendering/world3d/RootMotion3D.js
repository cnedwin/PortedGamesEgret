// SPDX-License-Identifier: Apache-2.0
// Takes the travel and the turn that a clip keys on its root bone off the bone and hands them to the game, frame by
// frame, so the character itself moves as far as its feet say. A clip's root at a time is a motion on the ground
// (a turn about up and a move) followed by what stays on the bone; the first frame's motion is none. A loop goes on
// from where the last pass ended, so the step over a seam is as long as any other. Clips blend by the weights the
// mixer used, for the motion and for what stays on the bone alike.
import { AnimationMixer3D, AnimationClip3D, mixerActions3D, readPlayback3D, sampleAnimationTrack3D } from './Animation3D.js';
import { quatMultiply, vec3Add, vec3Set, vec3TransformDirection, vec3TransformQuat } from './math3D.js';
import { Object3D } from './Object3D.js';
import { findJoint3D, invalidPose3D, quatConjugate, normalizeTurn3D } from './poseMath3D.js';
const createSum = () => ({
    position: new Float64Array(3),
    rotation: new Float64Array(4),
    motion: new Float64Array(4),
    positionWeight: 0,
    rotationWeight: 0,
    weight: 0
});
const wrap = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
/** out = a then b, b taken in the frame a ends in. */
function compose(out, a, b) {
    const c = Math.cos(a[3]), s = Math.sin(a[3]), x = b[0], z = b[2], turn = a[3] + b[3];
    out[0] = a[0] + c * x + s * z;
    out[1] = a[1] + b[1];
    out[2] = a[2] - s * x + c * z;
    out[3] = turn;
}
/** out = the motion that leads from a to b, in the frame of a. */
function between(out, a, b) {
    const c = Math.cos(a[3]), s = Math.sin(a[3]), x = b[0] - a[0], z = b[2] - a[2], y = b[1] - a[1], turn = wrap(b[3] - a[3]);
    out[0] = c * x - s * z;
    out[1] = y;
    out[2] = s * x + c * z;
    out[3] = turn;
}
/** The travel and turn of a character's clips, taken off its root bone. Update it right after the mixer. */
export class RootMotion3D {
    mixer;
    bone;
    /** How far the last update moved the character, in its own axes and units before the move. */
    deltaPosition = new Float64Array(3);
    /** How far the last update turned the character about its up axis, in radians. */
    deltaTurn = 0;
    #parts;
    #clipParts = new Map();
    #sources = new WeakMap();
    // The nodes between the character and the bone, such as the armature a file wraps its bones in.
    #frameTurn = new Float64Array(4);
    #frameInverse = new Float64Array(4);
    #frameOffset = new Float64Array(3);
    #frameScale;
    #restPosition = new Float64Array(3);
    #restRotation = new Float64Array(4);
    #lower = createSum();
    #upper = createSum();
    #playback = {
        from: 0,
        to: 0,
        time: 0,
        loop: 'once',
        weight: 0,
        overlay: false,
        tracks: []
    };
    // Weights tracks aside, no track is longer than four numbers.
    #sample = new Float32Array(4);
    #position = new Float64Array(3);
    #rotation = new Float64Array(4);
    #scratch = new Float64Array(4);
    #start = new Float64Array(4);
    #end = new Float64Array(4);
    #passes = new Float64Array(4);
    #power = new Float64Array(4);
    constructor(mixer, options) {
        if (!(mixer instanceof AnimationMixer3D))
            invalidPose3D('root motion mixer');
        if (!options || typeof options !== 'object')
            invalidPose3D('root motion options');
        const root = mixer.root, bone = findJoint3D(root, options.bone, 'root motion bone');
        this.mixer = mixer;
        this.bone = bone;
        this.#parts = {
            horizontal: options.horizontal ?? true,
            vertical: options.vertical ?? false,
            turn: options.turn ?? true
        };
        const turn = this.#frameTurn, offset = this.#frameOffset;
        turn[3] = 1;
        let scale = 1, node = bone.parent;
        for (; node && node !== root; node = node.parent) {
            const s = node.scale;
            if (!(s[0] > 0) || s[0] !== s[1] || s[0] !== s[2])
                invalidPose3D('root motion requires positive uniform scale above the bone');
            offset[0] *= s[0];
            offset[1] *= s[0];
            offset[2] *= s[0];
            vec3TransformQuat(offset, offset, node.quaternion);
            offset[0] += node.position[0];
            offset[1] += node.position[1];
            offset[2] += node.position[2];
            quatMultiply(turn, node.quaternion, turn);
            scale *= s[0];
        }
        if (node !== root)
            invalidPose3D('the root motion bone must be below the root of the mixer');
        normalizeTurn3D(turn, turn);
        quatConjugate(this.#frameInverse, turn);
        this.#frameScale = scale;
        this.#placeInCharacter(this.#restPosition, bone.position);
        this.#turnInCharacter(this.#restRotation, bone.quaternion);
    }
    /** Take other parts from one clip than from the rest, such as the rise of a jump. Call it before the clip plays. */
    setClipParts(clip, parts) {
        if (!(clip instanceof AnimationClip3D) || !parts || typeof parts !== 'object')
            invalidPose3D('root motion clip parts');
        this.#clipParts.set(clip, { ...parts });
        const action = mixerActions3D(this.mixer).get(clip);
        if (action)
            this.#sources.delete(action);
        return this;
    }
    /** Work out this frame's motion and take it off the bone. Call it once after every update of the mixer. */
    update(_deltaSeconds) {
        const lower = this.#lower, upper = this.#upper, playback = this.#playback, delta = this.deltaPosition;
        this.#clear(lower);
        this.#clear(upper);
        for (const action of mixerActions3D(this.mixer).values()) {
            readPlayback3D(action, playback);
            if (playback.weight > 0)
                this.#add(action, playback.overlay ? upper : lower);
        }
        // Weights that sum to less than one leave the rest to the bone's rest pose, which does not travel.
        const share = 1 / Math.max(1, lower.weight), over = Math.min(1, upper.weight), overShare = 1 / Math.max(1, upper.weight), a = lower.motion, b = upper.motion;
        for (let i = 0; i < 3; i++)
            delta[i] = a[i] * share * (1 - over) + b[i] * overShare;
        this.deltaTurn = a[3] * share * (1 - over) + b[3] * overShare;
        // A culled mixer did not write its pose, so the bone still holds an earlier frame without its motion.
        if (!this.mixer.isCulled)
            this.#write(lower, upper);
    }
    /** Nothing to undo: the mixer writes the whole of the bone's pose on every update. */
    restore() { }
    /** Move and turn the character by the last update. Defaults to the root of the mixer. */
    applyTo(character = this.mixer.root) {
        const move = this.#position, delta = this.deltaPosition, turn = this.#rotation, scale = character.scale, position = character.position;
        vec3Set(move, delta[0] * scale[0], delta[1] * scale[1], delta[2] * scale[2]);
        vec3TransformQuat(move, move, character.quaternion);
        position[0] += move[0];
        position[1] += move[1];
        position[2] += move[2];
        turn[0] = turn[2] = 0;
        turn[1] = Math.sin(this.deltaTurn / 2);
        turn[3] = Math.cos(this.deltaTurn / 2);
        quatMultiply(turn, character.quaternion, turn);
        character.setQuaternion(turn[0], turn[1], turn[2], turn[3]);
    }
    /** The last update's travel in world space, for a character that a physics capsule moves. Read it before turning. */
    worldDelta(out) {
        this.mixer.root.updateWorldMatrix();
        return vec3TransformDirection(out, this.deltaPosition, this.mixer.root.matrixWorld);
    }
    #clear(sum) {
        sum.weight = sum.positionWeight = sum.rotationWeight = 0;
        sum.position.fill(0);
        sum.rotation.fill(0);
        sum.motion.fill(0);
    }
    #placeInCharacter(out, local) {
        const scale = this.#frameScale;
        vec3Set(out, local[0] * scale, local[1] * scale, local[2] * scale);
        vec3TransformQuat(out, out, this.#frameTurn);
        vec3Add(out, out, this.#frameOffset);
    }
    #turnInCharacter(out, local) {
        quatMultiply(out, this.#frameTurn, local);
        normalizeTurn3D(out, out);
    }
    /** The bone at a clip time, in the character's space, into #position and #rotation. */
    #bone(source, time) {
        const sample = this.#sample, position = this.#position, rotation = this.#rotation;
        if (source.position) {
            sampleAnimationTrack3D(source.position, time, sample, source.positionHint);
            this.#placeInCharacter(position, sample);
        }
        else
            position.set(this.#restPosition);
        if (source.rotation) {
            sampleAnimationTrack3D(source.rotation, time, sample, source.rotationHint);
            this.#turnInCharacter(rotation, sample);
        }
        else
            rotation.set(this.#restRotation);
    }
    /** The motion at a clip time inside one pass. Leaves the bone in #position and #rotation. */
    #motion(out, source, time) {
        this.#bone(source, time);
        const position = this.#position, first = source.firstPosition;
        let turn = 0;
        if (source.turn) {
            // The part of the turn since the first frame that is about up; how the bone's own axes point does not matter.
            const away = this.#scratch;
            quatMultiply(away, this.#rotation, source.firstInverse);
            if (away[1] * away[1] + away[3] * away[3] > 1e-12)
                turn = wrap(2 * Math.atan2(away[1], away[3]));
        }
        out[0] = out[1] = out[2] = 0;
        out[3] = turn;
        if (source.horizontal) {
            const c = Math.cos(turn), s = Math.sin(turn);
            out[0] = position[0] - (c * first[0] + s * first[2]);
            out[2] = position[2] - (c * first[2] - s * first[0]);
        }
        if (source.vertical)
            out[1] = position[1] - first[1];
    }
    /** The motion at an unfolded time, going on over the seams of a loop. */
    #travel(out, source, time, duration, loop) {
        if (duration <= 0 || loop === 'once')
            return this.#motion(out, source, duration <= 0 ? 0 : time);
        if (loop === 'pingpong') {
            const period = 2 * duration, phase = time - Math.floor(time / period) * period;
            return this.#motion(out, source, phase > duration ? period - phase : phase);
        }
        const passes = Math.floor(time / duration);
        this.#motion(out, source, Math.min(Math.max(time - passes * duration, 0), duration));
        if (passes === 0)
            return;
        // The motion of a whole number of passes, by squaring: a long frame over a short clip costs no more.
        const all = this.#passes, power = this.#power;
        all.fill(0);
        if (passes > 0)
            power.set(source.pass);
        else
            between(power, source.pass, all);
        for (let left = Math.abs(passes); left > 0; left = Math.floor(left / 2)) {
            if (left % 2 === 1)
                compose(all, all, power);
            compose(power, power, power);
        }
        compose(out, all, out);
    }
    #source(action) {
        const tracks = this.#playback.tracks;
        let source = this.#sources.get(action);
        if (source?.tracks === tracks)
            return source;
        const parts = this.#clipParts.get(action.clip);
        source = {
            tracks,
            position: undefined,
            rotation: undefined,
            positionHint: { index: 0 },
            rotationHint: { index: 0 },
            horizontal: parts?.horizontal ?? this.#parts.horizontal,
            vertical: parts?.vertical ?? this.#parts.vertical,
            turn: parts?.turn ?? this.#parts.turn,
            firstPosition: new Float64Array(3),
            firstInverse: new Float64Array(4),
            pass: new Float64Array(4)
        };
        for (const { track, mix } of tracks)
            if (mix.target === this.bone) {
                if (track.path === 'position')
                    source.position = track;
                else if (track.path === 'quaternion')
                    source.rotation = track;
            }
        this.#bone(source, 0);
        source.firstPosition.set(this.#position);
        quatConjugate(source.firstInverse, this.#rotation);
        this.#motion(source.pass, source, action.clip.duration);
        this.#sources.set(action, source);
        return source;
    }
    #add(action, sum) {
        const source = this.#source(action);
        if (!source.position && !source.rotation)
            return;
        const { from, to, loop, weight } = this.#playback, duration = action.clip.duration, start = this.#start, end = this.#end, motion = sum.motion;
        if (from !== to) {
            this.#travel(start, source, from, duration, loop);
            this.#travel(end, source, to, duration, loop);
            between(start, start, end);
            for (let i = 0; i < 4; i++)
                motion[i] += start[i] * weight;
        }
        sum.weight += weight;
        // What stays on the bone at the time now shown: the bone with this pass's motion undone.
        this.#motion(end, source, this.#playback.time);
        const position = this.#position, rotation = this.#rotation, c = Math.cos(end[3]), s = Math.sin(end[3]), x = position[0] - end[0], z = position[2] - end[2];
        if (source.position || source.turn) {
            sum.position[0] += (c * x - s * z) * weight;
            sum.position[1] += (position[1] - end[1]) * weight;
            sum.position[2] += (s * x + c * z) * weight;
            sum.positionWeight += weight;
        }
        if (source.rotation) {
            const back = this.#scratch;
            back[0] = back[2] = 0;
            back[1] = -Math.sin(end[3] / 2);
            back[3] = Math.cos(end[3] / 2);
            quatMultiply(rotation, back, rotation);
            this.#mix(sum, rotation, weight);
        }
    }
    #mix(sum, rotation, weight) {
        const all = sum.rotation, same = all[0] * rotation[0] + all[1] * rotation[1] + all[2] * rotation[2] + all[3] * rotation[3], sign = same < 0 ? -weight : weight;
        for (let i = 0; i < 4; i++)
            all[i] += rotation[i] * sign;
        sum.rotationWeight += weight;
    }
    /** Blend one sum over `position` and `rotation`, as the mixer blends its own properties. */
    #settle(sum, position, rotation) {
        const at = sum.position;
        if (sum.positionWeight > 0) {
            const rest = Math.max(0, 1 - sum.positionWeight), total = sum.positionWeight + rest;
            for (let i = 0; i < 3; i++)
                position[i] = (at[i] + position[i] * rest) / total;
        }
        if (sum.rotationWeight > 0) {
            if (sum.rotationWeight < 1)
                this.#mix(sum, rotation, 1 - sum.rotationWeight);
            normalizeTurn3D(rotation, sum.rotation);
        }
    }
    #write(lower, upper) {
        const moves = lower.positionWeight > 0 || upper.positionWeight > 0, turns = lower.rotationWeight > 0 || upper.rotationWeight > 0;
        if (!moves && !turns)
            return;
        const position = this.#position, rotation = this.#rotation, bone = this.bone, inverse = this.#frameInverse, offset = this.#frameOffset;
        position.set(this.#restPosition);
        rotation.set(this.#restRotation);
        this.#settle(lower, position, rotation);
        this.#settle(upper, position, rotation);
        if (moves) {
            for (let i = 0; i < 3; i++)
                position[i] -= offset[i];
            vec3TransformQuat(position, position, inverse);
            for (let i = 0; i < 3; i++)
                bone.position[i] = position[i] / this.#frameScale;
        }
        if (turns) {
            quatMultiply(rotation, inverse, rotation);
            normalizeTurn3D(bone.quaternion, rotation);
        }
        bone.markTransformDirty();
    }
}
/** Take travel and turning off a mixer's root bone, for the game to move the character by. */
export function createRootMotion3D(mixer, options) {
    return new RootMotion3D(mixer, options);
}
