import { fail, number } from './uiRootModel.js';
import { captureReveal, captureSource } from './virtualList.js';
const freeze = Object.freeze;
/** Makes the handle of a root's virtual list. */
export function createUiRootList(context) {
    const { target, keyboard, retentions, heightUpdates, bindingLocked, desired, committed, snapshot, bindings, source, setListSource, revealIntent, setRevealIntent, explicitScroll, setExplicitScroll, admit, open, check, change, retainRow, currentSnapshot } = context;
    return freeze({
        target: target,
        setSource(value) {
            admit('source', () => {
                const revision = desired();
                const captured = captureSource(value);
                keyboard?.validate(captured.byKey.keys());
                check(revision);
                const current = source();
                if (current?.identity === value && current.revision === captured.revision) {
                    if (current.bind !== captured.bind ||
                        current.unbind !== captured.unbind ||
                        current.records.length !== captured.records.length ||
                        current.records.some((r, i) => {
                            const other = captured.records[i];
                            return (r.key !== other.key ||
                                r.contentVersion !== other.contentVersion ||
                                r.estimatedHeight !== other.estimatedHeight ||
                                r.value !== other.value);
                        }))
                        fail('UI_SOURCE_REVISION');
                    return;
                }
                if (current !== undefined && captured.revision <= current.revision)
                    fail('UI_SOURCE_REVISION');
                for (const key of retentions.keys())
                    if (!captured.byKey.has(key) ||
                        (bindingLocked(key) && captured.byKey.get(key)?.contentVersion !== bindings().get(key)?.version))
                        fail('UI_ROW_RETAINED');
                setListSource(captured);
                setRevealIntent(undefined);
                change();
            });
        },
        reveal(key, options) {
            admit('reveal', () => {
                const revision = desired(), intent = captureReveal(key, options);
                check(revision);
                if (intent !== undefined && !source()?.byKey.has(intent.key))
                    fail('UI_UNKNOWN_KEY');
                if (intent === undefined && revealIntent() === undefined)
                    return;
                setRevealIntent(intent);
                // Cancelling restores ordinary committed-anchor preservation, never a staged offset.
                setExplicitScroll(undefined);
                change();
            });
        },
        setScrollOffset(value) {
            admit('scroll', () => {
                const scroll = number(value, -Number.MAX_VALUE, Number.MAX_VALUE);
                // A scroll to where the list is changes nothing while nothing else waits. After a new source in the same turn it is not
                // nothing: the list would follow its anchor to another offset, and this says where it is to be instead.
                if (revealIntent() === undefined &&
                    (explicitScroll() === scroll ||
                        (explicitScroll() === undefined && snapshot().scrollOffset === scroll && desired() === committed())))
                    return;
                setRevealIntent(undefined);
                setExplicitScroll(scroll);
                change();
            });
        },
        updateHeights(values) {
            admit('heights', () => {
                const revision = desired(), seen = new Set(), accepted = [];
                for (const v of values) {
                    const key = v.key, height = number(v.height, 1, 1048576), contentVersion = v.contentVersion;
                    const current = source();
                    if (seen.has(key) || !current?.byKey.has(key))
                        fail('UI_VALUE_INVALID');
                    seen.add(key);
                    if (current.byKey.get(key).contentVersion === contentVersion)
                        accepted.push({
                            key,
                            height,
                            contentVersion
                        });
                }
                check(revision);
                if (accepted.length === 0)
                    return;
                for (const v of accepted)
                    heightUpdates.set(v.key, v);
                change();
            });
        },
        focus(key, options) {
            open();
            if (keyboard === undefined)
                fail('UI_KEYBOARD_UNAVAILABLE');
            keyboard.focus(key, options);
        },
        getFocus() {
            return keyboard?.getFocus() ?? freeze({ key: undefined, focusVisible: false });
        },
        retain(key, reason) {
            return retainRow(key, reason);
        },
        snapshot() {
            return currentSnapshot();
        }
    });
}
