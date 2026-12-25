// Run from any directory: node OneScroll/test/accept.mjs
// This walk uses the same touch and keyboard handlers as the playable page.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { identifyGpu, launch, matchBaseline, openPage, report, serve } from '../../tools/lib/browser.mjs';

const gameDir = fileURLToPath(new URL('../', import.meta.url));
const baselines = new Set(['01-title.png', '01ca-face.png']);
const nativeGpu = process.argv.includes('--native-gpu');
const english = process.argv.includes('--english');
const output = process.env.OUT;
const edition = english ? 'Huizhou in Ink' : '墨印徽州';
if (output) await mkdir(output, { recursive: true });
const checks = [];
const screenshots = new Map();
const server = await serve();
let browser;
let page;

async function readout() {
  return page.evaluate(() => window.__scrollReadout?.());
}

async function waitFor(label, predicate, timeout = 12_000) {
  try {
    await page.waitForFunction(predicate, null, { polling: 80, timeout });
  } catch (error) {
    const state = await readout();
    if (!state) throw new Error(`${label}: no game readout`, { cause: error });
    const { witness, ...snapshot } = state;
    throw new Error(`${label}: ${JSON.stringify(snapshot)}`, { cause: error });
  }
  return readout();
}

async function hold(keys, label, predicate) {
  try {
    for (const key of keys) await page.keyboard.down(key);
    return await waitFor(label, predicate);
  } finally {
    for (const key of keys) await page.keyboard.up(key);
  }
}

const north = ['ArrowUp'];
const east = ['ArrowRight'];
const west = ['ArrowLeft'];
const tapAction = () => page.touchscreen.tap(324, 728);
const tapFood = () => page.touchscreen.tap(188, 572);
const tapColour = () => page.touchscreen.tap(243, 572);

async function capture(name) {
  // Give both renderers time to publish the same state before taking evidence.
  await page.waitForFunction(frame => window.__scrollReadout().frame >= frame + 6, (await readout()).frame);
  const frame = await page.screenshot({ animations: 'disabled' });
  screenshots.set(name, frame);
  if (output) await writeFile(join(output, name), frame);
  if (english) {
    // English title lettering and portrait captions differ from the Chinese references.
    const labels = await page.evaluate(() => [document.body.innerText, ...Array.from(
      document.querySelectorAll('[aria-label]'), el => el.getAttribute('aria-label')
    )].join(' '));
    assert.doesNotMatch(labels, /\p{Script=Han}/u, name);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  } else if (baselines.has(name)) {
    const result = await matchBaseline(page, gameDir, name.slice(0, -4));
    checks.push([result.written || result.passed, `${name} baseline ${result.written ? 'recorded' : (result.share * 100).toFixed(2) + '% different'}`]);
  }
}

async function pinch(session, initial, offset) {
  const pair = halfGap => [
    { x: 200 - halfGap, y: 350, id: 1 },
    { x: 200 + halfGap, y: 350, id: 2 },
  ];
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pair(initial).slice(0, 1) });
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pair(initial) });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pair(offset) });
  } finally {
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
}

async function checkResume(name, leaf, fresh = false) {
  const primary = page;
  page = await primary.context().newPage();
  try {
    await page.goto(primary.url());
    await waitFor('Resume title', () => window.__scrollReadout?.()?.mode === 'title');
    assert.equal((await readout()).volume.leaf, leaf);
    if (leaf === 'inked') await capture('02a-bookmark.png');
    await page.touchscreen.tap(200, fresh ? 772 : 709);
    const s = await waitFor('Choose a volume', () => window.__scrollReadout().mode === 'game');
    if (fresh) {
      assert.ok(!s.inked && !s.hasVermilion && !s.printed && !s.volume);
      assert.ok(s.album.endings.includes('scroll'));
      return;
    }
    assert.ok(s.resuming && s.inked && !s.panel);
    if (leaf === 'vermilionPrinted') assert.ok(s.vermilionPrinted);
    if (leaf === 'passage') assert.equal(s.context, '去南孔');
    if (leaf === 'manuscriptCollated') {
      assert.ok(s.canMasterpiece);
      await hold(east, 'Leave the study desk', () => window.__scrollReadout().context === '收卷');
      await tapAction();
      await waitFor('Continue to combined ending', () => window.__scrollReadout().panel === 'ending' && window.__scrollReadout().canMasterpiece);
      return;
    }
    await capture(name);
    await hold(['ArrowDown'], 'Walking interrupts view', () => !window.__scrollReadout().resuming && window.__scrollReadout().moving);
  } finally {
    await page.close();
    page = primary;
  }
}

async function checkZoom() {
  const before = await waitFor('Gameplay zoom settles', () => window.__scrollReadout().zoom > 0.98);
  const session = await page.context().newCDPSession(page);
  try {
    await pinch(session, 45, 90);
    await waitFor('Spread two world touches', () => window.__scrollReadout().zoom > 1.25, 2500);
    await pinch(session, 85, 48);
    await waitFor('Bring two world touches together', () => window.__scrollReadout().zoom < 1.18, 2500);
  } finally {
    await session.detach();
  }
  const after = await readout();
  assert.equal(after.x, before.x);
  assert.equal(after.z, before.z);
  assert.equal(after.inked, before.inked);
  const viewport = await page.evaluate(() => [visualViewport.scale, scrollX, scrollY]);
  assert.deepEqual(viewport, [1, 0, 0]);
  checks.push([true, `Two-finger pinch in both directions changes the camera without moving the player, scrolling the page, or triggering ink`]);
}

async function checkStick() {
  const before = await readout();
  const session = await page.context().newCDPSession(page);
  try {
    const touch = (type, x, y) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }]
    });
    try {
      await touch('touchStart', 90, 725);
      await touch('touchMove', 90, 669);
      await page.waitForFunction(z => window.__scrollReadout().z < z - 0.55, before.z, { timeout: 5000 });
    } finally {
      await touch('touchEnd');
    }
  } finally {
    await session.detach();
  }
  const stopped = await waitFor('Floating stick releases movement', () => !window.__scrollReadout().moving);
  await page.waitForFunction(frame => window.__scrollReadout().frame >= frame + 5, stopped.frame);
  const after = await readout();
  assert.equal(after.x, stopped.x);
  assert.equal(after.z, stopped.z);
  assert.equal(after.inked, before.inked);
  assert.ok(Math.abs(after.x - before.x) < 0.2);
  checks.push([true, 'Floating touch stick walks north and releasing it stops movement with no action']);
}

try {
  browser = await launch({ nativeGpu });
  if (nativeGpu) console.log(await identifyGpu(browser));
  page = await openPage(browser, `${server.url}OneScroll/?verify=1&seed=721${english ? '&lang=en' : ''}`, { width: 400, height: 860, touch: true });
  const title = await waitFor('Title renders with the cover art', () => {
    const state = window.__scrollReadout?.();
    return state?.mode === 'title' && state.coverReady && state.letteringReady && state.frame >= 5;
  });
  assert.equal(title.district, 'river');
  assert.equal(await page.title(), edition);
  assert.equal(await page.locator('#game').getAttribute('aria-label'), edition);
  await capture('01-title.png');
  await page.getByRole('button', { name: english ? 'Begin' : '展 开 游 记', exact: true }).waitFor();
  await page.getByRole('button', { name: english ? 'Chinese' : 'English', exact: true }).waitFor();
  const covered = await readout();
  await page.waitForFunction(n=>window.__scrollReadout().frame>=n+4,covered.frame);
  assert.equal((await readout()).worldFrame,covered.worldFrame,
    'A full cover should suspend hidden 3D rendering');
  checks.push([true, 'Title loads its cover and renders in a 400 × 860 touch viewport']);

  for (const name of (english ? ['Begin', 'Mute', 'Chinese'] : ['展 开 游 记', '静音', 'English'])) {
    await page.keyboard.press('Tab');
    await page.waitForFunction(label => {
      const id = document.activeElement.getAttribute('aria-activedescendant');
      return id && document.getElementById(id)?.getAttribute('aria-label') === label;
    }, name, { timeout: 5000 });
  }
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement instanceof HTMLCanvasElement), false);
  checks.push([true, 'Tab visits each available cover action once and leaves the canvas']);

  await page.touchscreen.tap(200, 709);
  await waitFor('Tap on 展开游记', () => window.__scrollReadout().mode === 'game');
  await waitFor('The river ambience and guqin-xiao score are playing', () => {
    const audio = window.__scrollReadout().audio;
    return audio?.started && audio.ambience === 'river' && audio.music === 'river';
  });
  await waitFor('Arrival glide completes', () => window.__scrollReadout().zoom > .999);
  await capture('01b-first-view.png');
  const quay = await readout();
  await page.keyboard.press('j');
  await waitFor('J opens the journal', () => window.__scrollReadout().journal);
  await page.keyboard.press('Tab');
  await waitFor('Tab opens the seal album', () => window.__scrollReadout().journalTab === 'seals');
  await page.keyboard.press('Tab');
  await waitFor('Tab returns to the journal', () => window.__scrollReadout().journalTab === 'notes');
  await page.keyboard.press('Escape');
  await waitFor('Escape returns to the quay', () => !window.__scrollReadout().journal);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement instanceof HTMLCanvasElement), false);
  checks.push([true, 'Tab switches journal pages and returns to browser navigation after Escape']);
  await page.touchscreen.tap(348,66);
  await waitFor('Open the journal',()=>window.__scrollReadout().journal);
  await page.touchscreen.tap(254, 572);
  await waitFor('Switch to the seal album tab', () => window.__scrollReadout().journalTab === 'seals');
  if (english) await capture('en-to-the-seal.png');
  await page.touchscreen.tap(254, 572);
  await waitFor('Return to the travel notes tab', () => window.__scrollReadout().journalTab === 'notes');
  await capture('01bb-journal.png');
  await page.touchscreen.tap(145,572);
  await waitFor('Show the traveler',()=>window.__scrollReadout().portrait);
  await page.waitForTimeout(600);
  await capture('01c-traveler.png');
  const pose = await readout();
  await page.touchscreen.tap(354,66);
  const detail = await waitFor('Inspect the live face',()=>window.__scrollReadout().portraitDolly>.99);
  assert.equal(detail.portraitAngle,pose.portraitAngle);
  await capture('01ca-face.png');
  await page.touchscreen.tap(354,66);
  await waitFor('Return to the whole portrait',()=>window.__scrollReadout().portraitDolly<.01);
  checks.push([true,'Journal close-up moves the same camera without changing the pose']);
  await page.mouse.move(105,411);
  await page.mouse.down();
  await page.mouse.move(285,411,{steps:5});
  await page.mouse.up();
  const turned = await waitFor('Turn to the embroidered satchel',()=>window.__scrollReadout().portraitAngle>3);
  assert.ok(turned.portraitAngle-pose.portraitAngle>3);
  await page.waitForTimeout(550);
  await capture('01d-satchel.png');
  await page.touchscreen.tap(200,791);
  const returnToQuay = await waitFor('Leave the portrait',()=>!window.__scrollReadout().portrait);
  for(const field of ['x','z','angle','district','inked','observed']) assert.equal(quay[field],returnToQuay[field]);
  checks.push([true, 'Journal portrait rotates the live traveler and preserves the original walk']);
  await checkZoom();
  await checkStick();

  await hold(east, 'Walk to the eastern ferry stele', () => window.__scrollReadout().x > 3.2);
  await hold(north, 'Approach the ferry stele', () => window.__scrollReadout().context === '拓古碑');
  await tapAction();
  await waitFor('Open the ferry stele rubbing panel', () => window.__scrollReadout().panel === 'stele');
  await page.touchscreen.tap(184, 572);
  await waitFor('Wet the paper on the stele', () => window.__scrollReadout().steleWet);
  if (english) await capture('en-the-paper-on.png');
  await page.touchscreen.tap(80, 572);
  await page.touchscreen.tap(156, 572);
  await page.touchscreen.tap(232, 572);
  await waitFor('Rub all three inscription bands', () => window.__scrollReadout().steleRubbed);
  await page.touchscreen.tap(200, 572);
  await waitFor('Collect the stele rubbing seal', () => window.__scrollReadout().panel === null && window.__scrollReadout().seals.includes('stele'));
  checks.push([true, 'Eastern ferry stele rubbing reveals all three bands and records the 古渡 seal']);
  await hold(west, 'Return to the central pier', () => window.__scrollReadout().x < 0.25);

  const shore = await hold(north, 'Walk to the waterline', () => window.__scrollReadout().z < 1.62);
  assert.ok(shore.z >= 1.4);
  assert.equal(shore.context, '落笔');
  await tapAction();
  await waitFor('Tap 落笔 and reveal the bridge', () => window.__scrollReadout().bridgeProgress === 1);
  await page.waitForTimeout(400);
  await capture('02-bridge.png');
  await checkResume('02b-resume.png', 'inked');
  checks.push([true, 'Walking reaches the shore; tapping 落笔 reveals the bridge']);

  await hold(north, 'Cross the bridge', () => window.__scrollReadout().context === '入徽州');
  await tapAction();
  await waitFor('Enter Huizhou', () => window.__scrollReadout().district === 'huizhou' && window.__scrollReadout().hasStamp);
  await waitFor('Switch to workshop ambience, Huizhou pipa-dizi score and attach the detailed griddle model', () => {
    const state = window.__scrollReadout();
    return state.audio?.district === 'huizhou' && state.audio.ambience === 'huizhou' && state.audio.music === 'huizhou' && state.griddleReady;
  });
  checks.push([true, 'Soundscape switches from river to Huizhou via the real audio mixer; the griddle GLB is attached']);

  await hold(west, 'Walk toward the food stall', () => window.__scrollReadout().x < -3.85);
  await hold(north, 'Reach the food stall', () => window.__scrollReadout().context === '尝毛豆腐');
  await tapAction();
  await waitFor('Open the uncooked tofu at the stall', () => {
    const state = window.__scrollReadout();
    return state.panel === 'food' && state.foodStage === 'raw' && !state.foodShared;
  });
  await tapFood();
  await waitFor('Put the tofu on the griddle', () => window.__scrollReadout().foodStage === 'first');
  await tapFood();
  const early = await waitFor('An early flip gives a safe retry', () => window.__scrollReadout().foodFeedback === 'too-soon');
  assert.equal(early.foodStage, 'first');
  assert.equal(early.foodShared, false);
  await waitFor('The first side reaches golden brown', () => window.__scrollReadout().foodFeedback === 'flip-ready');
  await tapFood();
  await waitFor('Flip the tofu to cook its second side', () => window.__scrollReadout().foodStage === 'second');
  await waitFor('Both sides are ready to share', () => window.__scrollReadout().foodStage === 'ready');
  await capture('03-golden-tofu.png');
  await tapFood();
  const shared = await waitFor('Share one portion and return to the street', () => window.__scrollReadout().foodShared);
  assert.equal(shared.panel, null);
  checks.push([true, 'Tofu cooking rejects an early flip, then lets the player brown the second side and share a portion']);

  await hold(east, 'Return to the main lane', () => window.__scrollReadout().x > -0.1);
  await hold(north, 'Reach the print studio', () => window.__scrollReadout().context === '套印');
  await page.waitForTimeout(400);
  await capture('04-workshop.png');
  await tapAction();
  await waitFor('Open the charcoal key block', () => {
    const state = window.__scrollReadout();
    return state.panel === 'print' && state.printPass === 'key';
  });
  await page.touchscreen.tap(200, 572);
  const key = await waitFor('Press the charcoal block to register the base', () => window.__scrollReadout().printPass === 'color');
  assert.equal(key.panel, 'print');
  assert.equal(key.printAttempts, 0);
  assert.equal(key.printProgress, 0);
  await tapColour();
  const wrong = await waitFor('Reject the misaligned colour plate', () => window.__scrollReadout().printFeedback === 'misaligned');
  assert.equal(wrong.printAttempts, 1);
  assert.equal(wrong.printProgress, 0);
  await capture('05-offset-print.png');
  await page.touchscreen.tap(159, 572);
  await waitFor('Rotate the colour plate one quarter-turn', () => window.__scrollReadout().printTurn === 1);
  await tapColour();
  await waitFor('Press the aligned colour plate', () => window.__scrollReadout().printed);
  const aligned = await waitFor('Correct print reveals a walkable route', () => window.__scrollReadout().printProgress === 1);
  assert.equal(aligned.panel, null);
  assert.equal(aligned.printAttempts, 2);
  checks.push([true, 'Charcoal base and aligned colour are separate impressions; failed colour registration preserves the base and the route stays closed']);

  // Fetch Huizhou cinnabar in the east lane, add the third woodblock pass, and study Xu Guo Arch.
  await hold(['ArrowDown'], 'Step back from the print desk into the street', () => window.__scrollReadout().z > 0.6);
  await hold(east, 'Walk to the east lane pigment counter', () => window.__scrollReadout().context === '访丹青铺');
  await tapAction();
  await waitFor('Open the pigment counter', () => window.__scrollReadout().panel === 'pigment');
  if (english) await capture('en-the-pigment-counter.png');
  await page.touchscreen.tap(156, 572);
  await waitFor('Choose Huizhou cinnabar', () => window.__scrollReadout().pigmentChoice === 'cinnabar');
  await page.touchscreen.tap(184, 572);
  await waitFor('Grind cinnabar 1/3', () => window.__scrollReadout().pigmentGrind >= 1);
  await page.touchscreen.tap(184, 572);
  await waitFor('Grind cinnabar 2/3', () => window.__scrollReadout().pigmentGrind >= 2);
  await page.touchscreen.tap(184, 572);
  await waitFor('Cinnabar paste is ready', () => window.__scrollReadout().hasVermilion);
  await page.touchscreen.tap(200, 572);
  await waitFor('Leave the pigment shop with cinnabar', () => window.__scrollReadout().panel === null);

  await hold(west, 'Return to the centre lane', () => window.__scrollReadout().x < 0.2);
  await hold(north, 'Return to the print studio for the vermilion pass', () => window.__scrollReadout().context === '补印朱砂');
  await tapAction();
  await waitFor('Open the third vermilion woodblock', () => window.__scrollReadout().panel === 'print' && window.__scrollReadout().printPass === 'vermilion');
  if (english) await capture('en-the-third-vermilion.png');
  await page.touchscreen.tap(68, 572);
  await page.touchscreen.tap(68, 572);
  await page.touchscreen.tap(188, 572);
  await page.touchscreen.tap(188, 572);
  await waitFor('Align the vermilion block rotation and shift', () => window.__scrollReadout().vermilionTurn === 2 && window.__scrollReadout().vermilionShift === 0);
  await page.touchscreen.tap(259, 572);
  await waitFor('Complete the three-colour print', () => window.__scrollReadout().vermilionPrinted && window.__scrollReadout().panel === null);

  await checkResume('05b-cinnabar.png', 'vermilionPrinted');
  await hold(west, 'Step over to the Xu Guo Arch viewpoint', () => window.__scrollReadout().x < -2.05);
  await hold(north, 'Reach the stone arch study spot', () => window.__scrollReadout().context === '辨石坊纹');
  await tapAction();
  await waitFor('Open the stone arch study', () => window.__scrollReadout().panel === 'arch');
  if (english) await capture('en-the-stone-arch.png');
  await page.touchscreen.tap(106, 572);
  await waitFor('Identify the eight-pillar form', () => window.__scrollReadout().archStep === 1);
  await page.touchscreen.tap(234, 572);
  await waitFor('Identify the paired-bird frieze and lions', () => window.__scrollReadout().archStudied);
  await page.touchscreen.tap(200, 572);
  await waitFor('Close the stone arch study', () => window.__scrollReadout().panel === null);
  await hold(east, 'Return to the printed route entrance', () => window.__scrollReadout().x > -0.2);
  checks.push([true, 'Grinding cinnabar unlocks the third vermilion pass and the Xu Guo Arch study awards its seal']);

  await hold(north, 'Follow the printed route', () => window.__scrollReadout().context === '去南孔');
  await page.waitForTimeout(400);
  await capture('06-stone-arch.png');
  await checkResume('06b-resume.png', 'passage');
  await tapAction();
  await waitFor('Enter the Nankong courtyard', () => window.__scrollReadout().district === 'temple');
  await hold(west, 'Walk to the western study desk front', () => window.__scrollReadout().x < -2.35);
  await hold(north, 'Approach the western writing desk', () => window.__scrollReadout().context === '校勘残卷');
  await tapAction();
  await waitFor('Open the manuscript collation desk', () => window.__scrollReadout().panel === 'collate');
  if (english) await capture('en-the-manuscript-collation.png');
  await page.touchscreen.tap(156, 572);
  await waitFor('Place the first slip (落墨)', () => window.__scrollReadout().collateStep === 1);
  await page.touchscreen.tap(80, 572);
  await waitFor('Place the second slip (饾版)', () => window.__scrollReadout().collateStep === 2);
  await page.touchscreen.tap(232, 572);
  await waitFor('Complete the manuscript collation', () => window.__scrollReadout().manuscriptCollated);
  await page.touchscreen.tap(200, 572);
  await waitFor('Close the collation desk', () => window.__scrollReadout().panel === null);
  await checkResume(null, 'manuscriptCollated');
  await hold(east, 'Return to the central courtyard axis', () => window.__scrollReadout().x > -0.2);

  await hold(north, 'Reach the book house', () => window.__scrollReadout().context === '收卷');
  await tapAction();
  await waitFor('Open the ending choice with masterpiece unlocked', () => window.__scrollReadout().panel === 'ending' && window.__scrollReadout().canMasterpiece);
  if (english) await capture('en-the-ending-choice.png');
  await page.touchscreen.tap(200, 518);
  const finished = await waitFor('Choose the combined Huizhou-Quzhou masterpiece ending', () => window.__scrollReadout().ending === 'scroll');
  assert.ok(finished.album.seals.length >= 4);
  assert.ok(finished.album.endings.includes('scroll'));
  await capture('07-ending.png');
  await hold(['Enter'], 'Replay returns to the title while keeping the cross-run album', () => {
    const state = window.__scrollReadout();
    return state.mode === 'title' && state.district === 'river' && state.ending === null && !state.inked && state.album.endings.includes('scroll');
  });
  checks.push([true, 'Collation and three-colour printing unlock the combined masterpiece ending and persist the cross-run seal album']);

  await page.touchscreen.tap(200,709);
  await waitFor('Begin again', () => window.__scrollReadout().mode==='game');
  await hold(north, 'Walk back to the pier', () => window.__scrollReadout().context==='落笔');
  const touchSession = await page.context().newCDPSession(page);
  const send = (type, ...points) => touchSession.send('Input.dispatchTouchEvent', {
    type, touchPoints:points.map(([x,y], id)=>({x,y,id:id+1}))
  });
  try {
    await send('touchStart',[204,487]);
    await send('touchMove',[219,394]);
    await waitFor('Draw a partial stroke', () => window.__scrollReadout().stroke>.35);
    await send('touchStart',[219,394],[265,405]);
    await send('touchEnd');
    const cancelled = await waitFor('Second contact cancels ink', () => window.__scrollReadout().stroke===0);
    assert.equal(cancelled.inked,false);
    await send('touchStart',[228,535]);
    await send('touchMove',[237,375]);
    const drawn = await waitFor('Preview a full stroke', () => window.__scrollReadout().stroke===1);
    assert.equal(drawn.inked,false);
    await capture('08-ink-preview.png');
    await send('touchEnd');
    await waitFor('Lifting completes the bridge', () => window.__scrollReadout().bridgeProgress===1);
  } finally {
    await touchSession.detach();
  }
  checks.push([true, 'A second finger cancels the ink preview. A full stroke builds the bridge only on lift']);

  await checkResume(null, 'inked', true);
  checks.push([true, 'Independent pages restore bridge, vermilion, arch and collation, or keep only the album']);
  const profile = await page.evaluate(() => window.__scrollProfile?.());
  assert.equal(profile?.engine, '7.5.0');
  assert.equal(profile.backend, 'WebGL2');
  assert.equal(profile.viewportCSS.width, 400);
  assert.equal(profile.viewportCSS.height, 860);
  assert.ok(profile.readyAtMs > 0 && profile.firstTapAtMs >= profile.readyAtMs);
  const requiredPhases = ['title', 'river', 'huizhou', 'temple'];
  for (const name of requiredPhases) {
    const phase = profile.phases[name];
    assert.ok(phase?.frameIntervalMs?.samples > 0, `No frame intervals collected for ${name}`);
    assert.ok(phase?.worldSubmissionMs?.samples > 0, `No World3D submission samples collected for ${name}`);
  }
  checks.push([true, 'The measured session records startup timing and independent frame/World3D data for title and every district']);

  if (page.problems.length === 0) {
    const evidence = output || await mkdtemp(join(tmpdir(), 'one-scroll-accept-'));
    for (const [name, png] of screenshots) await writeFile(join(evidence, name), png);
    await writeFile(join(evidence, 'profile.json'), `${JSON.stringify(profile, null, 2)}\n`);
    console.log(`Screenshots (${screenshots.size}): ${evidence}`);
    for (const name of requiredPhases) {
      const phase = profile.phases[name];
      console.log(`${name}: ${phase.frameIntervalMs.samples} frames, frame p50/p95 ${phase.frameIntervalMs.p50}/${phase.frameIntervalMs.p95} ms, World3D CPU p95 ${phase.worldSubmissionMs.p95} ms`);
    }
    checks.push([true, 'No HTTP, console-error, or page-error events']);
  }
} catch (error) {
  checks.push([false, error.message.split('\n')[0]]);
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
  report(`${edition} (headless Chromium, ${nativeGpu ? 'native GPU' : 'SwiftShader'})`, checks, page?.problems ?? []);
}
