const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const travel = (a) => Math.hypot(a.x - a.startX, a.y - a.startY);
const finite = (x) => Number.isFinite(x);
const maxSteps = 65536;
const noButtons = Object.freeze([]);
const neutral = Object.freeze({ x: 0, y: 0, scale: 1, held: noButtons, pressed: noButtons });
const cancelledTogether = new Set([
    'blur',
    'hidden',
    'pagehide',
    'viewport',
    'suspended',
    'dispose',
    'error'
]);
const validRole = (role) => role === 'stick' ||
    role === 'field' ||
    (typeof role?.button === 'string' && role.button.length > 0 && role.button.length <= 128);
function reducer(settings) {
    const { radius = 48, deadZone = 8, handoff, pinch = false } = settings;
    if (!finite(radius) ||
        radius <= 0 ||
        !finite(deadZone) ||
        deadZone < 0 ||
        typeof pinch !== 'boolean' ||
        (handoff !== undefined && (!finite(handoff) || handoff <= 0)))
        throw new TypeError('Invalid touch pad distances or pinch flag');
    let owner, candidate;
    let field, pair;
    let loading = false, scale = 1;
    const held = new Map(), pressed = new Map();
    const idle = () => !loading && !owner && !candidate && !field && !pair && !held.size && !pressed.size && scale === 1;
    const rebase = () => {
        if (owner && (pair === owner || field === owner)) {
            owner.startX = owner.x;
            owner.startY = owner.y;
        }
        pair = undefined;
        field = undefined;
    };
    const clear = (keepStick) => {
        rebase();
        if (!keepStick)
            owner = candidate = undefined;
        held.clear();
        pressed.clear();
        scale = 1;
    };
    function begin(s) {
        const { id, x, y, role } = s;
        if (role === undefined || (loading && role !== 'stick'))
            return;
        if (typeof role === 'object') {
            held.set(id, role.button);
            pressed.set(id, role.button);
            return;
        }
        const finger = { id, x, y, startX: x, startY: y };
        if (role === 'stick') {
            if (!owner) {
                owner = finger;
                if (field && !pair)
                    pair = owner;
            }
            else if (!pair && handoff !== undefined && !candidate)
                candidate = finger;
        }
        else if (pinch && !pair && !candidate) {
            if (field)
                pair = finger;
            else if (!owner || travel(owner) <= deadZone) {
                field = finger;
                pair = owner;
            }
        }
    }
    function move(s) {
        const finger = owner?.id === s.id
            ? owner
            : candidate?.id === s.id
                ? candidate
                : field?.id === s.id
                    ? field
                    : pair?.id === s.id
                        ? pair
                        : undefined;
        if (!finger)
            return;
        const previous = pair && field ? distance(pair, field) : 0;
        finger.x = s.x;
        finger.y = s.y;
        if (candidate === finger && handoff !== undefined && travel(finger) >= handoff) {
            // Retire only the pad's old owner. Its late move/up and a button held by another finger are independent.
            owner = candidate;
            candidate = undefined;
        }
        if (pair && field && (finger === pair || finger === field)) {
            const next = distance(pair, field);
            if (previous > 0 && next > 0) {
                const factor = scale * (next / previous);
                if (finite(factor) && factor > 0)
                    scale = factor;
            }
        }
    }
    function finish(s) {
        if (s.kind === 'cancel')
            pressed.delete(s.id);
        held.delete(s.id);
        if (candidate?.id === s.id)
            candidate = undefined;
        if (field?.id === s.id || pair?.id === s.id)
            rebase();
        if (owner?.id === s.id) {
            owner = candidate;
            candidate = undefined;
        }
        // A reason such as 'suspended' is valid for a single contact too. Only the final cancellation
        // of a group can retire unrelated unconsumed edges and zoom.
        if (s.kind === 'cancel' &&
            s.reason &&
            cancelledTogether.has(s.reason) &&
            !owner &&
            !candidate &&
            !field &&
            !pair &&
            !held.size) {
            pressed.clear();
            scale = 1;
        }
    }
    function read() {
        const steering = !loading && owner && owner !== pair ? owner : undefined;
        if (!steering && scale === 1 && !held.size && !pressed.size)
            return neutral;
        const length = steering ? travel(steering) : 0;
        const amount = length > deadZone ? Math.min(1, (length - deadZone) / radius) / length : 0;
        const frame = {
            x: steering && amount ? (steering.x - steering.startX) * amount : 0,
            y: steering && amount ? (steering.y - steering.startY) * amount : 0,
            ...(steering ? { origin: { x: steering.startX, y: steering.startY } } : {}),
            scale,
            held: held.size ? [...new Set(held.values())] : noButtons,
            pressed: pressed.size ? [...new Set(pressed.values())] : noButtons
        };
        pressed.clear();
        scale = 1;
        return frame;
    }
    function apply(s) {
        switch (s.kind) {
            case 'loading':
                if (loading !== s.value) {
                    clear(true);
                    loading = s.value;
                }
                break;
            case 'reset':
                clear(false);
                loading = false;
                break;
            case 'begin':
                begin(s);
                break;
            case 'move':
                move(s);
                break;
            case 'end':
            case 'cancel':
                finish(s);
                break;
        }
    }
    return { apply, read, idle };
}
/** Observe public pointer notifications. Register the result with the owning scope or call dispose. */
export function createPlayTouchPad(input, options) {
    const { pick, radius, deadZone, handoff, pinch } = options;
    if (typeof pick !== 'function')
        throw new TypeError('A touch pad needs a pick function');
    const settings = Object.freeze({
        radius: radius ?? 48,
        deadZone: deadZone ?? 8,
        ...(handoff === undefined ? {} : { handoff }),
        pinch: pinch ?? false
    });
    const state = reducer(settings);
    let disposed = false;
    let capture;
    function send(step) {
        capture?.(step);
        state.apply(step);
    }
    // A pad can be attached mid-gesture. Ignore late samples of earlier sessions and excluded controls.
    const admitted = new Set();
    const stop = input.observe(({ kind, contact, reason }) => {
        const { session, timestamp: time, globalX: x, globalY: y } = contact;
        if (disposed || session.pointerType !== 'touch')
            return;
        const role = kind === 'begin' ? pick(x, y) : undefined;
        if (kind === 'begin') {
            if (disposed || role === undefined || !validRole(role) || !input.contacts.some(c => c.session === session))
                return;
            admitted.add(session.id);
        }
        else {
            if (!admitted.has(session.id))
                return;
            if (kind !== 'move')
                admitted.delete(session.id);
        }
        send({
            kind,
            id: session.id,
            pointerId: session.pointerId,
            x,
            y,
            time,
            ...(role === undefined ? {} : { role: typeof role === 'object' ? { button: role.button } : role }),
            ...(reason === undefined ? {} : { reason })
        });
    });
    return {
        read() {
            capture?.({ kind: 'read' });
            return state.read();
        },
        setLoading(value) {
            if (typeof value !== 'boolean')
                throw new TypeError('Expected a boolean loading state');
            if (!disposed)
                send({ kind: 'loading', value });
        },
        reset() {
            if (!disposed)
                send({ kind: 'reset' });
        },
        record(limit = 4096) {
            if (!Number.isInteger(limit) || limit < 1 || limit > maxSteps)
                throw new RangeError('Invalid trace capacity');
            if (disposed || capture || input.state !== 'active' || !state.idle() || input.contacts.length || admitted.size)
                throw new Error('Start recording on an idle, open pad');
            const steps = [];
            let truncated = false;
            const append = (step) => {
                if (steps.length < limit)
                    steps.push(step);
                else
                    truncated = true;
            };
            capture = append;
            return () => {
                if (capture === append)
                    capture = undefined;
                return { version: 1, settings, steps: steps.slice(), truncated };
            };
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            stop();
            admitted.clear();
            send({ kind: 'reset' });
            capture = undefined;
        }
    };
}
/** Reproduce reads, including the timing of button and zoom consumption, without dispatching native events. */
export function replayPlayTouchTrace(trace) {
    if (trace?.version !== 1 ||
        !trace.settings ||
        typeof trace.settings !== 'object' ||
        Array.isArray(trace.settings) ||
        typeof trace.truncated !== 'boolean' ||
        !Array.isArray(trace.steps) ||
        trace.steps.length > maxSteps)
        throw new TypeError('Invalid touch trace');
    const state = reducer(trace.settings);
    const frames = [];
    const active = new Map();
    let lastId = -1;
    for (const step of trace.steps) {
        if (step?.kind === 'read') {
            frames.push(state.read());
            continue;
        }
        if (step?.kind === 'loading') {
            if (typeof step.value !== 'boolean')
                throw new TypeError('Invalid loading step');
        }
        else if (step?.kind !== 'reset') {
            if (!step ||
                !('id' in step) ||
                !['begin', 'move', 'end', 'cancel'].includes(step.kind) ||
                !Number.isSafeInteger(step.id) ||
                !Number.isSafeInteger(step.pointerId) ||
                step.pointerId === -1 ||
                step.pointerId < -2147483648 ||
                !finite(step.time) ||
                step.time < 0 ||
                !finite(step.x) ||
                !finite(step.y))
                throw new TypeError('Invalid touch trace step');
            if (step.kind === 'begin') {
                // The public router admits at most 32 concurrent contacts and never reuses logical IDs.
                if (step.role === undefined ||
                    !validRole(step.role) ||
                    active.size >= 32 ||
                    step.id <= lastId ||
                    active.has(step.pointerId))
                    throw new TypeError('Invalid touch trace start');
                lastId = step.id;
                active.set(step.pointerId, step.id);
            }
            else {
                if (active.get(step.pointerId) !== step.id)
                    throw new TypeError('Unknown touch trace session');
                if (step.kind !== 'move')
                    active.delete(step.pointerId);
            }
        }
        state.apply(step);
    }
    return frames;
}
