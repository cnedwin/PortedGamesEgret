// Even two transparent canvases that point at one another get just one hop per original event.
const forwarded = new WeakSet();
const FORWARDED = [
    'pointerdown',
    'pointermove',
    'pointerup',
    'pointercancel',
    'click',
    'wheel',
    'contextmenu',
    'dblclick'
];
export function forwardOverlayPointers(overlay, canvas, game, empty, options) {
    const doc = overlay.ownerDocument, win = doc.defaultView ?? globalThis;
    // Pointers that started on an empty part of the interface belong to the 3D canvas until they lift.
    const passing = new Set();
    let pendingClick;
    const reportHoverFailure = (cause) => {
        if (options.onError !== undefined)
            options.onError(cause);
        else if (typeof globalThis.reportError === 'function')
            globalThis.reportError(cause);
        else
            void Promise.reject(cause);
    };
    const forward = (event) => {
        if (options.passThrough === false || forwarded.has(event))
            return;
        const pointer = event;
        const id = Number.isSafeInteger(pointer.pointerId) ? pointer.pointerId : -1;
        // A scene listener may obtain actual native capture from a forwarded down. Its trusted terminal
        // event then bypasses the overlay. Never retain that ownership for the next use of the same id.
        if (event.target !== overlay) {
            if (event.isTrusted && (event.type === 'pointerup' || event.type === 'pointercancel')) {
                passing.delete(id);
                if (pointer.isPrimary)
                    pendingClick = undefined;
            }
            return;
        }
        let send;
        if (event.type === 'pointerdown') {
            passing.delete(id);
            if (pointer.isPrimary)
                pendingClick = undefined;
            send = empty(pointer);
            if (send)
                passing.add(id);
        }
        else if (event.type === 'pointerup' || event.type === 'pointercancel') {
            send = passing.delete(id);
            if (pointer.isPrimary) {
                // Native click is separate from the pointer pair. A drag out of UI cannot acquire scene click ownership.
                pendingClick =
                    send && event.isTrusted && event.type === 'pointerup' && pointer.button === 0 && empty(pointer)
                        ? { id, x: pointer.clientX, y: pointer.clientY }
                        : undefined;
            }
        }
        else if (event.type === 'click') {
            const claimed = pendingClick;
            if (event.isTrusted)
                pendingClick = undefined;
            // Older browsers can report a trusted click as MouseEvent without an identifier.
            send =
                event.isTrusted &&
                    pointer.detail > 0 &&
                    claimed !== undefined &&
                    (id === claimed.id ||
                        (id === -1 && Math.abs(pointer.clientX - claimed.x) <= 1 && Math.abs(pointer.clientY - claimed.y) <= 1));
        }
        else if (event.type === 'pointermove') {
            // A drag that began on the scene stays with it; a hover goes where the interface is empty.
            send = passing.has(id) || (pointer.buttons === 0 && empty(pointer));
        }
        else
            send = empty(pointer);
        if (!send)
            return;
        event.stopImmediatePropagation();
        if (event.type !== 'pointermove' || passing.has(id))
            event.preventDefault();
        const Kind = event.constructor ?? Event;
        const copy = new Kind(event.type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            detail: pointer.detail,
            clientX: pointer.clientX,
            clientY: pointer.clientY,
            screenX: pointer.screenX,
            screenY: pointer.screenY,
            movementX: pointer.movementX,
            movementY: pointer.movementY,
            button: pointer.button,
            buttons: pointer.buttons,
            pointerId: pointer.pointerId,
            pointerType: pointer.pointerType,
            isPrimary: pointer.isPrimary,
            pressure: pointer.pressure,
            ctrlKey: pointer.ctrlKey,
            shiftKey: pointer.shiftKey,
            altKey: pointer.altKey,
            metaKey: pointer.metaKey,
            deltaX: event.deltaX,
            deltaY: event.deltaY,
            deltaMode: event.deltaMode
        });
        forwarded.add(copy);
        canvas.dispatchEvent(copy);
        // A scene-owned original never reaches the overlay adapter. End its former hover, even if an
        // app's leave callback fails: the scene has already received its event.
        if (game.hover?.state === 'active' &&
            id >= 0 &&
            (pointer.pointerType === 'mouse' || pointer.pointerType === 'pen')) {
            try {
                if (event.type === 'pointerdown')
                    game.hover.leave(id, 'contact');
                else if (event.type === 'pointercancel')
                    game.hover.leave(id, 'pointercancel');
                else if (event.type === 'pointermove')
                    game.hover.leave(id, pointer.buttons === 0 ? 'outside' : 'contact');
            }
            catch (cause) {
                reportHoverFailure(cause);
            }
        }
    };
    // Capturing on the window runs before the 2D game's own listeners on the overlay.
    for (const type of FORWARDED)
        win.addEventListener(type, forward, { capture: true, passive: false });
    const releaseOwnership = () => {
        passing.clear();
        pendingClick = undefined;
    };
    const visibility = () => {
        if (doc.visibilityState === 'hidden')
            releaseOwnership();
    };
    const lock = () => {
        releaseOwnership();
        if (doc.pointerLockElement !== null && game.hover?.state === 'active') {
            try {
                game.hover.leaveAll('outside');
            }
            catch (cause) {
                reportHoverFailure(cause);
            }
        }
    };
    win.addEventListener('blur', releaseOwnership);
    win.addEventListener('pagehide', releaseOwnership);
    doc.addEventListener('visibilitychange', visibility);
    doc.addEventListener('pointerlockchange', lock);
    return () => {
        for (const type of FORWARDED)
            win.removeEventListener(type, forward, { capture: true });
        win.removeEventListener('blur', releaseOwnership);
        win.removeEventListener('pagehide', releaseOwnership);
        doc.removeEventListener('visibilitychange', visibility);
        doc.removeEventListener('pointerlockchange', lock);
        releaseOwnership();
    };
}
