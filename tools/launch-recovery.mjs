// Inline in the three game entries. A failed ES module stays failed in the
// document's module map. A new document also retires any hung top-level await
// before another engine can claim the same canvas.
export function installRecovery(game) {
  const launch = globalThis.egretLaunch;
  const host = document.getElementById('egret-launch');
  const ui = host.shadowRoot;
  const url = new URL(location.href);
  const en = /^en\b/i.test(url.searchParams.get('lang') || navigator.language);
  const words = (zh, english) => en ? english : zh;
  const key = 'bootRetry';
  const second = url.searchParams.get(key) === '1';
  const section = ui.querySelector('section');
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  const actions = document.createElement('nav');
  const style = document.createElement('style');
  style.textContent = [
    ':host{overflow:auto}section{padding:12px 0}section>a{display:none}',
    'p{margin:6px 0 0;color:white;overflow-wrap:anywhere}p:empty,nav[hidden]{display:none}',
    'nav{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:12px}',
    'nav a{padding:12px;line-height:20px;border-radius:8px;border:1px solid currentColor;text-decoration:none}',
    'nav a:first-child{background:#fff7e6;color:#171e2d;font-weight:bold}',
    '@media(max-height:420px){section:has(nav:not([hidden])) svg{height:42px}}'
  ].join('');
  ui.append(style);
  actions.hidden = true;
  section.append(message, actions);

  let phase = 'boot', last = performance.now(), stopped = false, retryTimer, hintTimer;
  let entry, failure = false, queued = false, keepWaiting = false;
  // Count completed dependencies even after the Resource Timing buffer fills.
  const observer = typeof PerformanceObserver === 'function' ? new PerformanceObserver(list => {
    if (phase === 'boot' && list.getEntries().some(r => /\.m?js(?:\?|$)/.test(r.name))) last = performance.now();
  }) : null;
  observer?.observe({ entryTypes: ['resource'] });
  const original = { ...launch };
  const source = () => entry?.pathname.endsWith('/src/main.mjs');
  const navigation = () => {
    const dest = new URL(url);
    dest.searchParams.set(key, '1');
    return dest;
  };
  function action(title, alter) {
    const dest = navigation();
    alter?.(dest.searchParams);
    const link = document.createElement('a');
    link.href = dest.href;
    link.textContent = title;
    link.onclick = event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      clearTimeout(retryTimer);
      if (link.href === location.href) location.reload();
      else location.replace(link.href);
    };
    actions.append(link);
  }
  function show(text) {
    clearTimeout(hintTimer);
    message.textContent = text;
    actions.replaceChildren();
    action(words('重新加载', 'Retry'));
    if (phase === 'boot' && !failure && !second && !keepWaiting && navigator.onLine !== false) {
      // A browser does not report incremental byte counts for import().
      // Let a slow single-file download finish without restarting it.
      const wait = document.createElement('a');
      wait.href = location.href;
      wait.textContent = words('继续等待', 'Keep waiting');
      wait.onclick = event => {
        event.preventDefault();
        keepWaiting = true;
        queued = false;
        clearTimeout(retryTimer);
        show(words('正在继续下载，不会自动刷新。', 'Still loading. Automatic refresh paused.'));
      };
      actions.append(wait);
    }
    if (phase === 'boot' || (failure && phase !== 'no-webgl')) {
      action(words('备用入口', 'Alternate start'), params => {
        if (source()) { params.delete('source'); params.set('bundle', '1'); }
        else { params.delete('bundle'); params.set('source', '1'); }
      });
    }
    if ((game === 'ironclad' || game === 'skybound') && phase !== 'boot' && phase !== 'no-webgl' && url.searchParams.get('compat') !== '1') {
      action(words('兼容启动', 'Compatibility mode'), params => params.set('compat', '1'));
    }
    actions.hidden = false;
  }
  function offline() {
    if (phase !== 'boot' || stopped) return;
    clearTimeout(retryTimer);
    queued = false;
    show(words('网络已断开，恢复后将继续尝试。', 'Offline. Waiting for a connection.'));
  }
  function retry() {
    if (queued || stopped || phase !== 'boot') return;
    if (navigator.onLine === false) { offline(); return; }
    if (second) {
      show(words('游戏程序未能载入。可以重试或使用备用入口。', 'Game code unavailable. Retry or try the alternate start.'));
      return;
    }
    queued = true;
    show(failure ? words('游戏程序未能载入，即将自动重试一次。', 'Game code unavailable. Retrying once…')
      : words('等待较久，即将自动重试一次。', 'Still waiting. Retrying once…'));
    retryTimer = setTimeout(() => {
      if (phase !== 'boot' || stopped || !host.isConnected) return;
      if (navigator.onLine === false) { offline(); return; }
      location.replace(navigation().href);
    }, 1200);
  }
  function online() {
    if (phase !== 'boot' || stopped) return;
    last = performance.now();
    if (failure) retry();
    else show(words('已联网，正在继续加载。', 'Online. Resuming…'));
  }
  function stop() {
    stopped = true;
    observer?.disconnect();
    clearInterval(watch);
    clearTimeout(hintTimer);
    clearTimeout(retryTimer);
    removeEventListener('offline', offline);
    removeEventListener('online', online);
  }
  function fatal(error) {
    if (stopped) return;
    console.warn('Startup failed', phase, error);
    failure = true;
    if (/WEBGL2_CONTEXT_UNAVAILABLE|WORLD3D_CONTEXT_UNAVAILABLE: webgl2/i.test(String(error?.message))) {
      phase = 'no-webgl';
      clearTimeout(retryTimer);
      show(words('无法启动 WebGL2。请在浏览器中开启图形加速后重启，或换用支持 WebGL2 的浏览器。',
        'WebGL2 is unavailable. Enable graphics acceleration and restart, or try a WebGL2 browser.'));
      return;
    }
    if (phase === 'boot' && error instanceof TypeError) { retry(); return; }
    if (game === 'skybound' && phase !== 'boot') {
      // Keep private exception details out of the player-facing error.
      const code = String(error?.message).match(/\b(?:WEBGL2|WORLD3D|GAMEPAD|TEXT|FRAME)_[A-Z0-9_]+\b/g)?.at(-1);
      const help = url.searchParams.get('compat') !== '1'
        ? words('画面初始化失败，请尝试兼容启动。', 'Display setup failed. Try compatibility mode.')
        : words('启动未完成，请重试或换用新版浏览器。', 'Startup failed. Retry or use a current browser.');
      show(help + (code ? ' · ' + code : ''));
      return;
    }
    show(phase === 'boot' && error instanceof SyntaxError
      ? words('无法读取程序，请换用新版浏览器或备用入口。', 'Cannot read the game. Try a current browser or the alternate start.')
      : words('启动未完成，请重试。', 'Startup failed. Please retry.'));
  }
  const watch = setInterval(() => {
    if (!host.isConnected) { stop(); return; }
    if (failure || queued) return;
    if (phase === 'boot' && navigator.onLine === false) return;
    const idle = performance.now() - last;
    // A pending single-file transfer has no progress events. Do not
    // discard it on a slow connection. A rejected import still retries.
    const downloading = game === 'skybound' && !source();
    if (idle >= 30000 && phase === 'boot' && !downloading && !keepWaiting && !second) { retry(); return; }
    if (idle >= 10000 && actions.hidden) {
      show(phase === 'boot' ? second || downloading ? words('仍在下载。可继续等待或使用备用入口。', 'Still loading. Wait or try the alternate start.')
        : words('启动较慢，长时间无响应将自动重试一次。', 'Slow start. Will retry once if stalled.')
        : phase === 'assets' ? words('正在等待资源或图形初始化。', 'Waiting for assets or graphics…')
        : words('图形准备时间较长。', 'Graphics setup is taking longer than usual.'));
    }
  }, 1000);
  addEventListener('offline', offline);
  addEventListener('online', online);
  if (second) message.textContent = words('正在重新加载…', 'Retrying…');
  if (navigator.onLine === false) offline();
  Object.assign(launch, {
    fatal,
    async start(path) {
      entry = new URL(path, location.href);
      if (second) entry.searchParams.set(key, '1');
      try { await import(entry.href); }
      catch (error) { fatal(error); }
    },
    retrying(name) {
      if (stopped || failure) return;
      message.textContent = words('正在重试 · ', 'Retrying · ') + name;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { if (actions.hidden) message.textContent = ''; }, 3500);
    },
    stage(name, fraction) {
      // Late progress from parallel work must not hide a fatal retry action.
      if (stopped || failure) return;
      original.stage(name, fraction);
      last = performance.now();
      clearTimeout(retryTimer);
      queued = false;
      if (phase !== name || !actions.hidden) {
        actions.hidden = true;
        message.textContent = '';
      }
      phase = name;
    },
    fail() { stop(); original.fail(); },
    ready() {
      if (second && !stopped) {
        const dest = new URL(location.href);
        dest.searchParams.delete(key);
        try { history.replaceState(history.state, '', dest); } catch { /* Navigation may be restricted. */ }
      }
      stop();
      return original.ready();
    }
  });
}
