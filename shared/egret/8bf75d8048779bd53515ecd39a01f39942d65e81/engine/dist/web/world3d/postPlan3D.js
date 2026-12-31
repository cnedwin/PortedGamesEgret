import { World3DError } from '../../rendering/world3d/core3D.js';
import { PostEffectSet3D } from './postEffects3D.js';
import { POST_NEEDS_3D, PostPassNode3D } from './postPass3D.js';
import { SCENE_OUTPUTS_3D } from './sceneOutputs3D.js';
export const isPostPass3D = (step) => step instanceof PostPassNode3D;
// The part of the size the frame rate decides, written by the app beside the application's own renderScale.
const dynamicScale = new WeakMap();
/** Smallest part of an edge the two together come to. */
const LEAST_SCALE = 0.25;
/** SCENE_OUTPUTS_3D bits of the attachments that a scene writes for these needs. */
export const sceneOutputsOf3D = (needs) => ((needs & POST_NEEDS_3D.normal) !== 0 ? SCENE_OUTPUTS_3D.normal : 0) |
    ((needs & POST_NEEDS_3D.velocity) !== 0 ? SCENE_OUTPUTS_3D.velocity : 0);
/** The public setting, checked. Settings made before it existed draw at full size. */
export function renderScale3D(settings) {
    const scale = settings.renderScale ?? 1;
    if (typeof scale !== 'number' || !(scale >= 0.5 && scale <= 1))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'postProcess.renderScale must be from 0.5 to 1, not ' + scale);
    return scale;
}
/** Let the app's dynamic resolution shrink the scene inside the chain, where it would have shrunk the canvas. */
export function setDynamicScale3D(settings, scale) {
    if (scale === 1)
        dynamicScale.delete(settings);
    else
        dynamicScale.set(settings, scale);
}
/** What the app asks of the settings: is there something only the chain draws, and does the scene's size vary in it. */
export class PostDemand3D {
    #effects = new PostEffectSet3D();
    /** True when a pass, an effect or renderScale needs the chain, whatever the preset says. */
    needsChain(settings) {
        if ((settings.renderScale ?? 1) !== 1)
            return true;
        for (const pass of settings.passes ?? [])
            if (pass.enabled)
                return true;
        for (const effect of this.#effects.for(settings))
            if (effect.active(settings))
                return true;
        return false;
    }
    /** True when dynamic resolution changes the scene's size and leaves the canvas alone. */
    scalesInside(settings) {
        if (!settings.enabled)
            return false;
        if ((settings.renderScale ?? 1) !== 1)
            return true;
        for (const effect of this.#effects.for(settings))
            if (effect.stage === 'temporal' && effect.active(settings))
                return true;
        return false;
    }
}
export class PostPlan3D {
    language;
    /** False when the settings ask for nothing of this file: the chain then runs as it always has. */
    extended = false;
    /** POST_NEEDS_3D bits of everything that runs. */
    needs = 0;
    innerWidth = 1;
    innerHeight = 1;
    /** The output's. */
    fullWidth = 1;
    /** The output shows what lies behind it where the scene covers nothing. The renderer writes it after `update`. */
    seeThrough = false;
    #scale = 1;
    scene = [];
    hdr = [];
    display = [];
    temporal;
    /** What puts code into the composite, one for each place. Recorded ahead of bloom. */
    composite = [];
    /** Whether some effect has work before the scene is drawn. */
    prepares = false;
    #running = [];
    /** Occlusion is multiplied into the scene before the first step reads it, not in the composite. */
    settlesOcclusion = false;
    /** `postProcess.custom` runs at the end of the scene stage, not in the composite. */
    settlesCustom = false;
    /** Shaders that did not compile, by pass key. A pass that comes with another source is tried again. */
    refused = new Map();
    #effects = new PostEffectSet3D();
    /** Whether the context draws into floats. Said by the backend before `update`. */
    floatTargets = true;
    constructor(language) {
        this.language = language;
    }
    /** WebGL2 draws only what stands in the composite, and of that what has a side for it. */
    draws(effect) {
        if (this.language === 'wgsl')
            return true;
        const part = effect.composite?.webgl2;
        return part !== undefined && (this.floatTargets || !part.floats);
    }
    update(settings, width, height, report, camera) {
        const passes = settings.passes ?? [];
        if (!Array.isArray(passes))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'postProcess.passes must be an array');
        const asked = renderScale3D(settings);
        this.#scale = Math.max(asked * (dynamicScale.get(settings) ?? 1), LEAST_SCALE);
        this.scene.length = this.hdr.length = this.display.length = this.composite.length = this.#running.length = 0;
        this.prepares = false;
        this.temporal = undefined;
        this.needs = 0;
        report.begin();
        for (const effect of this.#effects.for(settings)) {
            if (!effect.active(settings))
                continue;
            if (!this.draws(effect) ||
                (camera && effect.fits?.(camera) === false) ||
                (effect.stage === 'temporal' && this.temporal) ||
                (effect.stage === 'composite' && this.partAt(effect.composite.place))) {
                report.set(effect.key, 'unavailable');
                continue;
            }
            report.set(effect.key, 'active');
            this.needs |= effect.needs(settings);
            this.#running.push(effect);
            if (effect.prepare)
                this.prepares = true;
            if (effect.stage === 'temporal')
                this.temporal = effect;
            else
                insert(this[effect.stage], effect);
        }
        for (let i = 0; i < passes.length; i++) {
            const pass = passes[i];
            if (!(pass instanceof PostPassNode3D))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'postProcess.passes[' + i + '] must come from createPostPass3D or postPassFromCustom3D');
            if (!pass.enabled)
                continue;
            const source = pass[this.language];
            if (source === undefined) {
                report.set(pass.feature, 'unavailable');
                continue;
            }
            for (let j = 0; j < i; j++) {
                const other = passes[j];
                if (other.enabled && other.key === pass.key && other[this.language] !== source)
                    throw new World3DError('WORLD3D_INPUT_INVALID', 'two post passes with different shaders share the key "' + pass.key + '"; give each its own');
            }
            const refused = this.refused.get(pass.key);
            if (refused !== undefined) {
                if (refused === source) {
                    report.set(pass.feature, 'failed');
                    continue;
                }
                this.refused.delete(pass.key);
            }
            report.set(pass.feature, 'active');
            this.needs |= pass.needs;
            insert(this[pass.stage], pass);
        }
        if (asked !== 1)
            report.set('renderScale', 'active');
        this.fit(width, height);
    }
    /** Run what the last update chose for an output of another size: the part of it that one view fills. */
    fit(width, height) {
        this.fullWidth = width;
        this.innerWidth = Math.max(Math.round(width * this.#scale), 1);
        this.innerHeight = Math.max(Math.round(height * this.#scale), 1);
        const resized = this.innerWidth !== width || this.innerHeight !== height;
        this.settlesCustom = resized || this.temporal !== undefined || (this.needs & POST_NEEDS_3D.settled) !== 0;
        this.settlesOcclusion = this.settlesCustom || this.scene.length > 0 || this.hdr.length > 0;
        this.extended = this.settlesOcclusion || this.display.length > 0 || this.composite.length > 0;
    }
    /** The effect that has this place of the composite. */
    partAt(place) {
        for (const effect of this.composite)
            if (effect.composite.place === place)
                return effect;
        return undefined;
    }
    /** Tell the effects of the frame about it, before its scene is drawn. */
    prepare(frame) {
        for (const effect of this.#running)
            effect.prepare?.(frame);
    }
    /** The effects that run, in the order they were registered. */
    get running() {
        return this.#running;
    }
    forgetView(view) {
        for (const effect of this.#effects.list)
            effect.forgetView?.(view);
    }
    forgetDevice() {
        this.refused.clear();
        for (const effect of this.#effects.list)
            effect.forgetDevice();
    }
    dispose() {
        for (const effect of this.#effects.list)
            effect.dispose();
    }
}
/** Effects of negative order, then the application's passes, then the other effects; each kind by its order. */
const band = (step) => (isPostPass3D(step) ? 1 : step.order < 0 ? 0 : 2);
function insert(steps, step) {
    const kind = band(step);
    let at = steps.length;
    while (at > 0) {
        const before = steps[at - 1], other = band(before);
        if (other < kind || (other === kind && before.order <= step.order))
            break;
        steps[at] = before;
        at--;
    }
    steps[at] = step;
}
