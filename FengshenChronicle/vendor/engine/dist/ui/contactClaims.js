const listeners = new WeakMap();
const claimed = new WeakSet();
/** Tells `listener` of each contact of `input` that a pan takes. Returns the call that stops it. */
export function onContactClaim(input, listener) {
    let set = listeners.get(input);
    if (set === undefined) {
        set = new Set();
        listeners.set(input, set);
    }
    set.add(listener);
    const own = set;
    return () => {
        own.delete(listener);
        if (own.size === 0 && listeners.get(input) === own)
            listeners.delete(input);
    };
}
/** Whether a pan has taken the contact. */
export function isContactClaimed(session) {
    return claimed.has(session);
}
/** A pan takes the contact: every control of the same input that holds it lets it go, once. */
export function claimContact(input, session) {
    if (claimed.has(session))
        return;
    claimed.add(session);
    let failed = false, failure;
    for (const listener of [...(listeners.get(input) ?? [])])
        try {
            listener(session);
        }
        catch (cause) {
            // Every holder lets go even when a callback of an earlier one throws; the first failure is reported after.
            if (!failed) {
                failed = true;
                failure = cause;
            }
        }
    if (failed)
        throw failure;
}
