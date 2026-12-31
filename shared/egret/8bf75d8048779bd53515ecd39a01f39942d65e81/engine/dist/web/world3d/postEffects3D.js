import { World3DError } from '../../rendering/world3d/core3D.js';
import { FRAME_OFFSETS_3D } from './frame3D.js';
/** The surroundings with the vectors of this frame block, which the renderer writes for each view. */
export function postEnvironment3D(frame) {
    const F = FRAME_OFFSETS_3D, vector = (at) => frame.subarray(at, at + 4);
    return {
        cube: undefined,
        sampler: undefined,
        lastMip: 0,
        intensity: 0,
        ambient: vector(F.ambient),
        hemisphereSky: vector(F.hemisphereSky),
        hemisphereGround: vector(F.hemisphereGround),
        fogColor: vector(F.fogColor),
        fog: vector(F.fogParams),
        probes: undefined
    };
}
/** What makes the settings of each effect, by their name in `postProcess`, in the order the effects stand. */
const MAKERS = {
    temporal: 'createTemporalAA3D',
    reflections: 'createScreenReflections3D',
    motionBlur: 'createMotionBlur3D',
    autoExposure: 'createAutoExposure3D',
    lut: 'createColorGrade3D'
};
const SETTINGS = Object.keys(MAKERS);
const offered = [];
/** The effects whose settings some game code has made; a renderer makes its own of each. */
export const POST_EFFECTS_3D = [];
/**
 * Called by the settings of an effect when one is made. The renderers do not name the effects: a game that never asks
 * for one is not given its code and shaders when it is bundled.
 */
export function offerPostEffect3D(setting, make) {
    if (offered.includes(setting))
        return;
    const place = offered.filter(other => SETTINGS.indexOf(other) < SETTINGS.indexOf(setting)).length;
    offered.splice(place, 0, setting);
    POST_EFFECTS_3D.splice(place, 0, make);
}
/** A renderer's own effects. Those offered since the last look join them. */
export class PostEffectSet3D {
    #made = new Map();
    #list = [];
    /** All of them, once the settings hold nothing that no effect would look at. */
    for(settings) {
        for (const setting of SETTINGS)
            if (settings[setting] !== undefined && settings[setting] !== null && !offered.includes(setting))
                throw new World3DError('WORLD3D_INPUT_INVALID', `postProcess.${setting} must come from ${MAKERS[setting]}, or be undefined`);
        if (this.#list.length !== POST_EFFECTS_3D.length)
            this.#list = POST_EFFECTS_3D.map(make => {
                let effect = this.#made.get(make);
                if (!effect)
                    this.#made.set(make, (effect = make()));
                return effect;
            });
        return this.#list;
    }
    /** Those made so far. */
    get list() {
        return this.#list;
    }
}
