// SPDX-License-Identifier: Apache-2.0
import { World3DError } from '../../rendering/world3d/core3D.js';
const categories = [
    'internal',
    'geometry',
    'instances',
    'animation',
    'materials',
    'textures',
    'targets',
    'canvas',
    'shadows',
    'post',
    'readback'
];
function textureBytes({ size, format, mipLevelCount = 1, sampleCount = 1 }) {
    let [width = 1, height = 1, layers = 1] = size;
    // The compressed formats admitted by the renderer all use 4x4 blocks. Even a 1x1 tail takes a full block.
    const compressed = format.startsWith('bc') || format.startsWith('etc2-') || format.startsWith('astc-');
    const edge = compressed ? 4 : 1;
    // Reserve four bytes for depth24plus as an estimate. The device chooses its representation.
    const bytes = compressed
        ? format.startsWith('bc1-') || format.startsWith('etc2-rgb8unorm')
            ? 8
            : 16
        : format === 'rgba16float' || format === 'rg32uint' || format === 'rg32float'
            ? 8
            : format === 'r16float'
                ? 2
                : 4;
    let blocks = 0;
    for (let level = 0; level < mipLevelCount; level++) {
        blocks += Math.ceil(width / edge) * Math.ceil(height / edge);
        width = Math.max(1, Math.floor(width / 2));
        height = Math.max(1, Math.floor(height / 2));
    }
    return blocks * bytes * layers * sampleCount;
}
/** Views drawn before a texture that waits for its turn is given up. */
const PARKED_TURNS = 16;
/** Account at the allocation boundary. Views, bindings and repeated draws never acquire another charge. */
export class WebGPUMemoryTracker3D {
    #budget;
    #totals = {};
    #live = new WeakMap();
    #pending;
    #used = 0;
    #peak = 0;
    /** Set while views of different sizes take turns: what one is done with waits here for its next turn. */
    parks = false;
    #parksUntil = 0;
    #parked = [];
    #turn = 0;
    constructor(budget) {
        if (budget !== undefined && (!Number.isSafeInteger(budget) || budget < 0))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'memoryBudgetBytes');
        this.#budget = budget;
        for (const key of categories)
            this.#totals[key] = { bytes: 0, count: 0 };
    }
    /** Only group synchronous allocations that have no owner until the whole operation succeeds. */
    prepare(create) {
        const outer = this.#pending;
        const pending = [];
        this.#pending = pending;
        try {
            return create();
        }
        catch (error) {
            for (const resource of pending) {
                try {
                    this.destroy(resource);
                }
                catch {
                    // Preserve the original failure and continue releasing the remaining allocations.
                }
            }
            throw error;
        }
        finally {
            this.#pending = outer;
        }
    }
    buffer(device, category, request) {
        const buffer = device.createBuffer(request);
        this.charge(buffer, category, request.size);
        return buffer;
    }
    /** Destroy a texture of the size of a view, or keep it for a few turns when views of other sizes come between. */
    park(texture) {
        const charge = texture && this.#live.get(texture);
        if (!texture || !this.parks || !charge?.request)
            this.destroy(texture);
        else
            this.#parked.push({ texture, request: charge.request, turn: this.#turn });
    }
    /** A view is drawn, into part of its output or all of it. What waited too long goes. */
    turn(part) {
        this.#turn++;
        if (part)
            this.#parksUntil = this.#turn + PARKED_TURNS;
        this.parks = this.#turn <= this.#parksUntil;
        this.unpark(PARKED_TURNS);
    }
    /** Destroy what has waited for more than this many views. */
    unpark(turns = -1) {
        for (let i = this.#parked.length - 1; i >= 0; i--) {
            const { texture, turn } = this.#parked[i];
            if (this.#turn - turn <= turns)
                continue;
            this.#parked.splice(i, 1);
            this.destroy(texture);
        }
    }
    parked(category, request) {
        const at = this.#parked.findIndex(({ texture, request: had }) => this.#live.get(texture)?.usage === this.#totals[category] &&
            had.format === request.format &&
            had.usage === request.usage &&
            (had.sampleCount ?? 1) === (request.sampleCount ?? 1) &&
            (had.mipLevelCount ?? 1) === (request.mipLevelCount ?? 1) &&
            had.dimension === request.dimension &&
            had.size.length === request.size.length &&
            had.size.every((edge, i) => edge === request.size[i]));
        return at < 0 ? undefined : this.#parked.splice(at, 1)[0].texture;
    }
    texture(device, category, request) {
        const kept = this.parks ? this.parked(category, request) : undefined;
        if (kept) {
            this.#pending?.push(kept);
            return kept;
        }
        const texture = device.createTexture(request);
        this.charge(texture, category, textureBytes(request), this.parks ? request : undefined);
        return texture;
    }
    charge(resource, category, bytes, request) {
        if (this.#live.has(resource))
            return;
        this.#pending?.push(resource);
        const usage = this.#totals[category];
        this.#live.set(resource, { usage, bytes, request });
        usage.bytes += bytes;
        usage.count++;
        this.#used += bytes;
        this.#peak = Math.max(this.#peak, this.#used);
    }
    destroy(resource) {
        if (!resource)
            return;
        resource.destroy();
        const charge = this.#live.get(resource);
        if (!charge)
            return;
        this.#live.delete(resource);
        charge.usage.bytes -= charge.bytes;
        charge.usage.count--;
        this.#used -= charge.bytes;
    }
    /** A pending readback may finish after restoration. Its old handle must never debit the new generation. */
    forgetDevice() {
        this.#live = new WeakMap();
        this.#parked.length = 0;
        this.#used = 0;
        for (const key of categories)
            this.#totals[key] = { bytes: 0, count: 0 };
    }
    snapshot() {
        const byCategory = {};
        for (const key of categories)
            byCategory[key] = Object.freeze({ ...this.#totals[key] });
        const excessBytes = this.#budget === undefined ? 0 : Math.max(0, this.#used - this.#budget);
        return Object.freeze({
            budgetBytes: this.#budget,
            usedBytes: this.#used,
            peakBytes: this.#peak,
            overBudget: excessBytes > 0,
            excessBytes,
            byCategory: Object.freeze(byCategory)
        });
    }
}
