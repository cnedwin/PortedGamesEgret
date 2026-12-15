import { UiHeightIndex } from '@egret/runtime/ui';
import { leafConstraintTree, leafMeasuredTree } from './leafContent.js';
import { sameThemeMetrics } from './theme.js';
import { createUiRootDisplayDraft, stageUiRootDisplay } from './uiRootDisplay.js';
import { fail, number } from './uiRootModel.js';
import { revealScroll } from './virtualList.js';
const freeze = Object.freeze;
/** Makes the preparation of a root: given the revision wanted, it prepares that revision one round further. */
export function createUiRootPreparation(context) {
    const { port, display, id, listId, overscan, residentCap, retainedCap, rootWrapper, listWrapper, retentions, heightUpdates, dirty, bindingLocked, desired, committed, preparedWindow, setPreparedWindow, theme, paintThemeOnly, tree, leafContents, source, size, density, position, explicitScroll, revealIntent, plan, committedTheme, committedSource, committedIndex, snapshot, bindings, leafBindings, pool, shells, fills, layerOrigin, layerVisible, layerPointer, inputGeneration, layerGeneration, layout, check, token, discardWindow, counters, compatible, makeBinding, makeLeafBinding } = context;
    function selected(index, scroll, height) {
        const selected = [];
        if (index.size === 0)
            return selected;
        const range = index.range(scroll, height, overscan);
        for (let i = range.start; i < range.end; i++)
            selected.push(index.keyAt(i));
        for (const key of retentions.keys())
            if (!selected.includes(key))
                selected.push(key);
        if (selected.length > residentCap)
            fail('UI_LIMIT');
        let retainedOnly = 0;
        for (const key of retentions.keys()) {
            const i = index.indexOf(key);
            if (i < range.start || i >= range.end)
                retainedOnly++;
        }
        if (retainedOnly > retainedCap)
            fail('UI_LIMIT');
        return selected;
    }
    function makeWindow(revision) {
        return {
            theme: theme(),
            paintOnly: paintThemeOnly() && plan() !== undefined,
            cleanupErrors: [],
            revision,
            source: source(),
            index: undefined,
            plan: undefined,
            box: undefined,
            width: 0,
            height: 0,
            scroll: 0,
            round: 0,
            heights: new Map(heightUpdates),
            bindings: new Map(),
            leafBindings: new Map()
        };
    }
    function initializeWindow(w) {
        const baseTree = tree(), sources = leafContents(), widths = new Map();
        if (sources.size !== 0) {
            if (w.paintOnly) {
                for (const box of plan().boxes)
                    if (sources.has(box.id))
                        widths.set(box.id, box.innerWidth);
            }
            else
                layout(leafConstraintTree(baseTree, sources, widths), size(), density());
            check(w.revision);
            const work = [], force = new Set();
            function collectMeasureDirty(node, ancestorDirty) {
                const measureDirty = ancestorDirty || dirty.get(node.id) === 'measure' || !sameThemeMetrics(committedTheme(), w.theme);
                if (node.kind === 'leaf' && measureDirty)
                    force.add(node.id);
                for (const child of node.children ?? [])
                    collectMeasureDirty(child, measureDirty);
            }
            collectMeasureDirty(baseTree.root, false);
            for (const [name, captured] of sources) {
                const width = number(widths.get(name), Number.MIN_VALUE, 16384), prior = leafBindings().get(name);
                if (!force.has(name) &&
                    prior !== undefined &&
                    !prior.terminal &&
                    prior.theme === w.theme &&
                    prior.source?.identity === captured.identity &&
                    prior.source.revision === captured.revision &&
                    prior.source.prepare === captured.prepare &&
                    prior.source.onAttach === captured.onAttach &&
                    prior.width === width &&
                    prior.density === density()) {
                    w.leafBindings.set(name, prior);
                    continue;
                }
                const promise = makeLeafBinding(w, name, captured, width);
                void promise.catch(() => { });
                work.push(promise);
                check(w.revision);
            }
            return Promise.all(work).then(() => {
                check(w.revision);
                completeWindow(w, baseTree);
            });
        }
        completeWindow(w, baseTree);
    }
    function completeWindow(w, baseTree) {
        const measures = new Map();
        for (const [name, binding] of w.leafBindings)
            measures.set(name, binding.measure);
        const layoutDirty = !sameThemeMetrics(committedTheme(), w.theme)
            ? new Map(dirty).set(baseTree.root.id, 'measure')
            : dirty;
        const nextPlan = w.paintOnly
            ? plan()
            : layout(measures.size === 0 ? baseTree : leafMeasuredTree(baseTree, measures), size(), density(), plan(), layoutDirty);
        check(w.revision);
        const box = nextPlan.boxes.find(b => b.id === listId), width = box?.innerWidth ?? 0, height = box?.innerHeight ?? 0;
        if (box !== undefined && (width <= 0 || height <= 0))
            fail('UI_VALUE_INVALID');
        const index = w.source === undefined
            ? undefined
            : sameThemeMetrics(committedTheme(), w.theme) &&
                w.source === committedSource() &&
                committedIndex() !== undefined &&
                snapshot().boxes.find(b => b.id === listId)?.innerWidth === width &&
                snapshot().density === density()
                ? committedIndex()
                : new UiHeightIndex(w.source.records, width, density(), sameThemeMetrics(committedTheme(), w.theme) ? committedIndex() : undefined);
        for (const key of retentions.keys()) {
            const b = bindings().get(key);
            if (!w.source?.byKey.has(key) ||
                (bindingLocked(key) &&
                    b !== undefined &&
                    (b.theme !== w.theme ||
                        w.source?.byKey.get(key)?.contentVersion !== b.version ||
                        width !== b.width ||
                        density() !== b.density)))
                fail('UI_ROW_RETAINED');
        }
        const scrollTo = explicitScroll(), base = committedIndex();
        const scroll = index === undefined
            ? 0
            : scrollTo !== undefined
                ? index.clampScroll(scrollTo, height)
                : base === undefined
                    ? 0
                    : index.preserveAnchor(snapshot().anchor, base, height);
        w.plan = nextPlan;
        w.box = box;
        w.width = width;
        w.height = height;
        w.index = index;
        w.scroll = scroll;
    }
    // Where a round scrolls the window: where a reveal puts its row, where the list was asked to scroll, where the window
    // already is before the first commit, or where the committed anchor falls.
    function scrollOf(view, w) {
        const intent = revealIntent(), scrollTo = explicitScroll(), base = committedIndex();
        return intent !== undefined
            ? revealScroll(view, intent, snapshot().scrollOffset, w.height)
            : scrollTo !== undefined
                ? view.clampScroll(scrollTo, w.height)
                : base === undefined
                    ? view.clampScroll(w.scroll, w.height)
                    : view.preserveAnchor(snapshot().anchor, base, w.height);
    }
    // Each explicit prepare expands the detached preparedWindow once, with a hard eight-round limit.
    async function prepareWork(revision) {
        if (desired() === committed())
            return token('unchanged');
        const kept = preparedWindow();
        const w = kept === undefined || kept.revision !== revision ? makeWindow(revision) : kept;
        if (w !== kept)
            setPreparedWindow(w);
        if (w.plan === undefined) {
            const initialization = initializeWindow(w);
            if (initialization !== undefined)
                await initialization;
        }
        check(revision);
        w.round++;
        if (w.round > 8) {
            discardWindow();
            fail('UI_LAYOUT_UNSTABLE');
        }
        let journal = w.index?.stageHeights([...w.heights.values()]);
        let view = journal ?? w.index;
        if (view !== undefined)
            w.scroll = scrollOf(view, w);
        const keys = view === undefined ? [] : selected(view, w.scroll, w.height);
        const work = [];
        for (const key of keys) {
            if (compatible(w.bindings.get(key), w, key))
                continue;
            const live = bindings().get(key);
            if (compatible(live, w, key)) {
                w.bindings.set(key, live);
                continue;
            }
            const promise = makeBinding(w, key);
            void promise.catch(() => { });
            work.push(promise);
            check(revision);
        }
        // Do not retain Fenwick base/journal references across ignored callbacks.
        journal = undefined;
        view = undefined;
        await Promise.all(work);
        check(revision);
        journal = w.index?.stageHeights([...w.heights.values()]);
        view = journal ?? w.index;
        if (view !== undefined)
            w.scroll = scrollOf(view, w);
        const finalKeys = view === undefined ? [] : selected(view, w.scroll, w.height);
        if (finalKeys.some(key => !compatible(w.bindings.get(key), w, key))) {
            if (w.round >= 8) {
                discardWindow();
                fail('UI_LAYOUT_UNSTABLE');
            }
            return token('pending');
        }
        const draft = createUiRootDisplayDraft(pool(), shells(), finalKeys);
        const { updates, nextBindings, nextShells, freshShells, fillScopes, rows } = draft;
        try {
            stageUiRootDisplay(draft, {
                w,
                finalKeys,
                view,
                shells: shells(),
                port,
                display,
                tree: tree(),
                listWrapper,
                listId,
                rootWrapper,
                layerOrigin: layerOrigin(),
                position: position(),
                size: size(),
                layerVisible: layerVisible(),
                layerPointer: layerPointer()
            });
            const displayToken = display.prepare(rootWrapper, updates);
            check(revision);
            const nextSnapshot = freeze({
                theme: w.theme,
                id: listId ?? id,
                rootId: id,
                committedRevision: revision,
                desiredRevision: revision,
                origin: position(),
                viewport: size(),
                density: density(),
                boxes: w.plan.boxes,
                rows: freeze(rows),
                scrollOffset: w.scroll,
                scrollExtent: view?.totalHeight ?? 0,
                anchor: view?.anchor(w.scroll),
                counters: counters(rows, w.index)
            });
            const used = new Set(nextShells.values()), availablePool = [...pool(), ...shells().values()].filter((s, i, a) => !used.has(s) && a.indexOf(s) === i), nextPool = availablePool.slice(0, residentCap - nextShells.size), discardedShells = availablePool.slice(residentCap - nextShells.size);
            const retiring = [];
            for (const [key, b] of bindings())
                if (nextBindings.get(key) !== b)
                    retiring.push({
                        binding: b,
                        reason: w.source?.byKey.has(key)
                            ? w.source.byKey.get(key).contentVersion === b.version
                                ? 'recycle'
                                : 'replace'
                            : 'delete'
                    });
            for (const b of w.bindings.values())
                if (nextBindings.get(b.key) !== b && !retiring.some(r => r.binding === b))
                    retiring.push({
                        binding: b,
                        reason: 'recycle'
                    });
            return token('ready', {
                nextPool,
                discardedShells,
                retiring,
                oldFills: fills(),
                retiringLeaves: [...leafBindings().values()].filter(binding => w.leafBindings.get(binding.id) !== binding),
                preparedWindow: w,
                rows: nextSnapshot.rows,
                bindings: nextBindings,
                shells: nextShells,
                freshShells,
                fillScopes,
                displayToken,
                indexJournal: journal,
                snapshot: nextSnapshot,
                inputGeneration: inputGeneration(),
                layerGeneration: layerGeneration()
            });
        }
        catch (e) {
            for (const s of freshShells)
                s.scope.dispose();
            for (const s of fillScopes)
                s.dispose();
            throw e;
        }
    }
    return prepareWork;
}
