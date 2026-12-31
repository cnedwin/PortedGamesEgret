// SPDX-License-Identifier: Apache-2.0
// The JSON form of a cutscene: its types, and a strict reader that names the track and the key a mistake is in and
// compiles the rest to flat arrays for Cutscene3D.ts. Times are seconds from the start of the cutscene, lengths are
// world units, angles are radians except the camera's `fov`, which is in degrees as on Camera3D.
import { World3DError } from './core3D.js';
import { EASE_NAMES_3D } from './cutsceneCurves3D.js';
import { FACE_SHAPES_3D, faceShapeIndex3D } from './Face3D.js';
import { quatFromEuler, quatNormalize } from './math3D.js';
/** What `format` says in a cutscene document. */
export const CUTSCENE_FORMAT_3D = 'egret-cutscene';
/** The version of the document this engine reads. */
export const CUTSCENE_VERSION_3D = 1;
/** The longest cutscene in seconds, and the most tracks, cues in one track, and keys in one curve. */
export const CUTSCENE3D_LIMITS = Object.freeze({
    maxDuration: 36000,
    maxTracks: 256,
    maxCues: 16384,
    maxKeys: 262144
});
const compiled = new WeakMap();
/** What a parsed cutscene was compiled to. */
export function compiledCutscene3D(cutscene) {
    const found = compiled.get(cutscene);
    if (!found)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'cutscene: make it with parseCutscene3D');
    return found;
}
/** A checked cutscene. It holds no state, so one of them serves any number of players. */
export class Cutscene3D {
    name;
    /** Seconds. */
    duration;
    /** @internal Made by parseCutscene3D. */
    constructor(name, duration, content) {
        this.name = name;
        this.duration = duration;
        compiled.set(this, content);
        Object.freeze(this);
    }
}
/** The sum of a time and a duration misses the time that follows it by a rounding error: 1.1 + 2.2 is not 3.3. */
const ROUNDING = 1e-6;
/** Past this, positions and matrices leave what 32-bit numbers hold, and a picture would be made of NaN. */
const LARGEST = 1e15;
function fail(where, problem, code) {
    throw new World3DError(code, 'cutscene ' + where + ': ' + problem);
}
const invalid = (where, problem) => fail(where, problem, 'WORLD3D_INPUT_INVALID');
function shown(value) {
    if (value === undefined)
        return 'nothing';
    let text;
    try {
        text = JSON.stringify(value);
    }
    catch {
        // Not JSON: named by its type.
    }
    text ??= typeof value;
    return text.length > 60 ? text.slice(0, 57) + '...' : text;
}
function record(value, where, fields) {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return invalid(where, 'must be an object, not ' + shown(value));
    for (const key of Object.keys(value))
        if (!fields.includes(key))
            invalid(where, 'has no field "' + key + '"; it takes ' + fields.map(field => '"' + field + '"').join(', '));
    return value;
}
function list(value, where, max, least = 1) {
    if (!Array.isArray(value))
        return invalid(where, 'must be a list, not ' + shown(value));
    if (value.length < least)
        invalid(where, 'must not be empty');
    if (value.length > max)
        fail(where, 'has ' + value.length + ' entries, more than ' + max, 'WORLD3D_BUDGET');
    return value;
}
function number(value, where, min = -Infinity, max = Infinity) {
    if (typeof value !== 'number' || !Number.isFinite(value))
        return invalid(where, 'must be a number, not ' + shown(value));
    if (Math.abs(value) > LARGEST)
        invalid(where, 'is ' + value + '; numbers go up to ' + LARGEST);
    if (value < min || value > max)
        invalid(where, 'is ' + value + (value < min ? '; the least is ' + min : '; the most is ' + max));
    return value;
}
function whole(value, fallback, where) {
    const given = optional(value, fallback, where);
    if (!Number.isSafeInteger(given))
        invalid(where, 'is ' + given + '; it must be a whole number');
    return given;
}
function optional(value, fallback, where, min = -Infinity, max = Infinity) {
    return value === undefined ? fallback : number(value, where, min, max);
}
function text(value, where) {
    if (typeof value !== 'string' || value.length === 0)
        return invalid(where, 'must be text that is not empty, not ' + shown(value));
    return value;
}
function flag(value, fallback, where) {
    if (value === undefined)
        return fallback;
    if (typeof value !== 'boolean')
        return invalid(where, 'must be true or false, not ' + shown(value));
    return value;
}
function vector(value, where) {
    if (!Array.isArray(value) || value.length !== 3 || !value.every(part => Number.isFinite(part)))
        return invalid(where, 'must be three numbers, not ' + shown(value));
    return [number(value[0], where + '[0]'), number(value[1], where + '[1]'), number(value[2], where + '[2]')];
}
/** The reader of one document; `end` is its duration. */
class Reader {
    end;
    constructor(end) {
        this.end = end;
    }
    time(value, where, after = 0, what = 'the one before it') {
        const time = number(value, where);
        if (time < 0)
            invalid(where, 'is ' + time + '; times start at 0');
        if (time < after)
            invalid(where, 'is ' + time + ', earlier than ' + what + ' at ' + after);
        if (time > this.end)
            invalid(where, 'is ' + time + ', past the end of the cutscene at ' + this.end);
        return time;
    }
    span(cue, where) {
        const start = this.time(cue['time'], where + '.time'), duration = number(cue['duration'], where + '.duration'), end = start + duration, reaches = Math.abs(end - this.end) <= ROUNDING;
        if (duration <= 0)
            invalid(where + '.duration', 'is ' + duration + '; it must be more than 0');
        if (end > this.end && !reaches)
            invalid(where, 'ends at ' + end + ', past the end of the cutscene at ' + this.end);
        const fadeIn = optional(cue['fadeIn'], 0, where + '.fadeIn', 0), fadeOut = optional(cue['fadeOut'], 0, where + '.fadeOut', 0);
        if (fadeIn + fadeOut > duration + ROUNDING)
            invalid(where, 'fades for ' + (fadeIn + fadeOut) + ' s but lasts only ' + duration + ' s');
        return { start, end, until: reaches ? Infinity : end, fadeIn, fadeOut };
    }
    /** A constant or keys. `size` numbers a key; 0 stands for one bare number. */
    curve(value, where, size, rules = {}) {
        const keyed = Array.isArray(value) && typeof value[0] === 'object' && value[0] !== null, keys = keyed ? list(value, where, CUTSCENE3D_LIMITS.maxKeys) : [value], parts = size || 1, times = new Float64Array(keys.length), values = new Float64Array(keys.length * parts), eases = new Uint8Array(keys.length);
        for (let i = 0; i < keys.length; i++) {
            let one = keys[i], at = where;
            if (keyed) {
                at = where + '[' + i + ']';
                const key = record(one, at, rules.flags ? ['time', 'value'] : ['time', 'value', 'ease']);
                times[i] = this.time(key['time'], at + '.time', i > 0 ? times[i - 1] : 0, 'key ' + (i - 1));
                if (i > 0 && times[i] === times[i - 1])
                    invalid(at + '.time', 'is ' + times[i] + ', the same as key ' + (i - 1));
                const ease = key['ease'] === undefined ? 0 : EASE_NAMES_3D.indexOf(key['ease']);
                if (ease < 0)
                    invalid(at + '.ease', 'must be one of ' + EASE_NAMES_3D.join(', ') + ', not ' + shown(key['ease']));
                eases[i] = rules.flags ? 1 : ease;
                one = key['value'];
                at += '.value';
            }
            if (rules.flags)
                values[i] = flag(one, false, at) ? 1 : 0;
            else if (size === 0)
                values[i] = number(one, at, rules.min, rules.max);
            else {
                if (!Array.isArray(one) || one.length !== size || !one.every(part => Number.isFinite(part)))
                    invalid(at, 'must be ' + size + ' numbers, not ' + shown(one));
                for (let part = 0; part < size; part++)
                    values[i * size + part] = number(one[part], at + '[' + part + ']');
                if (rules.turn && size === 4)
                    this.straighten(values, i, at);
            }
        }
        return { size: parts, turn: rules.turn === true && size === 4, times, values, eases, hint: 0 };
    }
    /** Unit length, and on the side of the key before it, so that a spline takes the short way round. */
    straighten(values, key, where) {
        const turn = values.subarray(key * 4, key * 4 + 4);
        if (Math.hypot(turn[0], turn[1], turn[2], turn[3]) < 1e-6)
            invalid(where, 'is no rotation: all four are 0');
        quatNormalize(turn, turn);
        if (key === 0)
            return;
        let dot = 0;
        for (let i = 0; i < 4; i++)
            dot += turn[i] * values[key * 4 - 4 + i];
        if (dot < 0)
            for (let i = 0; i < 4; i++)
                turn[i] = -turn[i];
    }
    maybe(value, where, size, rules) {
        return value === undefined ? undefined : this.curve(value, where, size, rules);
    }
    rotation(from, where) {
        if (from['rotation'] !== undefined && from['quaternion'] !== undefined)
            invalid(where, 'has both "rotation" and "quaternion"; give one');
        return (this.maybe(from['rotation'], where + '.rotation', 3, { turn: true }) ??
            this.maybe(from['quaternion'], where + '.quaternion', 4, { turn: true }));
    }
    follow(value, where) {
        if (typeof value !== 'object' || value === null || Array.isArray(value))
            return undefined;
        const follow = record(value, where, ['object', 'offset']);
        return {
            object: text(follow['object'], where + '.object'),
            offset: follow['offset'] === undefined ? [0, 0, 0] : vector(follow['offset'], where + '.offset')
        };
    }
    camera(track, where) {
        const shots = [];
        list(track['shots'], where + '.shots', CUTSCENE3D_LIMITS.maxCues).forEach((entry, i) => {
            const at = where + '.shots[' + i + ']', shot = record(entry, at, [
                'name',
                'time',
                'position',
                'from',
                'lookAt',
                'rotation',
                'quaternion',
                'roll',
                'fov',
                'focalLength',
                'focus',
                'aperture',
                'shake'
            ]);
            const start = this.time(shot['time'], at + '.time', shots[i - 1]?.start ?? 0, 'shot ' + (i - 1));
            if (i > 0 && start === shots[i - 1].start)
                invalid(at + '.time', 'is ' + start + ', the same as shot ' + (i - 1));
            if (shot['position'] === undefined)
                invalid(at, 'needs a "position"');
            const rotation = this.rotation(shot, at);
            if ((shot['lookAt'] !== undefined) === (rotation !== undefined))
                invalid(at, rotation ? 'has both "lookAt" and a rotation; give one' : 'needs a "lookAt", or a "rotation"');
            if (shot['fov'] !== undefined && shot['focalLength'] !== undefined)
                invalid(at, 'has both "fov" and "focalLength"; give one');
            if (shot['aperture'] !== undefined && shot['focus'] === undefined)
                invalid(at, 'has an "aperture" but no "focus" to be sharp at');
            const lookAtObject = this.follow(shot['lookAt'], at + '.lookAt'), focusObject = this.follow(shot['focus'], at + '.focus');
            let shake;
            if (shot['shake'] !== undefined) {
                const from = record(shot['shake'], at + '.shake', ['seed', 'turn', 'shift', 'frequency']);
                shake = {
                    seed: whole(from['seed'], 1, at + '.shake.seed'),
                    turn: optional(from['turn'], 0.008, at + '.shake.turn', 0, 1),
                    shift: optional(from['shift'], 0.01, at + '.shake.shift', 0),
                    frequency: optional(from['frequency'], 0.7, at + '.shake.frequency', 0, 30)
                };
            }
            if (shot['name'] !== undefined)
                text(shot['name'], at + '.name');
            shots.push({
                start,
                position: this.curve(shot['position'], at + '.position', 3),
                from: shot['from'] === undefined ? undefined : text(shot['from'], at + '.from'),
                lookAt: lookAtObject ? undefined : this.maybe(shot['lookAt'], at + '.lookAt', 3),
                lookAtObject,
                rotation,
                roll: this.maybe(shot['roll'], at + '.roll', 0),
                fov: this.maybe(shot['fov'], at + '.fov', 0, { min: 1, max: 170 }),
                focalLength: this.maybe(shot['focalLength'], at + '.focalLength', 0, { min: 2, max: 2000 }),
                focus: focusObject ? undefined : this.maybe(shot['focus'], at + '.focus', 0, { min: 0.01 }),
                focusObject,
                aperture: this.maybe(shot['aperture'], at + '.aperture', 0, { min: 0.5, max: 64 }),
                shake
            });
        });
        const blendIn = optional(track['blendIn'], 0, where + '.blendIn', 0), blendOut = optional(track['blendOut'], 0, where + '.blendOut', 0);
        if (shots[0].start + blendIn + blendOut > this.end)
            invalid(where, 'blends for ' + (blendIn + blendOut) + ' s, longer than its shots last');
        return { shots, blendIn, blendOut };
    }
    animation(track, where) {
        const clips = [];
        list(track['clips'], where + '.clips', CUTSCENE3D_LIMITS.maxCues).forEach((entry, i) => {
            const at = where + '.clips[' + i + ']', clip = record(entry, at, [
                'clip',
                'time',
                'duration',
                'offset',
                'speed',
                'loop',
                'fadeIn',
                'fadeOut',
                'weight'
            ]);
            const span = this.span(clip, at);
            if (i > 0 && span.start < clips[i - 1].start)
                invalid(at + '.time', 'is ' + span.start + ', earlier than clip ' + (i - 1) + ' at ' + clips[i - 1].start);
            clips.push({
                ...span,
                clip: text(clip['clip'], at + '.clip'),
                offset: optional(clip['offset'], 0, at + '.offset', 0),
                speed: optional(clip['speed'], 1, at + '.speed', 0),
                loop: flag(clip['loop'], true, at + '.loop'),
                weight: optional(clip['weight'], 1, at + '.weight', 0, 1),
                where: at
            });
        });
        const mask = track['mask'];
        return {
            actor: text(track['actor'], where + '.actor'),
            mask: mask === undefined
                ? undefined
                : list(mask, where + '.mask', CUTSCENE3D_LIMITS.maxCues).map((name, i) => text(name, where + '.mask[' + i + ']')),
            clips,
            where
        };
    }
    /** The shapes of a pose and how far each is taken. */
    pose(value, where) {
        const names = Object.keys(record(value, where, FACE_SHAPES_3D));
        return {
            shapes: Uint8Array.from(names, name => faceShapeIndex3D(name)),
            values: Float32Array.from(names, name => number(value[name], where + '.' + name, 0, 1))
        };
    }
    face(track, where, poses) {
        const layer = text(track['layer'], where + '.layer'), plays = track['cues'] !== undefined || track['curves'] !== undefined;
        if (layer === 'idle' && plays)
            invalid(where, 'is the "idle" layer, which moves by itself and takes only a "weight"');
        if (layer !== 'idle' && !plays)
            invalid(where, 'needs "cues" or "curves"');
        const cues = (track['cues'] === undefined ? [] : list(track['cues'], where + '.cues', CUTSCENE3D_LIMITS.maxCues)).map((entry, i) => {
            const at = where + '.cues[' + i + ']', cue = record(entry, at, ['pose', 'time', 'duration', 'fadeIn', 'fadeOut', 'weight']), named = cue['pose'];
            const pose = typeof named === 'string' ? poses.get(named) : this.pose(named, at + '.pose');
            if (!pose)
                return invalid(at + '.pose', 'names "' + named + '", which "poses" does not have');
            return { ...this.span(cue, at), ...pose, weight: optional(cue['weight'], 1, at + '.weight', 0, 1) };
        });
        let curves;
        if (track['curves'] !== undefined) {
            const at = where + '.curves', from = record(track['curves'], at, ['times', 'shapes']), given = list(from['times'], at + '.times', CUTSCENE3D_LIMITS.maxKeys), times = new Float64Array(given.length);
            times.forEach((_, i) => {
                const key = at + '.times[' + i + ']';
                times[i] = this.time(given[i], key, i > 0 ? times[i - 1] : 0, 'key ' + (i - 1));
                if (i > 0 && times[i] === times[i - 1])
                    invalid(key, 'is ' + times[i] + ', the same as key ' + (i - 1));
            });
            const columns = record(from['shapes'], at + '.shapes', FACE_SHAPES_3D), names = Object.keys(columns), values = new Float64Array(times.length * names.length);
            if (names.length === 0)
                invalid(at + '.shapes', 'must not be empty');
            names.forEach((name, part) => {
                const key = at + '.shapes.' + name, column = list(columns[name], key, CUTSCENE3D_LIMITS.maxKeys);
                if (column.length !== times.length)
                    invalid(key, 'has ' + column.length + ' values for ' + times.length + ' times');
                for (let i = 0; i < times.length; i++)
                    values[i * names.length + part] = number(column[i], key + '[' + i + ']', 0, 1);
            });
            curves = {
                shapes: Uint8Array.from(names, name => faceShapeIndex3D(name)),
                curve: { size: names.length, turn: false, times, values, eases: new Uint8Array(times.length), hint: 0 },
                quiet: names.every((_, part) => values[part] === 0 && values[values.length - names.length + part] === 0)
            };
        }
        return {
            face: text(track['face'], where + '.face'),
            layer,
            weight: this.curve(track['weight'] ?? 1, where + '.weight', 0, { min: 0, max: 1 }),
            cues,
            curves
        };
    }
    object(track, where) {
        const position = this.maybe(track['position'], where + '.position', 3), rotation = this.rotation(track, where), scale = this.maybe(track['scale'], where + '.scale', 3), visible = this.maybe(track['visible'], where + '.visible', 0, { flags: true });
        if (!position && !rotation && !scale && !visible)
            invalid(where, 'changes nothing: give a "position", "rotation", "quaternion", "scale" or "visible"');
        return {
            object: text(track['object'], where + '.object'),
            position,
            rotation,
            scale,
            visible,
            keep: flag(track['keep'], false, where + '.keep')
        };
    }
}
const TRACK_FIELDS = {
    camera: ['shots', 'blendIn', 'blendOut'],
    animation: ['actor', 'mask', 'clips'],
    face: ['face', 'layer', 'weight', 'cues', 'curves'],
    object: ['object', 'position', 'rotation', 'quaternion', 'scale', 'visible', 'keep'],
    effect: ['cues'],
    sound: ['cues'],
    subtitle: ['cues'],
    event: ['events']
};
/**
 * Check a cutscene document, given as an object or as JSON text, and make it ready to play. A mistake is refused with
 * the track, the cue or key, and what is wrong with it, such as `cutscene tracks[2] (camera "main").shots[1].time: is
 * 3, earlier than shot 0 at 4`.
 */
export function parseCutscene3D(source) {
    let input = source;
    if (typeof source === 'string') {
        try {
            input = JSON.parse(source);
        }
        catch (cause) {
            throw new World3DError('WORLD3D_INPUT_INVALID', 'cutscene is not JSON: ' + cause.message, cause);
        }
    }
    const root = record(input, 'file', ['format', 'version', 'name', 'duration', 'poses', 'tracks']);
    if (root['format'] !== CUTSCENE_FORMAT_3D)
        invalid('format', 'must be "' + CUTSCENE_FORMAT_3D + '", not ' + shown(root['format']));
    if (root['version'] !== CUTSCENE_VERSION_3D)
        invalid('version', 'is ' + shown(root['version']) + '; this engine reads version ' + CUTSCENE_VERSION_3D);
    const duration = number(root['duration'], 'duration');
    if (duration <= 0)
        invalid('duration', 'is ' + duration + '; it must be more than 0');
    if (duration > CUTSCENE3D_LIMITS.maxDuration)
        fail('duration', 'is ' + duration + ' s; the most is ' + CUTSCENE3D_LIMITS.maxDuration, 'WORLD3D_BUDGET');
    const name = root['name'] === undefined ? '' : text(root['name'], 'name'), reader = new Reader(duration), poses = new Map();
    if (root['poses'] !== undefined) {
        const given = root['poses'];
        if (typeof given !== 'object' || given === null || Array.isArray(given))
            invalid('poses', 'must be an object, not ' + shown(given));
        for (const [key, value] of Object.entries(given))
            poses.set(key, reader.pose(value, 'poses.' + key));
    }
    let camera;
    const animations = [], faces = [], objects = [], effects = [], sounds = [], subtitles = [], events = [], 
    // What may be driven by one track only, and the track that has it.
    owners = new Map();
    const own = (what, where) => {
        const owner = owners.get(what);
        if (owner)
            invalid(where, 'drives ' + what + ', which ' + owner + ' already does');
        owners.set(what, where);
    };
    list(root['tracks'], 'tracks', CUTSCENE3D_LIMITS.maxTracks).forEach((entry, index) => {
        const type = entry?.['type'], fields = typeof type === 'string' && Object.hasOwn(TRACK_FIELDS, type) ? TRACK_FIELDS[type] : undefined;
        let where = 'tracks[' + index + ']';
        if (!fields)
            return invalid(where + '.type', 'must be one of ' + Object.keys(TRACK_FIELDS).join(', ') + ', not ' + shown(type));
        const title = entry['name'];
        if (title !== undefined)
            text(title, where + '.name');
        where += ' (' + type + (title === undefined ? '' : ' "' + title + '"') + ')';
        const track = record(entry, where, ['type', 'name', ...fields]);
        if (type === 'camera') {
            own('the camera', where);
            camera = reader.camera(track, where);
        }
        else if (type === 'animation')
            animations.push(reader.animation(track, where));
        else if (type === 'face') {
            const face = reader.face(track, where, poses);
            if (face.layer === 'idle')
                own('the layer "idle" of the face "' + face.face + '"', where);
            faces.push(face);
        }
        else if (type === 'object') {
            const object = reader.object(track, where);
            for (const part of ['position', 'rotation', 'scale', 'visible'])
                if (object[part])
                    own('the ' + part + ' of "' + object.object + '"', where);
            objects.push(object);
        }
        else if (type === 'event') {
            let before = 0;
            list(track['events'], where + '.events', CUTSCENE3D_LIMITS.maxCues).forEach((value, i) => {
                const at = where + '.events[' + i + ']', event = record(value, at, ['name', 'time', 'data', 'catchUp']);
                before = reader.time(event['time'], at + '.time', before, 'event ' + (i - 1));
                events.push(Object.freeze({
                    name: text(event['name'], at + '.name'),
                    time: before,
                    catchUp: flag(event['catchUp'], false, at + '.catchUp'),
                    ...(event['data'] === undefined ? {} : { data: event['data'] })
                }));
            });
        }
        else {
            const lines = [];
            const cueFields = type === 'effect'
                ? ['effect', 'time', 'duration']
                : type === 'sound'
                    ? ['sound', 'time', 'duration', 'offset', 'volume']
                    : ['text', 'time', 'duration', 'speaker', 'id'];
            list(track['cues'], where + '.cues', CUTSCENE3D_LIMITS.maxCues).forEach((value, i) => {
                const at = where + '.cues[' + i + ']', cue = record(value, at, cueFields), { start, end, until } = reader.span(cue, at);
                if (type === 'effect') {
                    const effect = text(cue['effect'], at + '.effect');
                    for (const other of effects)
                        if (other.effect === effect && start < other.end - ROUNDING && other.start < end - ROUNDING)
                            invalid(at, 'shows "' + effect + '" while it is already on from ' + other.start + ' to ' + other.end);
                    effects.push({ start, end, until, effect });
                }
                else if (type === 'sound') {
                    const sound = Object.freeze({
                        sound: text(cue['sound'], at + '.sound'),
                        time: start,
                        duration: cue['duration'],
                        offset: optional(cue['offset'], 0, at + '.offset', 0),
                        volume: optional(cue['volume'], 1, at + '.volume', 0)
                    });
                    sounds.push({ start, end, cue: sound });
                }
                else {
                    const last = lines[lines.length - 1];
                    if (last && start < last.end - ROUNDING)
                        invalid(at + '.time', 'is ' + start + ', before cue ' + (i - 1) + ' ends at ' + last.end);
                    const line = Object.freeze({
                        text: text(cue['text'], at + '.text'),
                        time: start,
                        duration: cue['duration'],
                        ...(cue['speaker'] === undefined ? {} : { speaker: text(cue['speaker'], at + '.speaker') }),
                        ...(cue['id'] === undefined ? {} : { id: text(cue['id'], at + '.id') })
                    });
                    lines.push({ start, end, until, cue: line });
                }
            });
            if (type === 'subtitle')
                subtitles.push(lines);
        }
    });
    // Events of several tracks share one line of time; equal moments keep the order of the document.
    events.sort((a, b) => a.time - b.time);
    return new Cutscene3D(name, duration, { camera, animations, faces, objects, effects, sounds, subtitles, events });
}
const euler = new Float64Array(4);
/** A sampled rotation as a quaternion: angles are converted, quaternions copied. */
export function rotationOf3D(curve, sample, out) {
    if (curve.size === 4)
        for (let i = 0; i < 4; i++)
            out[i] = sample[i];
    else {
        quatFromEuler(euler, sample[0], sample[1], sample[2]);
        for (let i = 0; i < 4; i++)
            out[i] = euler[i];
    }
}
