// Browser acceptance of the native interface using actual keyboard, mouse and emulated touch.
// No gameplay state is injected; a new term goes through the real prologue, campus, wardrobe and shops.
// Desktop ratio-2 goldens retain the reviewed image comparison; the old ratio-1 fragmentation is fixed by the engine. The ordinary desktop and touch routes still use the default density.
// --capture-only collects review screenshots without writing a golden baseline; --update writes reviewed goldens.
import { mkdir } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, launch, matchBaseline, openPage, report, serve } from '../../tools/lib/browser.mjs';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = relative(ROOT, GAME).split('\\').join('/');
const browser = await launch(), server = await serve(), pages = [], checks = [];
const check = (ok, message) => {
  checks.push([Boolean(ok), message]);
  if (process.env.LOVE_QA_VERBOSE) console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`);
};
const state = (page, fn, value) => page.evaluate(fn, value);
const wait = (page, fn, value, timeout = 30000) => page.waitForFunction(fn, value, { timeout, polling: 100 });
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const snapshot = page => state(page, () => {
  const game = window.loveElective, ui = game.ui;
  const tree = ui.semantics?.publish?.() ?? game.stage.semantics?.publish?.() ?? ui.accessibility?.snapshot?.();
  if (!tree?.nodes) throw Error('Native UI semantic tree is not exposed');
  return tree;
});
const visibleNodes = async page => (await snapshot(page)).nodes.filter(n => !n.inert && !n.hidden && n.bounds?.width > 0 && n.bounds?.height > 0);
const allWords = async page => (await visibleNodes(page)).map(n => n.name).join('|');
const actions = async page => (await visibleNodes(page)).filter(n => !n.disabled && ['button', 'tab', 'radio', 'switch', 'group'].includes(n.role));
const normalize = value => String(value ?? '').replace(/\s+/ug, ' ').trim();

const controlName=value=>normalize(value).replace(/ · (?:Selected|已選)$/u, '');

async function find(page, pattern, timeout = 18000) {
  const end = Date.now() + timeout;
  let controls = [];
  while (Date.now() < end) {
    try {
      controls = await actions(page);
      const found = controls.find(n => pattern.test(controlName(n.name)) && n.role !== 'group') ?? controls.find(n => pattern.test(controlName(n.name)));
      if (found) return found;
    } catch { /* The next screen's asynchronous native view is not present yet. */ }
    await page.waitForTimeout(100);
  }
  throw Error(`Missing ${pattern}; available: ${controls.map(n => n.name).join(' | ').slice(0, 600)}`);
}
async function activate(page, pattern, touch = false, at = [.5, .5]) {
  const n = await find(page, pattern);
  const point = await state(page, ({ id, bounds, at }) => {
    const game = window.loveElective, box = game.stage.canvasElement.getBoundingClientRect();
    // Use the live stage dimensions for non-centre taps such as a dye strip.
    const size = game.stage.native.screen;
    const nativePoint = at[0] === .5 && at[1] === .5 ? game.ui.point?.(id) : undefined;
    return nativePoint ?? { x: box.left + (bounds.x + bounds.width * at[0]) * box.width / size.width,
      y: box.top + (bounds.y + bounds.height * at[1]) * box.height / size.height };
  }, { id: n.id, bounds: n.bounds, at });
  const viewport = page.viewportSize();
  if (!point || point.x < 0 || point.x > viewport.width || point.y < 0 || point.y > viewport.height)
    throw Error(`Native control ${n.name} is outside the browser at ${JSON.stringify(point)}`);
  await (touch ? page.touchscreen.tap(point.x, point.y) : page.mouse.click(point.x, point.y));
  await frame(page);
  return n;
}
async function shot(page, prefix, name, baseline = false) {
  if (process.env.LOVE_QA_SHOTS) {
    const dir = resolve(process.env.LOVE_QA_SHOTS);
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: join(dir, `${prefix}-${name}.png`) });
  }
  if (baseline && !process.argv.includes('--capture-only')) {
    const result = await matchBaseline(page, GAME, name, { limit: name === 'prologue' ? .04 : .03 });
    check(result.written || result.passed, `${name} screenshot matches its reviewed baseline (${(result.share * 100).toFixed(2)}% differs)`);
  }
}
async function open(options, lang = 'en', ratio = null) {
  const page = await openPage(browser, `${server.url}${path}/?lang=${lang}${ratio ? '&ratio=' + ratio : ''}`, options);
  pages.push(page);
  await wait(page, () => Boolean(window.loveElective?.ui));
  await find(page, lang === 'en' ? /New Term/ : /開始新學期/);
  if (ratio) await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(ratio ? 1400 : 800);
  return page;
}
async function settleMap(page, touch) {
  if (!touch) {
    const centre = await state(page, () => {
      const r = window.loveElective.stage.canvasElement.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(centre.x, centre.y);
  }
  await page.waitForTimeout(touch ? 450 : 1300);
}
async function focusCheck(page) {
  await page.keyboard.press('Tab'); await frame(page);
  const tree = await snapshot(page);
  const focused = tree.nodes.find(n => n.id === tree.focused && !n.inert && !n.hidden);
  const active = await state(page, () => window.loveElective.stage.canvasElement.getAttribute('aria-activedescendant'));
  check(Boolean(focused && active), 'PC keyboard focus is projected from the native UI semantic tree');
}
// Check actual projected rectangles at phone density after the native view has settled.
async function phoneTargets(page, name) {
  await frame(page);
  const size = await state(page, () => {
    const { stage } = window.loveElective;
    const rect = stage.canvasElement.getBoundingClientRect();
    const { width, height } = stage.native.screen;
    return { sx: rect.width / width, sy: rect.height / height, width, height,
      tall: stage.layout.portrait && rect.height > rect.width && rect.height >= .9 * innerHeight };
  });
  const controls = (await actions(page)).filter(item => item.role !== 'group');
  const bad = controls.filter(({ bounds: b }) => b.width * size.sx < 43.99 || b.height * size.sy < 43.99 ||
    b.x < -.5 || b.y < -.5 || b.x + b.width > size.width + .5 || b.y + b.height > size.height + .5);
  check(size.tall && controls.length > 0 && !bad.length,
    'portrait ' + name + ' fills the viewport with reachable 44px controls' +
      (bad.length ? ' (' + bad.map(n => n.name).join(', ') + ')' : ''));
}

async function rotateInvites(page) {
  const original = page.viewportSize();
  const handle = await page.evaluateHandle(() => window.loveElective.stage.native);
  try {
    for (const size of [{width:852,height:393}, original]) {
      await page.setViewportSize(size);
      await wait(page, tall => window.loveElective.stage.layout.portrait === tall, size.height > size.width);
      await frame(page);
      check(await state(page, instance => window.loveElective.stage.native === instance, handle) &&
        (await actions(page)).some(n => normalize(n.name) === 'Invites · Selected'),
        'invitation tab and original stage survive rotation to ' + size.width + '×' + size.height);
    }
  } finally {
    await handle.dispose();
  }
}

async function begin(page, prefix, touch, baseline = false) {
  if (prefix === 'portrait') {
    const launch = await find(page, /^New Term$/);
    const size = await state(page, () => {
      const { stage } = window.loveElective;
      const box = stage.canvasElement.getBoundingClientRect();
      return [box.width / stage.native.screen.width, box.height / stage.native.screen.height];
    });
    check(launch.bounds.width * size[0] >= 44 && launch.bounds.height * size[1] >= 44,
      'portrait New Term has a 44 CSS pixel touch target');
  }
  await activate(page, /New Term/, touch);
  await wait(page, () => /September at Egret Academy/.test(window.loveElective.storyStatus?.text ?? ''));
  await find(page, /^Skip$/);
  // Let the native typewriter complete on a software-rendered test host before capturing the scene.
  await page.waitForTimeout(2800);
  check(await state(page, () => /September at Egret Academy/.test(window.loveElective.storyStatus?.text ?? '')), `${prefix} prologue waits for player input`);
  check(/September at Egret Academy/.test(await allWords(page)), `${prefix} revealed dialogue is exposed in native text semantics`);
  if (prefix === 'portrait') await phoneTargets(page, 'prologue');
  await shot(page, prefix, 'prologue');
  await activate(page, /^Skip$/, touch);
  await find(page, /^Phone/);
  await find(page, /Dormitory/);
  await settleMap(page, touch);
  check(await state(page, () => window.loveElective.state.day === 1 && window.loveElective.state.energy === 100 && window.loveElective.state.money === 300), `${prefix} actual new term starts with original day, energy, and money`);
  if (prefix === 'portrait') await phoneTargets(page, 'campus');
  await shot(page, prefix, 'campus', baseline);
}
async function phone(page, prefix, touch, baseline) {
  await activate(page, /^Phone/, touch); await find(page, /^Close$/); await settleMap(page, touch);
  const available = await actions(page);
  check(available.some(node=>normalize(node.name)==='Seniors · Selected'), prefix+' selected segment is named natively');
  check(['Seniors','Tasks','Bag','Me','Settings','Letters','Invites'].every(name => available.some(node => controlName(node.name) === name)),
    `${prefix} all seven main phone pages are native and reachable`);
  check(/Not met yet/.test(await allWords(page)), `${prefix} unintroduced seniors retain their original profile hints`);
  if (prefix === 'portrait') await phoneTargets(page, 'journal');
  await shot(page, prefix, 'phone', baseline);
  await activate(page, /^Tasks$/, touch); check(/Reward/.test(await allWords(page)), `${prefix} task list renders actual rewards`);
  await activate(page, /^Bag$/, touch); check(/bag is empty/i.test(await allWords(page)) || await state(page, () => Object.keys(window.loveElective.state.bag).length > 0), `${prefix} bag tab works`);
  await activate(page, /^Me$/, touch); check(/First-year student/.test(await allWords(page)), `${prefix} character stats tab works`);
  await activate(page, /^Letters$/, touch); check(Boolean(await allWords(page)), `${prefix} story letters open`);
  await activate(page, /^Invites$/, touch); check(Boolean(await allWords(page)), `${prefix} social invitations open`);
  if (prefix === 'portrait') {
    await rotateInvites(page);
    await phoneTargets(page, 'invitations');
  }
  await activate(page, /^Settings$/, touch); await find(page, /^Save progress$/);
  if (prefix === 'portrait') await phoneTargets(page, 'settings');
  const previous = await state(page, () => window.loveElective.audio.muted);
  await activate(page, /^Sound:/, touch);
  check(await state(page, () => window.loveElective.audio.muted) !== previous, `${prefix} master mute responds in settings`);
  const hasBuses = await state(page, () => Boolean(window.loveElective.audio.settings));
  if (hasBuses) {
    const volume = await state(page, () => window.loveElective.audio.settings().music.volume);
    await activate(page, /Decrease Music volume/i, touch);
    check(await state(page, () => window.loveElective.audio.settings().music.volume) < volume, `${prefix} independent music volume control works`);
  }
  await page.waitForTimeout(1100);
  await shot(page, prefix, 'settings-before-save');
  await activate(page, /^Save progress$/, touch);
  // Feedback is visible above the modal but is correctly outside its actionable focus scope.
  const savedNotice = (await snapshot(page)).nodes.some(node => !node.hidden && /^Saved$/.test(normalize(node.name)));
  check(await state(page, () => Boolean(localStorage.getItem('love-elective-save-v1'))) && savedNotice,
    `${prefix} actual save button writes the existing state key and confirms it`);
  check((await actions(page)).some(n => normalize(n.name) === 'Close'), `${prefix} saving retains the open phone settings modal`);
  await shot(page, prefix, 'settings');
  await page.waitForTimeout(1100);
  await shot(page, prefix, 'settings-settled');
  await activate(page, /^Close$/, touch); await find(page, /Dormitory/);
}

// Only accept a committed live skin. The save changes before texture decoding
// finishes, and the unanimated fallback can display the same character.
async function fitting(page, garment, clip = 'idle') {
  const snapshot = await page.waitForFunction(([id, wanted]) => {
    const actor = window.loveElective.world.actor;
    const pose = actor?.rig?.animation;
    if (!actor?.full || actor.pending || pose?.format !== 'egret.bones/1' || !pose.meshes ||
        !pose.items.includes('item/' + id) || pose.clip !== wanted) return false;
    return { fingerprint: actor.rig.atlasFingerprint, bones: pose.bones.length, tick: pose.tick };
  }, [garment, clip], { polling: 'raf', timeout: 12000 });
  try { return await snapshot.jsonValue(); }
  finally { await snapshot.dispose(); }
}

async function wardrobe(page, prefix, touch, baseline) {
  await activate(page, /Dormitory/, touch); await find(page, /Open the wardrobe/);
  await activate(page, /Open the wardrobe/, touch); await find(page, /^Done$/); await page.waitForTimeout(1000);
  const tee = await fitting(page, 'tee');
  await shot(page, prefix, 'wardrobe', baseline);
  await activate(page, /^Try walking$/, touch);
  const walk = await fitting(page, 'tee', 'walk');
  const idle = await fitting(page, 'tee');
  check(walk.bones > 1 && walk.tick < idle.tick && idle.fingerprint === tee.fingerprint,
    `${prefix} wardrobe Egret Bones preview walks, returns to idle and keeps the same look`);
  await activate(page, /White Shirt/, touch);
  await wait(page, () => window.loveElective.state.hero.wear.top?.id === 'shirt');
  const shirt = await fitting(page, 'shirt');
  check(Boolean(tee.fingerprint && shirt.fingerprint && shirt.fingerprint !== tee.fingerprint),
    `${prefix} native wardrobe card equips White Shirt with new Egret Bones atlas pixels`);
  await activate(page, /^Dye$/, touch);
  await activate(page, /^Trim$/, touch);
  const dye = () => state(page, () => window.loveElective.state.hero.wear.top?.c?.[1]);
  const original = await dye();
  await activate(page, /Custom colour/i, touch, [.14, .25]);
  const first = await dye();
  await activate(page, /Custom colour/i, touch, [.81, .79]);
  const second = await dye();
  check(Boolean(first && second && first !== original && first !== second), `${prefix} continuous colour strip preserves actual local x/y and changes trim (${first} → ${second})`);
  const tinted = await fitting(page, 'shirt');
  check(Boolean(tinted.fingerprint && tinted.fingerprint !== shirt.fingerprint),
    `${prefix} the changed trim reaches the active Egret Bones atlas`);
  await activate(page, /^Wardrobe$/, touch);
  await activate(page, /Graphic Tee/, touch); await wait(page, () => window.loveElective.state.hero.wear.top?.id === 'tee');
  await fitting(page, 'tee');
  await activate(page, /White Shirt/, touch); await wait(page, () => window.loveElective.state.hero.wear.top?.id === 'shirt');
  const restored = await fitting(page, 'shirt');
  check(await dye() === second && restored.fingerprint === tinted.fingerprint,
    `${prefix} the selected garment remembers its own dye and appearance after swapping`);
  await activate(page, /^Bottom$/, touch);
  await activate(page, /Slim Slacks/, touch);
  await wait(page, () => window.loveElective.state.hero.wear.bottom?.id === 'slacks');
  await fitting(page, 'slacks');
  await activate(page, /^Dye$/, touch);
  await find(page, /Custom colour/i);
  check(!(await actions(page)).some(n => controlName(n.name) === 'Trim'), `${prefix} single-colour trouser hides unsupported trim`);
  await activate(page, /^Done$/, touch);
  await find(page, /Back to the campus map/);
  await activate(page, /Back to the campus map/, touch); await find(page, /Shopping Street/);
  return second;
}

async function desktop() {
  const page = await open({ width: 1280, height: 800 });
  await shot(page, 'desktop', 'title');
  await focusCheck(page);
  const newTerm = await find(page, /New Term/);
  const hoverPoint = await state(page, id => window.loveElective.ui.point(id), newTerm.id);
  await page.mouse.move(hoverPoint.x, hoverPoint.y);
  const hoverIn = await page.waitForFunction(() => window.loveElective.stage.canvasElement.style.cursor === 'pointer', null, { timeout: 2000 }).then(() => true, () => false);
  const blank = await state(page, () => { const r = window.loveElective.stage.canvasElement.getBoundingClientRect(); return { x: r.left + 8, y: r.top + 8 }; });
  await page.mouse.move(blank.x, blank.y);
  const hoverOut = await page.waitForFunction(() => window.loveElective.stage.canvasElement.style.cursor !== 'pointer', null, { timeout: 2000 }).then(() => true, () => false);
  check(hoverIn && hoverOut, 'actual pointer hover enters and leaves a native title control with correct cursor feedback');
  await activate(page, /^Sound on$/); check(await state(page, () => window.loveElective.audio.muted), 'title sound toggle works');
  await activate(page, /^中文$/); await wait(page, () => window.loveElective.lang === 'zh');
  check(await state(page, () => document.documentElement.lang) === 'zh-TW', 'title language switches document and game');
  check(await state(page, () => [...document.fonts].some(face => face.family.replaceAll('"', '') === 'Love Campus TC' && face.status === 'loaded')),
    'the shipped Taiwanese Traditional Chinese font is loaded in the browser');
  await activate(page, /^English$/); await wait(page, () => window.loveElective.lang === 'en');
  await activate(page, /^Memories/); await find(page, /^Endings$/);
  await activate(page, /^Endings$/); await find(page, /^Achievements$/); await activate(page, /^Achievements$/);
  await activate(page, /^Perks$/); await activate(page, /^Scene replays$/); await activate(page, /^Close$/);
  await find(page, /New Term/); check(true, 'native memories tabs and title return work');
  await begin(page, 'desktop', false);
  await phone(page, 'desktop', false);
  const dye = await wardrobe(page, 'desktop', false);
  await activate(page, /Shopping Street/); await find(page, /Bloom Boutique/);
  await activate(page, /Bloom Boutique/); await find(page, /Hoodie/);
  await activate(page, /Hoodie/); await find(page, /Buy.*160/);
  await shot(page, 'desktop', 'shop');
  const before = await state(page, () => window.loveElective.state.money);
  await activate(page, /Buy.*160/);
  await wait(page, () => window.loveElective.state.hero.owned.hoodie === true);
  check(await state(page, () => window.loveElective.state.money) === before - 160, 'native shop purchase keeps original item ownership and price');
  await activate(page, /^Leave$/); await find(page, /Back to the campus map/);
  await activate(page, /Back to the campus map/); await find(page, /^Phone/);
  await activate(page, /^Phone/); await activate(page, /^Settings$/);
  await activate(page, /Save and return to the title/); await find(page, /Tap again to return to the title/);
  await activate(page, /Tap again to return to the title/); await find(page, /^Continue$/);
  await activate(page, /^Continue$/); await find(page, /Dormitory/);
  const returned = await state(page, () => {
    const s = window.loveElective.state;
    return { shirt: s.hero.wear.top.id, trim: s.hero.wear.top.c[1], slacks: s.hero.wear.bottom.id, money: s.money, hoodie: s.hero.owned.hoodie };
  });
  check(returned.shirt === 'shirt' && returned.trim === dye && returned.slacks === 'slacks' && returned.money === before - 160 && returned.hoodie,
    'actual title Continue reloads purchased item, both worn pieces and their dye from the existing save');
}

/** A separate short visual pass avoids making all behavioral assertions pay for a 4× software backing buffer. */
async function visualDesktop() {
  const page = await open({ width: 1280, height: 800 }, 'en', 2);
  const blank = async () => {
    const point = await state(page, () => {
      const r = window.loveElective.stage.canvasElement.getBoundingClientRect();
      return { x: r.left + 8, y: r.top + 8 };
    });
    await page.mouse.move(point.x, point.y); await page.waitForTimeout(700);
  };
  await blank(); await shot(page, 'visual', 'title', true);
  await activate(page, /New Term/); await find(page, /^Skip$/);
  await page.waitForTimeout(2800); await shot(page, 'visual', 'prologue');
  await activate(page, /^Skip$/); await find(page, /^Phone/); await find(page, /Dormitory/);
  // Reduced motion keeps the map steady. Verify its pixels as well as the pin targets.
  await settleMap(page, false); await shot(page, 'visual', 'campus', true);
  await activate(page, /^Phone/); await find(page, /^Close$/); await settleMap(page, false);
  await shot(page, 'visual', 'phone', true); await activate(page, /^Settings$/);
  await page.waitForTimeout(1100); await shot(page, 'visual', 'settings');
  await activate(page, /^Close$/); await activate(page, /Dormitory/); await find(page, /Open the wardrobe/);
  await activate(page, /Open the wardrobe/); await find(page, /^Done$/);
  await blank(); await page.waitForTimeout(700); await shot(page, 'visual', 'wardrobe', true);
  await activate(page, /^Done$/); await find(page, /Back to the campus map/);
  await activate(page, /Back to the campus map/); await activate(page, /Shopping Street/);
  await activate(page, /Bloom Boutique/); await find(page, /Hoodie/);
  await blank(); await shot(page, 'visual', 'shop', true);
  check(true, 'ratio2 native visual path reached the five captured screens with actual inputs');
}

async function mobile(prefix, options) {
  const page = await open({ ...options, touch: true });
  await shot(page, prefix, 'title');
  await begin(page, prefix, true);
  await phone(page, prefix, true);
  const dye = await wardrobe(page, prefix, true);
  await page.reload(); await wait(page, () => Boolean(window.loveElective?.ui)); await find(page, /^Continue$/);
  await activate(page, /^Continue$/, true); await find(page, /Dormitory/);
  check(await state(page, color => window.loveElective.state.hero.wear.top?.id === 'shirt' && window.loveElective.state.hero.wear.top?.c?.[1] === color, dye), `${prefix} reload preserves dyed shirt`);
}

// Fail both cover sources, but keep the real portrait and save flows intact.
async function retryCover() {
  const page = await browser.newPage({ viewport: {width:390,height:844}, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let offline = true, loaded = 0;
  await page.route('**/cover.webp', route => {
    if (offline) return route.abort('failed');
    loaded++;
    return route.continue();
  });
  try {
    await page.goto(server.url + path + '/?lang=zh');
    await find(page, /重試載入封面/);
    await wait(page, () => !document.getElementById('egret-launch'));
    await activate(page, /^English$/, true);
    const names = await page.evaluate(() => ['game','stage'].map(id => document.getElementById(id).getAttribute('aria-label')));
    check(names.every(label => label?.startsWith('Love Elective') && !/\p{Script=Han}/u.test(label)),
      'changing language updates the stage and landmark instructions');
    await phoneTargets(page, 'art recovery');
    offline = false;
    await activate(page, /^Retry cover art$/, true);
    await wait(page, async () => Boolean((await import('./src/art/character-art.mjs')).getCover()));
    await frame(page);
    check(loaded === 1 && /New Term/.test(await allWords(page)) && !/Retry cover/.test(await allWords(page)) &&
      !errors.length, 'a touch reloads only the missing cover without leaving the title');
  } finally {
    await page.context().close();
  }
}

try {
  const routes = [['Desktop keyboard/mouse',desktop], ['Portrait emulated touch',() => mobile('portrait',{width:390,height:844})],
    ['Landscape emulated touch',() => mobile('wide',{width:844,height:390})], ['Cover retry',retryCover], ['Desktop ratio2 visual baseline',visualDesktop]];
  const selected = process.argv.includes('--portrait-only') ? routes.slice(1, 2)
    : process.argv.includes('--visual-only') ? routes.slice(-1) : process.argv.includes('--desktop-only') ? routes.slice(0, 1) : routes;
  for (const [name, run] of selected) {
    const start = pages.length;
    try { await run(); } catch (error) { check(false, `${name} walk stopped: ${error.message.split('\n')[0]}`); }
    finally { for (const page of pages.slice(start)) if (!page.isClosed()) await page.context().close(); }
  }
} finally {
  const problems = pages.flatMap(page => page.problems ?? []);
  await browser.close(); await server.close();
  report('LoveElective acceptance (headless Chromium, SwiftShader; desktop visual ratio 2; emulated touch is not a physical phone)', checks, problems);
}
