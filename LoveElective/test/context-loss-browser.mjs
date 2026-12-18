// Lose and restore the WebGL2 context of a real page through WEBGL_lose_context. Hover on the title
// controls and a mounted Egret Bones avatar must both come back. No saved data is needed.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
const shots = process.env.LOVE_QA_SHOTS;
const results = [];
const check = (ok, name, detail = '') => {
  results.push(ok);
  console.log((ok ? 'ok - ' : 'not ok - ') + name + (detail ? ' (' + detail + ')' : ''));
};
try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=en', { width: 1280, height: 800 });
  await page.waitForFunction(() => window.loveElective?.ui?.hover && window.loveElective?.stage, null, { timeout: 60000 });
  const newTerm = async () => {
    for (let i = 0; i < 150; i++) {
      const point = await page.evaluate(() => {
        const tree = window.loveElective.ui.semantics?.publish?.();
        const node = tree?.nodes.find(n => /New Term/.test(n.name) && !n.inert && !n.hidden && n.bounds?.width > 0);
        return node ? window.loveElective.ui.point(node.id) : null;
      }).catch(() => null);
      if (point) return point;
      await page.waitForTimeout(100);
    }
    throw Error('New Term never appeared');
  };
  const hoverState = () => page.evaluate(() => window.loveElective.ui.hover.state);
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  async function hoverWorks(label) {
    const point = await newTerm();
    await page.mouse.move(point.x, point.y);
    const inside = await page.waitForFunction(() => window.loveElective.stage.canvasElement.style.cursor === 'pointer', null, { timeout: 4000 }).then(() => true, () => false);
    const blank = await page.evaluate(() => { const r = window.loveElective.stage.canvasElement.getBoundingClientRect(); return { x: r.left + 8, y: r.top + 8 }; });
    await page.mouse.move(blank.x, blank.y);
    const outside = await page.waitForFunction(() => window.loveElective.stage.canvasElement.style.cursor !== 'pointer', null, { timeout: 4000 }).then(() => true, () => false);
    check(inside && outside, label + ': hovering New Term shows the pointer cursor and moving away clears it');
  }
  // The share of pixels whose largest channel difference exceeds 40, decoded in the page.
  const differs = (a, b) => page.evaluate(async ([a, b]) => {
    const decode = async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const g = canvas.getContext('2d');
      g.drawImage(image, 0, 0);
      return g.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const [x, y] = await Promise.all([decode(a), decode(b)]);
    let count = 0;
    for (let i = 0; i < x.length; i += 4) {
      if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 40) count++;
    }
    return count / (x.length / 4);
  }, [a.toString('base64'), b.toString('base64')]);

  check(await hoverState() === 'active', 'the game\'s own hover adapter starts active', await hoverState());
  await hoverWorks('before the loss');
  await settle();
  const plain = await page.screenshot();

  // An Egret Bones avatar on the overlay, mounted as test/outfits-browser.mjs mounts one.
  await page.evaluate(async () => {
    const { stage, spec } = window.loveElective;
    const { createCampusAvatar } = await import('./src/art/avatar.mjs');
    const { sourceWear } = await import('./src/art/avatar-atlas.mjs');
    const parent = stage.group(stage.overlay);
    const avatar = createCampusAvatar(stage, parent);
    window.contextLossAvatar = avatar;
    await avatar.show({ ...spec('qingge'), wear: structuredClone(sourceWear('qingge-festival')) }, 1060, 690, 520);
    if (avatar.error) throw avatar.error;
  });
  await page.waitForFunction(() => window.contextLossAvatar.animation?.tick >= 8, null, { timeout: 20000 });
  await settle();
  const before = await page.screenshot();
  const drawn = await differs(plain, before);
  check(drawn > 0.01, 'the mounted Egret Bones avatar is drawn', (drawn * 100).toFixed(2) + '% of the page changed');

  const lost = await page.evaluate(() => {
    const gl = window.loveElective.stage.canvasElement.getContext('webgl2');
    window.contextLossExtension = gl?.getExtension('WEBGL_lose_context');
    if (!window.contextLossExtension) return 'no WEBGL_lose_context';
    window.contextLossExtension.loseContext();
    return 'lost';
  });
  check(lost === 'lost', 'the WebGL2 context is lost', lost);
  const suspended = await page.waitForFunction(() => window.loveElective.ui.hover.state === 'suspended', null, { timeout: 5000 }).then(() => true, () => false);
  check(suspended, 'the lost context suspends the hover adapter', await hoverState());
  await page.waitForTimeout(800);
  const tick = await page.evaluate(() => window.contextLossAvatar.animation?.tick);
  await page.evaluate(() => window.contextLossExtension.restoreContext());
  const resumed = await page.waitForFunction(() => window.loveElective.ui.hover.state === 'active', null, { timeout: 20000 }).then(() => true, () => false);
  check(resumed, 'hover is active again once the game draws on the restored context', await hoverState());
  await page.waitForFunction(t => window.contextLossAvatar.animation?.tick >= t + 8, tick, { timeout: 20000 }).catch(() => {});
  const ticks = await page.evaluate(() => window.contextLossAvatar.animation?.tick);
  check(ticks >= tick + 8, 'the avatar keeps moving after the restoration', tick + ' -> ' + ticks);
  await page.waitForTimeout(1200);
  await settle();
  const after = await page.screenshot();
  const again = await differs(plain, after);
  check(again > 0.01 && Math.abs(again - drawn) < 0.02, 'the avatar is drawn again on the restored context',
    (again * 100).toFixed(2) + '% against ' + (drawn * 100).toFixed(2) + '% before the loss');
  check(await page.evaluate(() => !window.contextLossAvatar.error), 'the avatar reports no error');
  await page.evaluate(() => window.contextLossAvatar.destroy());
  await hoverWorks('after the restoration');
  // Play's own pointer input is held while the context is lost and resumes on the first restored frame.
  const start = await newTerm();
  await page.mouse.click(start.x, start.y);
  const started = await page.waitForFunction(() => {
    const tree = window.loveElective.ui.semantics?.publish?.();
    return tree && !tree.nodes.some(n => /New Term/.test(n.name) && !n.inert && !n.hidden);
  }, null, { timeout: 15000 }).then(() => true, () => false);
  check(started, 'after the restoration: a click on New Term leaves the title');
  const problems = (page.problems ?? []).filter(problem => !/CONTEXT_LOST_WEBGL/i.test(problem));
  check(problems.length === 0, 'no page errors or failed requests', problems.slice(0, 3).join(' | '));
  if (shots) {
    await mkdir(shots, { recursive: true });
    await writeFile(resolve(shots, 'context-before.png'), before);
    await writeFile(resolve(shots, 'context-after.png'), after);
  }
} finally {
  await browser.close();
  await server.close();
}
const failed = results.filter(ok => !ok).length;
console.log(failed ? '# ' + failed + ' failed' : '# all ' + results.length + ' passed');
process.exitCode = failed ? 1 : 0;
