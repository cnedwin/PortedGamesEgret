// Only the player portrait may use this adapter. The existing game timeline owns hit timing.
import { admitResourceManifest } from '@egret/contracts/resources';

const manifestUrl = new URL('../../assets/spine-43/fire.manifest.json', import.meta.url);
const baseUrl = new URL('../../', import.meta.url);
const assetId = 'e_fire';
const idleEntryWindow = 0.1;

function runtimeAvailable() {
  try {
    return Boolean(import.meta.resolve('@egret/spine') && import.meta.resolve('@egret/spine/web'));
  } catch {
    return false;
  }
}

function errorCodes(error) {
  const codes = [];
  for (let next = error; next && codes.length < 5; next = next.cause) {
    codes.push(String(next.code ?? next.message ?? next));
  }
  return codes.join(' → ');
}

export function createSpinePortrait({ game, fallback, holder, observe = false }) {
  const engine = game.engine;
  const events = [];
  let state = 'unavailable', failure = null;
  let pose = 'idle', time = 0, placement;
  let owner, loader, player, display;
  let sampledPose, sampledTime = 0, elapsed = 0, tickId = 0;
  let renderer = 'layers';
  holder.addChild(fallback.holder);

  function clean() {
    if (display?.node.parent === holder) holder.removeChild(display.node);
    try {
      if (owner?.state === 'open') owner.dispose();
    } catch (error) {
      if (observe) failure = [failure, errorCodes(error)].filter(Boolean).join(' → ');
    }
    if (loader) void loader.close().catch((error) => {
      if (observe) failure = [failure, errorCodes(error)].filter(Boolean).join(' → ');
    });
    player = display = undefined;
    renderer = 'layers';
    fallback.holder.visible = true;
  }

  function refuse(error) {
    state = 'fallback';
    failure = errorCodes(error);
    clean();
  }

  function position() {
    if (!display || !placement) return;
    const [x, y, scale] = placement;
    display.node.x = x;
    display.node.y = y;
    display.node.scaleX = display.node.scaleY = scale;
  }

  function advance(name, seconds) {
    const changed = name !== sampledPose || (name !== 'idle' && seconds < sampledTime);
    if (changed) player.setAnimation(0, name, { loop: name === 'idle' });
    const delta = changed ? seconds : seconds >= sampledTime
      ? seconds - sampledTime
      : fallback.clips.idle.duration - sampledTime + seconds;
    elapsed += delta;
    player.advance({ tickId: ++tickId, elapsedSeconds: elapsed, deltaSeconds: delta });
    sampledPose = name;
    sampledTime = seconds;
  }

  function onEvent(event) {
    if (!observe || event.kind !== 'event') return;
    events.push({ name: event.event.name, kind: event.kind, animation: event.animation, time: event.event.time });
    if (events.length > 24) events.shift();
  }

  async function load() {
    if (!runtimeAvailable()) return;
    state = 'loading';
    try {
      owner = game.scope.use(engine.createScope());
      const cancel = new AbortController();
      owner.use({ dispose: () => cancel.abort() });
      const fetched = fetch(manifestUrl, {
        signal: AbortSignal.any([AbortSignal.timeout(8000), cancel.signal]),
      });
      const [core, web, response] = await Promise.all([
        import('@egret/spine'), import('@egret/spine/web'), fetched,
      ]);
      if (!response.ok) throw new Error('SPINE_MANIFEST_HTTP_' + response.status);
      const admitted = admitResourceManifest(await response.json());
      if (!admitted.ok) throw new Error('SPINE_MANIFEST_INVALID');
      if (owner.state !== 'open') return;
      loader = web.createManifestSpineContentLoader(engine, owner, admitted.value, {
        baseUrl: baseUrl.href, deadlineMs: 8000, networkRetries: 0,
      });
      owner.use({ dispose: () => { void loader.close().catch(() => {}); } });
      const group = loader.load(owner, [assetId]);
      await group.ready;
      if (owner.state !== 'open') return;
      player = core.createSpineInstance(group.getSpine(assetId), owner, observe ? { onEvent } : undefined);
      display = core.createSpineDisplay(player, owner, { colorProfile: 'egret-shared-linear/1' });
      position();
      advance('idle', 0);
      if (display.getStatus().commands < 1) throw new Error('SPINE_DISPLAY_EMPTY');
      state = 'ready';
    } catch (error) {
      if (game.scope.state === 'open') refuse(error);
    }
  }

  return {
    holder,
    width: fallback.width,
    clips: fallback.clips,
    load,
    place(x, y, scale) {
      placement = [x, y, scale];
      fallback.place(x, y, scale);
      position();
    },
    sample(name, seconds) {
      pose = name;
      time = seconds;
      // Enter on the next idle cycle if loading finished mid-pose. A late
      // catch-up would exceed the runtime's per-advance segment budget.
      const atIdleEntry = name === 'idle' && seconds <= idleEntryWindow;
      if (state === 'ready' && (renderer === 'spine' || atIdleEntry)) {
        try {
          advance(name, seconds);
          if (renderer !== 'spine') {
            holder.addChild(display.node);
            fallback.holder.visible = false;
            renderer = 'spine';
          }
          return;
        } catch (error) {
          refuse(error);
        }
      }
      fallback.sample(name, seconds);
    },
    snapshot() {
      return { state, pose, time, renderer, events: events.slice(), failure, geometry: display?.getStatus() ?? null };
    },
  };
}
