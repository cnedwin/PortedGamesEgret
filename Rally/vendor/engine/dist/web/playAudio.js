// SPDX-License-Identifier: Apache-2.0
// The sound of a play game: effects made in code, played once or looped, and music written in a mood and looped in
// parts whose loudness follows the intensity. Everything is played through the game's own mixer, where it has one.
import { EgretError } from '@egret/runtime';
import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from './audio.js';
import { SFX_PRESETS, isSfxRecipe, synthesizeSfx } from './playSfx.js';
import { MUSIC_MOODS, MUSIC_PARTS, composeMusic, musicMix } from './playMusic.js';
const invalid = (why) => new EgretError('PLAY_OPTIONS_INVALID', { cause: new Error(why) });
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
/** A loop of `sfx.loop`. Its voice starts once its sound is made, which is at once for the effects every game has. */
class PlayingLoop {
    #voice;
    #volume;
    #pitch;
    #pan;
    #master = 1;
    #stopped = false;
    constructor(sound, mixer, volume, pitch, pan, fadeIn) {
        this.#volume = Math.max(0, Math.min(1, volume));
        this.#pitch = Math.max(0.25, Math.min(4, pitch));
        this.#pan = Math.max(-1, Math.min(1, pan));
        if (mixer === undefined) {
            this.#stopped = true;
            return;
        }
        if (sound === undefined)
            return;
        try {
            this.#voice = mixer.play(sound, {
                loop: true,
                volume: 0,
                rate: this.#pitch,
                pan: this.#pan,
                whileSilent: 'start',
                ...(fadeIn > 0 ? { fadeIn: Math.min(fadeIn, 60) } : {})
            });
        }
        catch {
            // Sound never stops a game.
        }
    }
    /** The volume of every effect, or 0 while they are muted. */
    heard(master) {
        this.#master = master;
        this.#apply();
    }
    #apply() {
        try {
            this.#voice?.setVolume(this.#stopped ? 0 : this.#volume * this.#master);
        }
        catch {
            /* A voice that has ended takes nothing. */
        }
    }
    get volume() {
        return this.#volume;
    }
    set volume(value) {
        if (!finite(value))
            return;
        this.#volume = Math.max(0, Math.min(1, value));
        this.#apply();
    }
    get pitch() {
        return this.#pitch;
    }
    set pitch(value) {
        if (!finite(value))
            return;
        this.#pitch = Math.max(0.25, Math.min(4, value));
        try {
            this.#voice?.setRate(this.#pitch);
        }
        catch {
            /* As above. */
        }
    }
    get pan() {
        return this.#pan;
    }
    set pan(value) {
        if (!finite(value))
            return;
        this.#pan = Math.max(-1, Math.min(1, value));
        try {
            this.#voice?.setPan(this.#pan);
        }
        catch {
            /* As above. */
        }
    }
    get stopped() {
        return this.#stopped;
    }
    stop(seconds = 0.1) {
        if (this.#stopped)
            return;
        this.#stopped = true;
        try {
            this.#voice?.stop(finite(seconds) && seconds > 0 ? { fade: Math.min(seconds, 60) } : undefined);
        }
        catch {
            /* As above. */
        }
    }
    /** Held while the game is paused. */
    hold(held) {
        try {
            if (held)
                this.#voice?.pause();
            else
                this.#voice?.resume();
        }
        catch {
            /* As above. */
        }
    }
}
/** Makes the sound of a game. */
export function createPlayAudio(context) {
    const { enabled, scope, disposed, paused } = context;
    // Only the built-in mixer belongs to this game. Opting out also skips its browser gesture listeners.
    const mixer = enabled ? scope.use(createBrowserAudio({ limiter: true })).mixer : undefined;
    const sounds = new Map();
    const RATE = 22050;
    const make = async (name, recipe) => {
        if (mixer === undefined)
            return;
        try {
            sounds.set(name, await mixer.decode(encodeWav([synthesizeSfx(recipe, RATE)], RATE)));
        }
        catch {
            // A page without sound still plays the game.
        }
    };
    const names = new Set(Object.keys(SFX_PRESETS));
    const loops = new Set();
    const stopLoops = () => {
        for (const each of loops)
            each.stop(0);
        loops.clear();
    };
    let volume = 1, muted = false;
    const sfx = {
        play(name, given = {}) {
            if (!names.has(name))
                throw new EgretError('PLAY_SFX_UNKNOWN', {
                    cause: new Error(`"${String(name)}" is not one of: ${[...names].join(', ')}`)
                });
            const sound = sounds.get(name);
            if (mixer === undefined || sound === undefined || muted)
                return;
            const loud = Math.max(0, Math.min(1, (finite(given.volume) ? given.volume : 1) * volume)), rate = Math.max(0.25, Math.min(4, finite(given.pitch) ? given.pitch : 1)), pan = Math.max(-1, Math.min(1, finite(given.pan) ? given.pan : 0));
            try {
                mixer.play(sound, { volume: loud, rate, pan, maxInstances: 6 });
            }
            catch {
                // Sound never stops a game.
            }
        },
        loop(name, given = {}) {
            if (!names.has(name))
                throw new EgretError('PLAY_SFX_UNKNOWN', {
                    cause: new Error(`"${String(name)}" is not one of: ${[...names].join(', ')}`)
                });
            const made = new PlayingLoop(sounds.get(name), mixer, finite(given.volume) ? given.volume : 1, finite(given.pitch) ? given.pitch : 1, finite(given.pan) ? given.pan : 0, finite(given.fadeIn) ? given.fadeIn : 0);
            if (mixer === undefined)
                return made;
            loops.add(made);
            made.heard(muted ? 0 : volume);
            return made;
        },
        define(name, recipe) {
            if (typeof name !== 'string' || name === '' || !isSfxRecipe(recipe))
                throw invalid('an effect is a name and one tone, or a list of tones, each with `from` and `seconds`');
            names.add(name);
            void make(name, recipe);
        },
        get names() {
            return [...names];
        },
        get volume() {
            return volume;
        },
        set volume(value) {
            if (finite(value))
                volume = Math.max(0, Math.min(1, value));
            for (const each of loops)
                each.heard(muted ? 0 : volume);
        },
        get muted() {
            return muted;
        },
        set muted(value) {
            muted = Boolean(value);
            for (const each of loops)
                each.heard(muted ? 0 : volume);
        }
    };
    // Music: the parts of one piece looped together, each a loop whose loudness follows the intensity.
    let musicParts = [], musicIntensity = 0.5, musicVolume = 0.6, musicMood, musicTicket = 0;
    const musicTick = (seconds) => {
        if (musicParts.length === 0)
            return;
        const mix = musicMix(musicIntensity), rate = Math.min(1, seconds / 1.5);
        for (const entry of musicParts) {
            const wanted = musicVolume * mix[entry.part];
            if (Math.abs(wanted - entry.level) < 1e-3)
                continue;
            entry.level += (wanted - entry.level) * rate;
            entry.loop.volume = entry.level;
        }
    };
    const endMusic = (seconds) => {
        musicTicket++;
        for (const { loop } of musicParts)
            loop.stop(seconds);
        musicParts = [];
        musicMood = undefined;
    };
    const music = {
        async play(given = 'calm') {
            const chosen = typeof given === 'string' ? { mood: given } : (given ?? {});
            if (chosen === null || typeof chosen !== 'object')
                throw invalid('music.play takes a mood or { mood, seed, tempo, bars }');
            if (mixer === undefined) {
                if (!MUSIC_MOODS.includes(chosen.mood ?? 'calm'))
                    throw invalid('the mood of music is one of: ' + MUSIC_MOODS.join(', '));
                return;
            }
            let piece;
            try {
                piece = composeMusic(chosen, RATE);
            }
            catch (cause) {
                throw invalid(cause instanceof Error ? cause.message : 'music.play takes a mood');
            }
            const ticket = ++musicTicket;
            const made = await Promise.all(MUSIC_PARTS.map(part => mixer.decode(encodeWav([piece.parts[part]], piece.rate)).catch(() => undefined)));
            // A newer piece, a stop or the end of the game came while this one was being made.
            if (ticket !== musicTicket || disposed())
                return;
            for (const { loop } of musicParts)
                loop.stop(1.2);
            const mix = musicMix(musicIntensity);
            musicParts = MUSIC_PARTS.map((part, index) => {
                const level = musicVolume * mix[part], loop = new PlayingLoop(made[index], mixer, level, 1, 0, 1.2);
                loops.add(loop);
                loop.heard(muted ? 0 : volume);
                if (paused())
                    loop.hold(true);
                return { part, loop, level };
            });
            musicMood = piece.mood;
        },
        stop(seconds = 1) {
            endMusic(finite(seconds) && seconds >= 0 ? seconds : 1);
        },
        get intensity() {
            return musicIntensity;
        },
        set intensity(value) {
            if (finite(value))
                musicIntensity = Math.max(0, Math.min(1, value));
        },
        get volume() {
            return musicVolume;
        },
        set volume(value) {
            if (finite(value))
                musicVolume = Math.max(0, Math.min(1, value));
        },
        get mood() {
            return musicMood;
        }
    };
    return {
        sfx,
        music,
        mixed: mixer !== undefined,
        makePresets: () => Promise.all(Object.entries(SFX_PRESETS).map(([name, recipe]) => make(name, recipe))),
        tick: musicTick,
        endMusic,
        stopLoops,
        hold(held) {
            for (const each of loops)
                each.hold(held);
        }
    };
}
