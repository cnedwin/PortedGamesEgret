import { engrave } from './engraving.mjs';
// The field and its picker have fixed, non-scrolling boxes. Let Play publish the real
// tree on every change, including keyboard / accessibility focus changes
// made during its own tick. Leave explicit reads and all other views live.
export function createFieldPublication(semantics, field) {
  let dirty = true, lastField, lastFocus;
  function invalidate() { dirty = true; }
  function publish(layoutRevision) {
    const current = field(), focus = current?.focused;
    if (current && current === lastField && !dirty && focus === lastFocus &&
        layoutRevision === semantics.snapshot.layoutRevision) return semantics.snapshot;
    lastField = current;
    lastFocus = focus;
    dirty = false;
    return semantics.publish(layoutRevision);
  }
  function watch(bind) {
    // A field part is named by the label or text read by Play. Read each
    // binding only once and keep its actual value as the change signal.
    for (const binding of Object.values(bind)) {
      for (const key of ['text','label','visible','disabled']) {
        const read = binding[key];
        if (!read) continue;
        let previous;
        binding[key] = state => {
          const next = read(state);
          if (next !== previous) { previous = next; invalidate(); }
          return next;
        };
      }
    }
  }
  const tree = Object.create(semantics, { publish: { value: publish } });
  return { tree, watch, invalidate };
}

/** Small registry over the public play view handles. No independent drawing or input layer. */
export function createCanalUi(game, app, semantics, publication) {
  const views = new Map();
  // A single upgrade sheet survives repeated selections on the same field.
  // The native view owns its text atlas, hit testing, focus and accessibility.
  let upgradeSheet;
  function dispose(entry) {
    entry.view.close();
    entry.decorate.dispose?.();
  }
  function reuseUpgrade(built, focus) {
    const entry = upgradeSheet;
    const paper = built.description.root.children[0];
    entry.model.bind = built.bind;
    entry.description.label = built.description.label;
    const root = entry.view.get('picker-paper').parent;
    root.x = entry.origin.x + paper.x - entry.paper.x;
    root.y = entry.origin.y + paper.y - entry.paper.y;
    entry.view.show();
    entry.view.refresh();
    views.set('picker', entry);
    publication.invalidate();
    if (focus) entry.view.focus(focus);
    return entry.view;
  }
  const partNames = root => {
    const result = [];
    const walk = part => {
      if (part.name) result.push(part.name);
      for (const child of part.children ?? []) walk(child);
    };
    walk(root);
    return result;
  };
  function close(id) {
    const entry = views.get(id);
    if (!entry) return;
    views.delete(id);
    publication.invalidate();
    if (entry === upgradeSheet) {
      entry.model.bind = null;
      entry.view.hide();
    }
    else dispose(entry);
    if (id === 'field' && upgradeSheet) {
      dispose(upgradeSheet);
      upgradeSheet = undefined;
    }
  }
  function show(id, built, options = {}) {
    close(id);
    const { description, initialFocus } = built;
    const { focus, ...native } = options;
    let bind = built.bind, model;
    if (id === 'picker' && bind.upgrade) {
      if (upgradeSheet) return reuseUpgrade(built, focus);
      model = {bind};
      bind = {};
      for (const [name, bindings] of Object.entries(model.bind)) {
        bind[name] = {};
        for (const [key, read] of Object.entries(bindings)) {
          // Play can poll a hidden view. Freeze its last displayed values
          // and release all closures that referenced the selected tower.
          let value;
          if (typeof read !== 'function') bind[name][key] = read;
          else if (key === 'tap') bind[name][key] = (state, activation) => model.bind?.[name][key](state, activation);
          else bind[name][key] = state => {
            if (model.bind) value = model.bind[name][key](state);
            return value;
          };
        }
      }
    }
    if (id === 'field' || id === 'picker') publication.watch(bind);
    const view = game.show(description, { state: app, bind, ...(initialFocus ? { initialFocus } : {}), ...native });
    const names = partNames(description.root), targets = names.filter(name => bind?.[name]?.tap).reverse();
    views.set(id, { view, decorate:engrave(id,view,description,bind,app,game), names: new Set(names), targets });
    if (model) {
      upgradeSheet = views.get(id);
      const {x,y} = view.get('picker-paper').parent;
      Object.assign(upgradeSheet,{model,description,paper:description.root.children[0],origin:{x,y}});
    }
    if (focus) view.focus(focus);
    return view;
  }
  function find(name) {
    for (const { view, names } of [...views.values()].reverse()) {
      if (!view.visible || !names.has(name) || !view.shows(name)) continue;
      return view;
    }
    return null;
  }
  function rect(name) { return find(name)?.rect(name) ?? null; }
  function point(name) {
    if (!find(name)) return null;
    // Authored view.rect does not include scrolling or ancestor transforms.
    // Semantic bounds are already clipped and in actual stage coordinates.
    const snapshot = semantics.publish();
    const node = [...snapshot.nodes].reverse().find(n => n.id.endsWith(':' + name) && !n.hidden && !n.inert && n.bounds.width > 0 && n.bounds.height > 0);
    if (!node) return null;
    const r = node.bounds, box = game.canvas.getBoundingClientRect(), screen = game.screen;
    return { x: box.left + (r.x + r.width * .5) * box.width / screen.width,
      y: box.top + (r.y + r.height * .5) * box.height / screen.height };
  }
  function hit(x, y, except) {
    for (const [id, { view, targets }] of [...views].reverse()) {
      if (!view.visible || id === except) continue;
      for (const name of targets) {
        if (!view.shows(name)) continue;
        const r = view.visibleRect(name);
        if (!r) continue;
        if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) return name;
      }
    }
    return null;
  }
  return {
    show, close, rect, point, hit,
    async titleReady() {
      // A turn can replace the entire view while its atlas is being prepared.
      for (let entry = views.get('title'); entry; entry = views.get('title')) {
        const { view, names } = entry;
        try {
          await Promise.all([...names].filter(name => view.shows(name)).map(name => view.textReady(name)));
        } catch (cause) {
          if (entry === views.get('title') && cause.name !== 'AbortError') throw cause;
        }
        if (entry === views.get('title')) return;
      }
    },
    view: id => views.get(id)?.view,
    get: name => find(name)?.get(name) ?? null,
    focus: name => find(name)?.focus(name) ?? false,
    get focused() {
      let focused = null;
      for (const {view} of views.values()) if (view.visible && view.focused) focused = view.focused;
      return focused;
    },
    get fixedField() {
      const field = views.get('field')?.view, picker = views.get('picker')?.view;
      if (!field?.visible || views.size !== (picker ? 2 : 1)) return undefined;
      return picker?.focused ? picker : field;
    },
    // Play reads and paints bindings just before rendering. Apply custom
    // decorations afterwards without requesting a second binding pass.
    decorate() { for (const { view, decorate } of views.values()) if (view.visible) decorate(); },
    clear() { for (const id of [...views.keys()].reverse()) close(id); }
  };
}
