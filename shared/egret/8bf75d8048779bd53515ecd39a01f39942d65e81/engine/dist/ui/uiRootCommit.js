import { fail, failBusy } from './uiRootModel.js';
const freeze = Object.freeze;
/** Makes the commit of a root. */
export function createUiRootCommit(context) {
    const { port, display, keyboard, tokens, candidates, candidateEntries, closed, busy, committing, setCommitting, desired, committed, inputGeneration, layerGeneration, leafBindings, clearCandidate, result, publish, sync, retire, retireLeaf } = context;
    return function commitPreparation(preparation) {
        const entry = tokens.get(preparation);
        if (entry === undefined || entry.used)
            fail('UI_PREPARATION_INVALID');
        if (preparation.status === 'pending')
            fail('UI_NOT_READY');
        if (closed()) {
            entry.used = true;
            if (entry.candidate !== undefined)
                clearCandidate(entry.candidate);
            return result('closed', []);
        }
        port.assertIdle();
        if (busy() || committing())
            failBusy(busy());
        display.assertStage();
        if (entry.retired === true ||
            (entry.candidate !== undefined && !candidates.has(entry.candidate)) ||
            preparation.desiredRevision !== desired() ||
            preparation.baseCommittedRevision !== committed() ||
            (entry.candidate !== undefined &&
                (entry.candidate.inputGeneration !== inputGeneration() ||
                    entry.candidate.layerGeneration !== layerGeneration()))) {
            entry.used = true;
            if (entry.candidate !== undefined)
                clearCandidate(entry.candidate);
            return result('stale', []);
        }
        if (preparation.status === 'unchanged') {
            entry.used = true;
            return result('unchanged', []);
        }
        const c = entry.candidate;
        setCommitting(true);
        const errors = [];
        // All child arrays, pool membership, retire lists and the snapshot already exist.
        // Runtime publication and index/reference assignment contain no user callbacks.
        try {
            const keyboardRows = c.rows.map(row => ({
                key: row.key,
                content: c.bindings.get(row.key).content,
                visible: row.visible
            }));
            const freshLeaves = [...c.preparedWindow.leafBindings.values()].filter(leaf => leafBindings().get(leaf.id) !== leaf);
            const restoreFocus = keyboard?.before(keyboardRows);
            // Cancellation callbacks may change or close the UI. Never publish their obsolete proposal.
            if (closed() || desired() !== preparation.desiredRevision || committed() !== preparation.baseCommittedRevision) {
                entry.used = true;
                clearCandidate(c, errors);
                return result(closed() ? 'closed' : 'stale', errors);
            }
            display.commit(c.displayToken);
            c.indexJournal?.apply();
            candidates.delete(c);
            candidateEntries.delete(c);
            delete entry.candidate;
            entry.used = true;
            publish(c);
            try {
                keyboard?.commit(keyboardRows, restoreFocus);
            }
            catch (cause) {
                errors.push(cause);
            }
            // Observers see the new complete revision before any old binding is retired.
            sync(errors);
            for (const leaf of c.retiringLeaves)
                retireLeaf(leaf, errors);
            for (const item of c.retiring)
                retire(item.binding, item.reason, errors);
            for (const s of c.discardedShells) {
                try {
                    s.scope.dispose();
                }
                catch (e) {
                    errors.push(e);
                }
            }
            for (const s of c.oldFills) {
                try {
                    s.dispose();
                }
                catch (e) {
                    errors.push(e);
                }
            }
            // These hooks are post-publication, so native keyboard targets are genuine attached descendants.
            // Old registrations have already been retired; replacing a leaf can safely reuse their IDs.
            for (const leaf of freshLeaves) {
                if (closed())
                    break;
                const source = leaf.source;
                if (leaf.terminal || source?.onAttach === undefined)
                    continue;
                try {
                    source.onAttach.call(source.identity, freeze({
                        theme: leaf.theme,
                        scope: leaf.scope.scope,
                        signal: leaf.scope.signal,
                        width: leaf.width,
                        density: leaf.density,
                        content: leaf.content,
                        committedRevision: committed()
                    }));
                }
                catch (cause) {
                    errors.push(cause);
                }
            }
            return result('committed', errors);
        }
        finally {
            setCommitting(false);
        }
    };
}
