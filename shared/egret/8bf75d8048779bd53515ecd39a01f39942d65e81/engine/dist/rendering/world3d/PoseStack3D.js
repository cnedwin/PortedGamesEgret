// SPDX-License-Identifier: Apache-2.0
// Runs what adjusts a sampled pose in one fixed order, and undoes it in the reverse order before the next sample.
// Each step only knows the pose it was given, so undoing in any other order leaves corrections on joints no clip
// writes, and they add up frame by frame.
import { requireFinite3D } from './core3D.js';
import { invalidPose3D } from './poseMath3D.js';
/** One character's pose for a frame: a mixer or a state machine, then its steps in the order given. */
export class PoseStack3D {
    steps;
    #source;
    constructor(source, steps) {
        if (typeof source?.update !== 'function')
            invalidPose3D('pose source must be a mixer or a state machine');
        if (!Array.isArray(steps))
            invalidPose3D('pose steps');
        for (const step of steps)
            if (typeof step?.update !== 'function' || typeof step.restore !== 'function')
                invalidPose3D('a pose step needs update(seconds) and restore()');
        if (new Set(steps).size !== steps.length)
            invalidPose3D('a pose step is listed twice');
        this.#source = source;
        this.steps = Object.freeze([...steps]);
    }
    /** Undo last frame's adjustments, advance the animation, then run every step. */
    update(deltaSeconds) {
        requireFinite3D(deltaSeconds, 'deltaSeconds');
        this.restore();
        this.#source.update(deltaSeconds);
        const steps = this.steps;
        for (let i = 0; i < steps.length; i++)
            steps[i].update(deltaSeconds);
    }
    /** Put the sampled pose back, last step first. `update` does this itself. */
    restore() {
        const steps = this.steps;
        for (let i = steps.length - 1; i >= 0; i--)
            steps[i].restore();
    }
}
/**
 * Runs pose steps in order after a mixer or a state machine. Order them root motion, additive layers, look-at, limb IK,
 * foot IK, spring bones: each works on what the ones before it left.
 */
export function createPoseStack3D(source, steps) {
    return new PoseStack3D(source, steps);
}
