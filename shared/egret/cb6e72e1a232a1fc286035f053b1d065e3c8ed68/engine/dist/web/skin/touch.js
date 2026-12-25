const kept = new WeakSet(), holders = new WeakMap(), 
// How many listen for the taps of a thing.
tapped = new WeakMap();
/** Keeps a touch for the part that it came down on, as a slider does: what is around it does not scroll with it. */
export const keep = (touch) => void kept.add(touch);
/** Whether a part keeps a touch for itself. */
export const isKept = (touch) => kept.has(touch);
/** Lets go of what a finger holds down when an area begins to scroll with it. */
export function whenTaken(touch, letGo) {
    const others = holders.get(touch);
    if (others === undefined)
        holders.set(touch, [letGo]);
    else
        others.push(letGo);
}
/** Marks a thing that takes taps of its own, also where it lies in another one that does. Gives back what ends it. */
export function takesTaps(node) {
    tapped.set(node, (tapped.get(node) ?? 0) + 1);
    return () => void tapped.set(node, tapped.get(node) - 1);
}
/** Whose tap one on a thing is: its own, or that of what is nearest around it. */
export const tappedAt = (at) => at === undefined || tapped.get(at) ? at : tappedAt(at.parent);
/** An area scrolls with a touch: from here on it is no tap. */
export const take = (touch) => holders.get(touch)?.forEach(letGo => letGo());
