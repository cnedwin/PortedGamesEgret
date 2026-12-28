// One source for the pre-engine HTML shell. Inline it so a cold visit and an
// independently exported game don't need a request to the gallery to show it.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { installRecovery } from './launch-recovery.mjs';
import { GAMES } from '../showcase/games.js';

const palettes = [
  ['#081920', '#21535a', '#ffda94'], // river
  ['#0a1126', '#243772', '#8beaff'], // night
  ['#251127', '#72345a', '#ffcfab'], // blossom
  ['#1c1014', '#793323', '#ffc779'], // fire
  ['#111d32', '#315c85', '#a7f9dc'], // sky
];
const themes = [
  'jy huizhou wulin canal luban mahjong inquest peach tidewake',
  'fps starbanner skyforge wardens',
  'love pandas fivephases',
  'regiments nine ironclad fengshen lantern mechanism sand drums',
  'rally teahorse skybound snow nezha',
];

// This function runs before module resolution. All content is static and local.
// The game owns the readiness decision. No guessed MB, clock-based progress,
// engine imports, input handling or continuous rendering in the page shell.
function launch(zh, en, base, glow, light, folder) {
  const english = /^en\b/i.test(new URLSearchParams(location.search).get('lang') || navigator.language);
  const title = english ? en : zh;
  const steps = english ? ['Loading game', 'Loading assets', 'Preparing scene', 'Preparing controls', 'Ready']
    : ['正在启动', '加载资源', '布置场景', '准备界面', '准备就绪'];
  const host = document.createElement('div');
  host.id = 'egret-launch';
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `<style>
    :host{all:initial;position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;
      color:${light};background:radial-gradient(ellipse at 50% 40%,${glow},${base} 74%);text-align:center;
      font:14px/1.5 system-ui,sans-serif;transition:opacity .18s ease;overflow:hidden}
    section{width:min(75vw,360px)}
    svg{height:clamp(60px,25vmin,144px);width:100%;display:block}
    strong{display:block;color:#fff7e6;font-size:clamp(18px,5.2vmin,29px);letter-spacing:.06em;text-wrap:balance}
    div{height:4px;border-radius:4px;overflow:hidden;background:#ffffff26;margin:clamp(10px,4vmin,30px) auto 12px}
    i{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,${light}99,${light});transition:transform .25s ease-out}
    i:after{content:"";display:block;width:42px;height:100%;background:linear-gradient(90deg,transparent,#fff,transparent);animation:shine 1.6s linear infinite}
    span{display:block;letter-spacing:.08em}
    a{color:inherit;display:inline-block;padding:12px}
    aside{margin-top:10px;font-size:13px;color:#fff7e6}
    aside a{display:block;line-height:22px;font-size:15px;font-weight:700;background:#fff7e6;color:#142131;border-radius:9px;text-decoration:none;margin-bottom:6px}
    aside a:focus-visible{outline:3px solid currentColor;box-shadow:0 0 0 6px white}
    section:has(aside){max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 28px);overflow:auto;padding:7px}
    @media(max-height:420px){section:has(aside) svg{height:36px}}
    @keyframes shine{from{transform:translateX(-45px)}to{transform:translateX(360px)}}
    @media(prefers-reduced-motion:reduce){i:after{animation:none}:host,i{transition:none}}
  </style><section>
    <svg viewBox="0 0 260 144" fill="currentColor" aria-hidden="true">
      <circle cx="130" cy="72" r="52" fill-opacity=".07" stroke="currentColor" stroke-opacity=".32"/>
      <path d="M130 10l4 10-4 10-4-10zm69 32 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM59 71l3 6-3 6-3-6z"/>
      <path d="M28 104h44l12-5h33l-19 5h48l18-6h43l-15 6h40M87 113h69l12-3h23M111 120h39" fill="none" stroke="currentColor" opacity=".5"/>
      <path d="M55 33q41 5 79 44L91 55l12 14zM92 61l40 20-30-3-22 6 22-13z" opacity=".64"/>
      <path d="M80 96l52-18q27-28 43-20l20 6-23-1q-10-1-16 9-7 13-29 14zM135 73q-8-21-33-40 36 12 48 29z"/>
    </svg><strong></strong>
    <div role="progressbar" aria-valuemin="0" aria-valuemax="4"><i></i></div>
    <span role="status"></span></section>`;
  const bar = ui.querySelector('div');
  ui.querySelector('strong').textContent = title;
  bar.setAttribute('aria-label', title);
  const stops = [0.1, 0.35, 0.68, 0.88, 1];
  let current = -1, progress = 0, ended = false, pending;
  function stage(name, fraction = 0) {
    const n = ['boot', 'assets', 'scene', 'ui', 'ready'].indexOf(name);
    if (ended || n < 0 || n < current) return;
    const part = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
    const fill = stops[n] + ((stops[n + 1] ?? 1) - stops[n]) * part;
    if (fill > progress) {
      progress = fill;
      bar.firstChild.style.transform = 'scaleX(' + fill + ')';
    }
    if (n === current) return;
    current = n;
    bar.setAttribute('aria-valuenow', n);
    bar.setAttribute('aria-valuetext', steps[n]);
    ui.querySelector('span').textContent = steps[n];
  }
  stage('boot');
  document.documentElement.append(host);
  // Keep the original save origin unless the player explicitly chooses another site.
  const path = '/Demo/' + encodeURIComponent(folder) + '/';
  const official = location.origin === 'https://egret.com' &&
    (location.pathname === path || location.pathname === path + 'index.html');
  function alternate(useEnglish = english) {
    if (!official) return null;
    const note = document.createElement('aside');
    note.setAttribute('aria-live', 'polite');
    const backup = document.createElement('a');
    backup.href = 'https://cnedwin.github.io/PortedGamesEgret/' + encodeURIComponent(folder) + '/';
    backup.rel = 'noreferrer';
    backup.textContent = useEnglish ? 'Play on GitHub Pages' : '在备用站玩这款游戏';
    note.append(backup, useEnglish ? 'Saves are separate. Continue your save on this site.' : '两站存档独立。要继续本站存档，请留在此页。');
    return note;
  }
  const slow = setTimeout(() => {
    const section = ui.querySelector('section');
    if (official) section.append(alternate());
    const link = document.createElement('a');
    link.href = location.href;
    link.textContent = english ? 'Taking too long? Reload' : '加载过久？重新加载';
    section.append(link);
  }, official ? 12000 : 30000);
  function fail() {
    if (ended) return;
    ended = true;
    clearTimeout(slow);
    removeEventListener('error', onError, true);
    removeEventListener('unhandledrejection', fail);
    host.remove();
    delete globalThis.egretLaunch;
  }
  function onError(event) {
    if (event.target === window || event.target instanceof HTMLScriptElement) fail();
  }
  async function reveal() {
    if (ended) return;
    const images = [...document.querySelectorAll('link[data-launch-backdrop]')]
      .filter(link => !link.media || matchMedia(link.media).matches)
      .map(link => { const image = new Image(); image.src = link.href; return image.decode(); });
    await Promise.allSettled([document.fonts?.ready, ...images]);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (ended) return;
    stage('ready');
    host.style.pointerEvents = 'none';
    host.style.opacity = '0';
    host.addEventListener('transitionend', event => { if (event.propertyName === 'opacity') fail(); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) fail();
    else setTimeout(fail, 260);
  }
  addEventListener('error', onError, true);
  addEventListener('unhandledrejection', fail);
  globalThis.egretLaunch = { stage, ready: () => pending ??= reveal(), fail, alternate };
}

// Play owns and removes its failed canvas. Retry only host startup, before
// setup runs. Calling Play again allocates a fresh canvas for WebGL2.
export function withUiFallback(play) {
  return async options => {
    try { return await play(options); }
    catch (error) {
      if (options.canvas || (options.backend ?? 'auto') !== 'auto' ||
          error?.code !== 'ENGINE_START_FAILED' || error.cause?.code !== 'WEBGPU_START_FAILED') throw error;
      return play({ ...options, backend: 'webgl2' });
    }
  };
}

const playGames = new Set(['FiveRegiments', 'CanalWatch', 'InquestScrolls', 'LubanBridge', 'NezhaSea', 'OperaDrums', 'TaiwanMahjong']);
const start = '<!-- egret-launch -->';
const end = '<!-- /egret-launch -->';
export function withLaunchCover(html, game) {
  if (game.id === 'shanhai') return html; // Dedicated streaming model loader.
  const theme = themes.findIndex(ids => ids.split(' ').includes(game.id));
  if (theme < 0) throw new Error('Missing launch palette for ' + game.folder);
  const args = JSON.stringify([game.id === 'jy' ? '江湖俠客夢' : game.zh, game.en, ...palettes[theme], game.folder]).slice(1, -1).replaceAll('<', '\\u003c');
  // Keep the tiny host stylesheet local to the document. An unavailable
  // render-blocking link would hold even an inline module behind the cover.
  const enhanced = ['fps', 'ironclad', 'skybound'].includes(game.id);
  const css = enhanced ? readFileSync(new URL('../' + game.folder + '/style.css', import.meta.url), 'utf8').replaceAll('\r\n', '\n') : '';
  if (/<\/style|@import|url\(/i.test(css)) throw new Error('Review inline host styles: ' + game.folder);
  const extra = enhanced ? '\n(' + installRecovery.toString() + ')(' + JSON.stringify(game.id) + ');'
    : playGames.has(game.folder) ? '\nglobalThis.egretLaunch.withUiFallback = ' + withUiFallback.toString() + ';' : '';
  // A checked-out tool and a generated entry can have different line endings on Windows.
  const newline = html.match(/\r?\n/)?.[0] ?? '\n';
  const script = (start + '\n' + (css ? '<style>\n' + css + '</style>\n' : '') +
    '<script>('+launch.toString()+')('+args+');' + extra + '</script>\n' + end).replace(/\r?\n/g, newline);
  if (html.includes(start)) {
    if (!html.includes(end)) throw new Error('Incomplete launch shell for ' + game.folder);
    return html.slice(0, html.indexOf(start)) + script + html.slice(html.indexOf(end) + end.length);
  }
  const at = html.search(/^[ \t]*<(link|script)\b/im);
  if (at < 0) throw new Error('Missing launch anchor for ' + game.folder);
  return html.slice(0, at) + script + newline + html.slice(at);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const game of GAMES) {
    const path = new URL('../' + game.folder + '/index.html', import.meta.url);
    const html = readFileSync(path, 'utf8');
    const updated = withLaunchCover(html, game);
    if (html === updated) continue;
    if (process.argv.includes('--check')) throw new Error('Run node tools/launch-cover.mjs for ' + game.folder);
    writeFileSync(path, updated);
  }
}
