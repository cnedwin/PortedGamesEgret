// SPDX-License-Identifier: Apache-2.0
// What became of the optional things a frame asked for, for `renderer.info.features`.
/**
 * One owner's names in a shared record. Each frame it says them again between `begin` and `end`, and those it no
 * longer says are taken out; names of other owners are left alone. A frame that says the same again writes nothing.
 */
export class FeatureReport3D {
    into;
    #said = new Map();
    #frame = 0;
    constructor(into) {
        this.into = into;
    }
    #drop = (frame, name) => {
        if (frame === this.#frame)
            return;
        this.#said.delete(name);
        delete this.into[name];
    };
    begin() {
        this.#frame++;
    }
    set(name, status) {
        if (this.into[name] !== status)
            this.into[name] = status;
        this.#said.set(name, this.#frame);
    }
    end() {
        this.#said.forEach(this.#drop);
    }
    /** Say nothing any more. */
    clear() {
        if (this.#said.size === 0)
            return;
        this.begin();
        this.end();
    }
}
