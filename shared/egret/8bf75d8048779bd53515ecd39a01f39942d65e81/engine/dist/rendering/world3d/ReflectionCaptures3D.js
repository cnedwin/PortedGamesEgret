// SPDX-License-Identifier: Apache-2.0
// Which pictures of its reflection probes a renderer has, which side of which it takes next, and the table a shader
// reads them by. Each renderer keeps its own, as the pictures lie on its graphics device.
import { World3DError } from './core3D.js';
import { APPEAR_FRAMES_3D } from './IndirectLight3D.js';
import { REFLECTION_PROBES3D_LIMITS, REFLECTION_PROBE_FLOATS_3D, compareReflectionProbes3D } from './ReflectionProbe3D.js';
/** Below this the sky and the sun leave a room dark, and what its picture shows is lit by lamps or glows. */
const DARK = 0.01;
/**
 * What a picture taken at `before` is multiplied by when the light of sky and sun is `now`: their ratio, which goes
 * over into no change at all as the light a picture was taken in falls to nothing.
 */
const changeOfLight = (before, now) => Math.min(1 + (now - before) / Math.max(before, DARK), 8);
export class ReflectionCaptures3D {
    /** One row a probe, as it lies in the buffer after the volumes' table. */
    table = new Float32Array(REFLECTION_PROBES3D_LIMITS.maxProbes * REFLECTION_PROBE_FLOATS_3D);
    /** Rows in use. */
    count = 0;
    #ordered = [];
    #pictures = new Map();
    #turn = { probe: undefined, slot: 0, face: 0 };
    #version = 0;
    #arrangement = 0;
    #brightness = 0;
    /** Places in the array of pictures there must be. */
    get slots() {
        let slots = 0;
        for (const { slot } of this.#pictures.values())
            slots = Math.max(slots, slot + 1);
        return slots;
    }
    /** Once a frame, after the light's own update. */
    update(light) {
        const { reflectionProbes: probes } = light, ordered = this.#ordered, { table } = this;
        if (probes.length > REFLECTION_PROBES3D_LIMITS.maxProbes)
            throw new World3DError('WORLD3D_BUDGET', `indirect light: ${probes.length} probes, but a scene has at most ${REFLECTION_PROBES3D_LIMITS.maxProbes} reflection probes; take out those far from the camera`);
        let same = ordered.length === probes.length;
        for (let i = 0; same && i < ordered.length; i++)
            same = probes.includes(ordered[i]) && !ordered[i].isDisposed;
        if (!same)
            this.arrange(probes);
        this.count = ordered.length;
        let left = 0;
        for (let i = 0; i < ordered.length; i++) {
            const probe = ordered[i], picture = this.#pictures.get(probe);
            if (this.stale(probe, picture, light))
                left++;
            if (picture.asked !== probe.version) {
                picture.asked = probe.version;
                picture.askedAt = light.lit;
            }
            if (picture.ready)
                picture.shown = Math.min(picture.shown + 1 / APPEAR_FRAMES_3D, 1);
            if (picture.currentAt !== light.changedAt) {
                picture.current = light.brightnessAt(probe.position);
                picture.currentAt = light.changedAt;
            }
            // The picture is shown brighter or darker as the light around its probe has changed since.
            const brightness = picture.ready ? changeOfLight(picture.brightness, picture.current) : 0;
            probe.writeTable(table, i * REFLECTION_PROBE_FLOATS_3D, picture.slot, picture.shown, brightness);
        }
        light.picturesLeft = left;
    }
    /** Give each probe a place, and those that went theirs back. */
    arrange(probes) {
        const ordered = this.#ordered;
        ordered.length = 0;
        for (const probe of probes)
            if (!probe.isDisposed && !ordered.includes(probe))
                ordered.push(probe);
        ordered.sort(compareReflectionProbes3D);
        for (const probe of [...this.#pictures.keys()])
            if (!ordered.includes(probe))
                this.#pictures.delete(probe);
        if (this.#turn.probe && !ordered.includes(this.#turn.probe))
            this.#turn.probe = undefined;
        const taken = new Set([...this.#pictures.values()].map(picture => picture.slot));
        let slot = 0;
        for (const probe of ordered) {
            if (this.#pictures.has(probe))
                continue;
            while (taken.has(slot))
                slot++;
            taken.add(slot);
            this.#pictures.set(probe, {
                slot,
                shown: 0,
                ready: false,
                version: -1,
                arrangement: -1,
                brightness: 0,
                asked: -1,
                askedAt: 0,
                current: 0,
                currentAt: -1
            });
        }
    }
    stale(probe, picture, light) {
        return !picture.ready || picture.version !== probe.version || picture.arrangement !== light.arrangement;
    }
    /** The side to draw now, or undefined when every picture is there. It stays the same until `taken`. */
    next(light) {
        // Rooms are to be lit before their picture is taken.
        if (!light.settled)
            return undefined;
        const turn = this.#turn;
        if (turn.probe && (turn.probe.version !== this.#version || light.arrangement !== this.#arrangement))
            turn.probe = undefined;
        if (!turn.probe) {
            // What was never taken comes first.
            let chosen;
            for (const probe of this.#ordered) {
                const picture = this.#pictures.get(probe);
                if (!this.stale(probe, picture, light) || (chosen && picture.ready))
                    continue;
                // Asked for because the sun went on, it waits until each light probe was lit once since. Under a sun that
                // never rests that is after one round.
                if (picture.asked !== probe.version || (light.following && light.lit - picture.askedAt < light.probeCount))
                    continue;
                chosen = probe;
                if (!picture.ready)
                    break;
            }
            if (!chosen)
                return undefined;
            turn.probe = chosen;
            turn.face = 0;
            turn.slot = this.#pictures.get(chosen).slot;
            this.#version = chosen.version;
            this.#arrangement = light.arrangement;
        }
        if (turn.face === 0)
            this.#brightness = light.brightnessAt(turn.probe.position);
        return turn;
    }
    /** The side that `next` gave was drawn. True when it was the last of its picture. */
    taken() {
        const turn = this.#turn;
        if (!turn.probe || ++turn.face < 6)
            return false;
        const picture = this.#pictures.get(turn.probe);
        picture.ready = true;
        picture.version = this.#version;
        picture.arrangement = this.#arrangement;
        picture.brightness = this.#brightness;
        turn.probe = undefined;
        return true;
    }
    /** Have every picture taken again. */
    forget() {
        this.#pictures.clear();
        this.#ordered.length = this.count = 0;
        this.#turn.probe = undefined;
    }
}
