// SPDX-License-Identifier: Apache-2.0
// A game's save: settings, progress, unlocked tiers, best marks. It is plain
// data kept under one key, with a version number and the steps that bring an
// older save up to date, so a save from last month's build still loads. A save
// that cannot be read or written never stops the game: the store reports it
// and goes on with the data it has. The storage is given, so the same store
// works over browser storage, a file, or a test's map.
import { EgretError } from '@egret/runtime';
const isObject = (value) => typeof value === 'object' && value !== null;
/** Opens the save under `options.key`, migrating an older one. */
/** Where `value` and its stored form (`stored`, as JSON parsed it) differ, worded for a person; undefined when they do not. */
function firstLoss(value, stored, path = '', depth = 0) {
    const where = path === '' ? 'the data' : path;
    if (depth > 64)
        return where + ' is nested deeper than 64 levels';
    if (typeof value === 'number') {
        if (!Number.isFinite(value))
            return where + ': ' + String(value) + ' is stored as null';
        return stored === value ? undefined : where + ' is not stored as it is';
    }
    if (value === null || typeof value === 'string' || typeof value === 'boolean')
        return stored === value ? undefined : where + ' is not stored as it is';
    if (typeof value === 'bigint')
        return where + ': a bigint cannot be stored';
    if (Array.isArray(value)) {
        if (!Array.isArray(stored) || stored.length !== value.length)
            return where + ' is stored as another list';
        for (let at = 0; at < value.length; at++) {
            const item = at in value ? value[at] : undefined;
            if (item === undefined || typeof item === 'function' || typeof item === 'symbol')
                return where + '[' + at + ']: ' + (at in value ? typeof item : 'a hole') + ' is stored as null';
            const loss = firstLoss(item, stored[at], where + '[' + at + ']', depth + 1);
            if (loss !== undefined)
                return loss;
        }
        return undefined;
    }
    if (typeof value === 'object') {
        const proto = Object.getPrototypeOf(value);
        if ((proto !== Object.prototype && proto !== null) || typeof value.toJSON === 'function')
            return (where + ': ' + (Object.prototype.toString.call(value).slice(8, -1) || 'an object') + ' is stored as plain data');
        if (!isObject(stored) || Array.isArray(stored))
            return where + ' is stored as something other than a table';
        const table = value;
        const parsed = stored;
        for (const name of Object.keys(table)) {
            const item = table[name];
            if (item === undefined || typeof item === 'function' || typeof item === 'symbol')
                continue;
            if (!Object.prototype.hasOwnProperty.call(parsed, name))
                return where + '.' + name + ' is not stored';
            const loss = firstLoss(item, parsed[name], where === 'the data' ? name : where + '.' + name, depth + 1);
            if (loss !== undefined)
                return loss;
        }
        return undefined;
    }
    return where + ': ' + typeof value + ' cannot be stored';
}
/** A deep copy: by `structuredClone` where the platform has it, else through JSON, as the save is stored. */
function copyOf(value) {
    const clone = globalThis.structuredClone;
    return typeof clone === 'function' ? clone(value) : JSON.parse(JSON.stringify(value));
}
export function createSaveStore(options) {
    if (!isObject(options))
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    const { key, version, defaults, storage } = options;
    if (typeof key !== 'string' || key.length === 0 || key.length > 200)
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    if (!Number.isSafeInteger(version) || version < 1)
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    if (typeof defaults !== 'function')
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function')
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    if (options.guard !== undefined && typeof options.guard !== 'boolean')
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    if (options.merge !== undefined && typeof options.merge !== 'function')
        throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
    const guard = options.guard === true;
    const merge = options.merge;
    const migrations = options.migrations ?? {};
    const validate = options.validate ?? ((data) => isObject(data));
    const report = (kind, cause) => {
        try {
            options.onProblem?.({
                kind,
                key,
                ...(cause === undefined ? {} : { cause })
            });
        }
        catch {
            /* A failing listener must not break loading. */
        }
    };
    const keepAside = (original) => {
        const aside = key + '.unread';
        if (storage.getItem(aside) !== original)
            storage.setItem(aside, original);
    };
    // Reads text into data of this version, or explains why not.
    const read = (text) => {
        let envelope;
        try {
            envelope = JSON.parse(text);
        }
        catch (cause) {
            return { problem: 'unreadable', cause };
        }
        if (!isObject(envelope) || !Number.isSafeInteger(envelope.version) || envelope.version < 1)
            return { problem: 'unreadable' };
        if (envelope.version > version)
            return { problem: 'too-new' };
        let data = envelope.data;
        for (let at = envelope.version; at < version; at++) {
            const step = migrations[at];
            if (typeof step !== 'function')
                return { problem: 'too-old' };
            try {
                data = step(data);
            }
            catch (cause) {
                return { problem: 'migration-failed', cause };
            }
        }
        if (!validate(data))
            return { problem: 'invalid' };
        return { data: data, from: envelope.version };
    };
    let data = defaults();
    let loadedVersion;
    let text = null;
    // With `guard`: the text under `key` as this store last loaded or wrote it, or found unreadable or newer (a save of
    // another page that it refused to write over is not taken as seen); the text it loaded and has not yet backed up;
    // and whether the key holds a save of a newer version.
    let known = null;
    let good = null;
    let newer = false;
    // Until a successful write or explicit removal, recovery owns only the original text. A failed
    // getItem leaves known null, so a later write is safe only if the slot proves to be empty.
    let recovering = false;
    let writeMigration = true;
    try {
        text = storage.getItem(key);
    }
    catch (cause) {
        recovering = true;
        report('unreadable', cause);
    }
    known = text;
    if (text !== null) {
        const result = read(text);
        if ('data' in result) {
            data = result.data;
            loadedVersion = result.from;
            if (guard)
                good = text;
        }
        else {
            report(result.problem, result.cause);
            recovering = true;
            try {
                keepAside(text);
            }
            catch (cause) {
                // A full origin might allow a shorter replacement. Do not write a migrated backup
                // over the only copy of the primary save, or retry the failed copy during this open.
                writeMigration = false;
                report('write-failed', cause);
            }
            if (guard && result.problem === 'too-new')
                newer = true;
            else if (guard) {
                // The save of the session before is older by construction, but it reads.
                let backup = null;
                try {
                    backup = storage.getItem(key + '.bak');
                }
                catch {
                    /* No backup to load. */
                }
                const earlier = backup === null ? undefined : read(backup);
                if (earlier !== undefined && 'data' in earlier) {
                    data = earlier.data;
                    loadedVersion = earlier.from;
                }
            }
        }
    }
    // New data that fails the check is not kept or written: the save on disk stays the last good one.
    const refuse = (value) => {
        report('invalid', new TypeError('The new save data fails validate' +
            (isObject(value) ? '' : ': it is ' + (value === null ? 'null' : typeof value) + ', not an object') +
            '. A change that edits in place returns nothing; write it as a block.'));
        return false;
    };
    // The one place a save is stored. The text is built as it always was, and the function the next launch runs on it
    // runs now: a text this store writes under `key` is a text this store reads back without a problem. Nothing is
    // stored, and `data` is not replaced, when it would not be. A merged write alone may replace the
    // other page's text. Retain our own contribution separately for retries if the write fails.
    const commit = (next, replace, merged) => {
        let text;
        try {
            text = JSON.stringify({
                version,
                savedAt: new Date().toISOString(),
                data: next
            });
        }
        catch (cause) {
            report('write-failed', cause);
            return false;
        }
        if (!('data' in read(text))) {
            let loss;
            try {
                loss = firstLoss(next, JSON.parse(text).data);
            }
            catch {
                /* The cause is worded without it. */
            }
            report('invalid', new TypeError(loss === undefined
                ? 'The save data fails validate once it is stored, as the next launch would read it.'
                : 'The save data does not survive being stored, and the next launch would not read it: ' + loss + '.'));
            return false;
        }
        if (guard) {
            let loss;
            try {
                loss = firstLoss(next, JSON.parse(text).data);
            }
            catch {
                loss = 'the data cannot be compared with its stored form';
            }
            if (loss !== undefined) {
                report('invalid', new TypeError('The save data is not stored as it is: ' + loss + '.'));
                return false;
            }
        }
        if (guard || recovering) {
            let current;
            try {
                current = storage.getItem(key);
            }
            catch (cause) {
                report('write-failed', cause);
                return false;
            }
            if (recovering && current !== known) {
                report('write-failed', new EgretError('SAVE_STORE_CONFLICT'));
                return false;
            }
            if (newer)
                return false;
            if (current !== null && current !== (merged?.text ?? known)) {
                // Another page stored a save since this store last saw the key. It is never written over unseen. A write
                // refused here leaves `known` as it was, so every later write is refused too until the store is made again,
                // or merges again: only a merged save that is stored counts as having seen the other one.
                const theirs = read(current);
                if ('data' in theirs) {
                    if (merge === undefined || merged !== undefined) {
                        report('write-failed', new EgretError('SAVE_STORE_CONFLICT'));
                        return false;
                    }
                    let combined;
                    try {
                        combined = merge(theirs.data, copyOf(next));
                    }
                    catch (cause) {
                        report('write-failed', cause);
                        return false;
                    }
                    if (!validate(combined))
                        return refuse(combined);
                    return commit(combined, true, { text: current, mine: next });
                }
                if (theirs.problem === 'too-new') {
                    newer = true;
                    known = current;
                    report('too-new');
                    return false;
                }
                recovering = true;
                known = current;
            }
        }
        try {
            if (good !== null) {
                const backup = key + '.bak';
                try {
                    storage.setItem(backup, good);
                }
                catch (cause) {
                    // Another store may already have kept this exact generation.
                    if (storage.getItem(backup) !== good)
                        throw cause;
                }
                good = null;
            }
            if (recovering && known !== null) {
                // The copy may have failed at quota, or disappeared since opening. Keep checking on
                // retries, even after the copy succeeds, until the primary write also succeeds.
                keepAside(known);
                if (storage.getItem(key) !== known) {
                    report('write-failed', new EgretError('SAVE_STORE_CONFLICT'));
                    return false;
                }
            }
            if (replace)
                data = next;
            storage.setItem(key, text);
            recovering = false;
            known = text;
            return true;
        }
        catch (cause) {
            // Retrying save() must not merge the other page's reward into an already merged copy.
            if (replace)
                data = merged ? merged.mine : next;
            report('write-failed', cause);
            return false;
        }
    };
    // A migrated save is written back at once in its new form.
    if (writeMigration && loadedVersion !== undefined && loadedVersion < version)
        commit(data, false);
    const store = {
        get data() {
            return data;
        },
        get loadedVersion() {
            return loadedVersion;
        },
        save(next) {
            if (next !== undefined && !validate(next))
                return refuse(next);
            return commit(next === undefined ? data : next, next !== undefined);
        },
        update(change) {
            if (typeof change !== 'function')
                throw new EgretError('SAVE_STORE_OPTIONS_INVALID');
            // A copy, so that a change refused, or one that throws halfway, does not reach the data.
            const draft = copyOf(data);
            const result = change(draft);
            const next = result === undefined ? draft : result;
            if (!validate(next))
                return refuse(next);
            return commit(next, true);
        },
        reset() {
            data = defaults();
            return commit(data, false);
        },
        remove() {
            try {
                storage.removeItem(key);
                // The key holds nothing now, so no save of a newer version either: the next write is a first one.
                known = null;
                recovering = false;
                good = null;
                newer = false;
                if (guard)
                    storage.removeItem(key + '.bak');
            }
            catch (cause) {
                report('write-failed', cause);
            }
        },
        export() {
            return JSON.stringify({
                version,
                savedAt: new Date().toISOString(),
                data
            });
        },
        import(imported) {
            if (typeof imported !== 'string')
                return false;
            const result = read(imported);
            if (!('data' in result)) {
                report(result.problem, result.cause);
                return false;
            }
            return commit(result.data, true);
        }
    };
    return store;
}
/** Storage kept in memory: for tests, for a page without browser storage, or for a game played once. */
export function createMemorySaveStorage(initial = {}) {
    const entries = new Map(Object.entries(initial));
    return {
        entries,
        getItem: key => entries.get(key) ?? null,
        setItem: (key, value) => void entries.set(key, String(value)),
        removeItem: key => void entries.delete(key)
    };
}
