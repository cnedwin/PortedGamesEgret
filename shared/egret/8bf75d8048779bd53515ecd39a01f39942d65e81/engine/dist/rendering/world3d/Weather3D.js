// SPDX-License-Identifier: Apache-2.0
// The weather of a scene as numbers that surfaces, plants and water read together, so that rain wets the ground and
// the wind bends grass and drives waves the same way. It draws nothing by itself.
import { World3DError } from './core3D.js';
/** The weather of a scene; set `scene.weather` to it and change its fields at any time. */
export class Weather3D {
    #values = { wetness: 0, snow: 0, rain: 0, gustiness: 0 };
    #strength = 0;
    #direction = new Float32Array([1, 0]);
    constructor(options = {}) {
        for (const name of ['wetness', 'snow', 'rain', 'gustiness'])
            if (options[name] !== undefined)
                this.#set(name, options[name]);
        if (options.windStrength !== undefined)
            this.windStrength = options.windStrength;
        if (options.windDirection !== undefined)
            this.setWindDirection(options.windDirection[0], options.windDirection[1]);
    }
    #set(name, value) {
        if (typeof value !== 'number' || !(value >= 0 && value <= 1))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'weather ' + name + ' is 0 to 1, not ' + value);
        this.#values[name] = value;
    }
    /** How wet surfaces are, 0 to 1. Rain does not raise it: the game decides how fast the ground soaks and dries. */
    get wetness() {
        return this.#values.wetness;
    }
    set wetness(value) {
        this.#set('wetness', value);
    }
    /** How much snow lies, 0 to 1. */
    get snow() {
        return this.#values.snow;
    }
    set snow(value) {
        this.#set('snow', value);
    }
    /** How hard it rains, 0 to 1. */
    get rain() {
        return this.#values.rain;
    }
    set rain(value) {
        this.#set('rain', value);
    }
    /** How much the wind comes in gusts, 0 for a steady wind to 1. */
    get gustiness() {
        return this.#values.gustiness;
    }
    set gustiness(value) {
        this.#set('gustiness', value);
    }
    /** Wind speed in meters a second, 0 to 100. */
    get windStrength() {
        return this.#strength;
    }
    set windStrength(value) {
        if (typeof value !== 'number' || !(value >= 0 && value <= 100))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'weather windStrength is 0 to 100 meters a second, not ' + value);
        this.#strength = value;
    }
    /** Where the wind blows to: x and z of a vector of length 1. Change it with `setWindDirection`. */
    get windDirection() {
        return this.#direction;
    }
    /** Turn the wind to blow towards (x, z), of any length but 0. */
    setWindDirection(x, z) {
        const length = Math.hypot(x, z);
        if (!(length > 0 && length < Infinity))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'weather wind direction needs a length: ' + x + ', ' + z);
        this.#direction[0] = x / length;
        this.#direction[1] = z / length;
    }
}
/** Makes the weather of a scene; dry and still unless told otherwise. */
export function createWeather3D(options = {}) {
    return new Weather3D(options);
}
/** What makes the same weather again. @internal */
export function weatherOptions3D(weather) {
    const { wetness, snow, rain, gustiness, windStrength, windDirection } = weather;
    return { wetness, snow, rain, gustiness, windStrength, windDirection: [windDirection[0], windDirection[1]] };
}
