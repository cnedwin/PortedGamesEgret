// Exercise real Play controls, shader prewarm, pointer preview and keyboard
// confirmation. Use only an optional evidence directory, never a baseline.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { launch, openPage, serve, until } from '../../tools/lib/browser.mjs';

const server = await serve();
let browser;
const output = process.env.PHASE_SHOTS;
try {
  browser = await launch();
  const page = await openPage(browser, server.url + 'FivePhases/?lang=zh', {
    width:405, height:800, reducedMotion:false,
    before: async page => {
      page.on('console', msg => {
        if (['error','warning'].includes(msg.type()) && !msg.text().includes('GPU stall')) console.log(msg.text().slice(0,500));
      });
      page.on('pageerror', e => console.log(e.message));
      await page.addInitScript(() => {
        Date.now = () => 7;
        localStorage.setItem('fivephases.audio.muted', '1');
      });
    },
  });
  const shot = async name => {
    if (output) await page.screenshot({ path:resolve(output, 'phases-' + name + '.png') });
  };
  const tap = async name => {
    const r = await page.evaluate(key => fivephases.ui.clientRect(key), name);
    assert.ok(r?.height >= 44 && r.width >= 44, name);
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  };
  const snapshot = () => page.evaluate(() => {
    const b = fivephases.battle;
    return {steps:b.steps,rng:b.rng.snapshot(),hand:b.hand.map(c=>[c.uid,c.cost]),
      board:[...b.board.kind],special:[...b.board.special],energy:{...b.energy}};
  });
  const idle = () => until(page, () => !fivephases.busy && fivephases.ui.active === 'battle', 25);
  await until(page, () => window.fivephases?.ready, 25);
  await page.waitForTimeout(560);
  await shot('dial');
  const shaders = await page.evaluate(() => fivephases.ui.shaders);
  console.log(browser.version(), shaders);
  assert.equal(shaders.refused, 0);
  assert.equal(shaders.compiling, 0);
  assert.ok(shaders.programs >= 1);
  assert.equal(shaders.screenCopies, 0);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource')
    .some(item => item.name.endsWith('/shaderCompiler.js'))), false);
  // Wait through the opening sweep and any delayed texture updates. Once
  // the cover settles, the Play clock must keep running without submissions.
  const idleCover = await page.evaluate(async () => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve));
    const began = performance.now();
    const loop = () => fivephases.stats().loop;
    let last = loop(), stable = began;
    for (;;) {
      await next();
      const now = performance.now(), current = loop();
      if (current.frames !== last.frames || current.skipped !== last.skipped) stable = now;
      if (now - began > 15000) throw new Error('Title never became idle');
      last = current;
      if (now - began >= 1500 && now - stable >= 400) break;
    }
    for (let i = 0; i < 30; i++) await next();
    const current = loop();
    return { before:last, after:current };
  });
  assert.ok(idleCover.after.steps > idleCover.before.steps);
  assert.equal(idleCover.after.frames, idleCover.before.frames);
  assert.equal(idleCover.after.skipped, idleCover.before.skipped);
  await tap('start');
  await idle();
  await page.waitForTimeout(690);
  await shot('idle');
  assert.ok(await page.evaluate(()=>fivephases.stats().loop.frames) > idleCover.after.frames);
  const before = await snapshot();
  // 5 has three legal neighbours on this board. Merely looking at a second
  // destination must not swap and Escape must restore the board.
  const rect = await page.evaluate(()=>fivephases.ui.boardRect());
  const cell = i => [rect.x+(i%7+.5)*rect.width/7,rect.y+(Math.floor(i/7)+.5)*rect.height/7];
  await page.mouse.click(...cell(5));
  await until(page,()=>fivephases.ui.forecast?.to===6,5);
  await page.mouse.move(...cell(12), {steps:3});
  await until(page,()=>fivephases.ui.forecast?.to===12,5);
  await page.keyboard.press('Escape');
  await until(page,()=>fivephases.ui.forecast===null,5);
  assert.deepEqual(await snapshot(),before);
  await tap('hint');
  await until(page,()=>Boolean(fivephases.ui.forecast),5);
  await page.waitForTimeout(420);
  await shot('hint');
  const move = await page.evaluate(()=>fivephases.ui.forecast);
  assert.deepEqual([move.from,move.to], [4,5]);
  assert.equal(move.gains.fire,1);
  assert.equal(move.unlocks.length,1);
  assert.deepEqual(await snapshot(), before);
  const outline = await page.evaluate(()=>fivephases.ui.tester.outline());
  assert.match(outline,/交换，第1行第5列向右，共消3格，连锁1层，火\+1/);
  const checkShortcut = async shortcut => {
    await page.keyboard.press(shortcut);
    // Let Play consume the physical key edges before inspecting the state.
    const step = await page.evaluate(()=>fivephases.stats().loop.steps);
    await page.waitForFunction(n=>fivephases.stats().loop.steps>n,step,{timeout:5000});
    assert.deepEqual(await snapshot(),before,shortcut+' must not spend a move');
    assert.deepEqual(await page.evaluate(()=>fivephases.ui.forecast),move,shortcut+' must not cycle');
  };
  for (const modifier of ['Control','Meta','Alt','Shift','ControlRight','MetaRight','AltRight','ShiftRight']) {
    await checkShortcut(modifier+'+f');
    await checkShortcut(modifier+'+h');
  }
  // A modifier held before the game gets focus has no Play key-down edge.
  await page.locator('#stage').blur();
  await page.keyboard.down('Control');
  try {
    await page.locator('#stage').focus();
    await checkShortcut('f');
  } finally {
    await page.keyboard.up('Control');
  }
  const pendingCard = await page.evaluate(uid=>fivephases.ui.clientRect('hand-'+uid),move.unlocks[0]);
  await page.mouse.move(pendingCard.x + pendingCard.width/2, pendingCard.y + pendingCard.height/2);
  await page.mouse.down();
  try {
    await checkShortcut('h');
    await checkShortcut('f');
  } finally {
    await page.mouse.up();
  }
  assert.deepEqual(await snapshot(),before,'a preview does not pay the card cost');
  await tap('hand-details');
  await until(page,()=>fivephases.ui.modalOpen,5);
  await page.keyboard.press('f');
  await page.keyboard.press('Escape');
  await until(page,()=>!fivephases.ui.modalOpen,5);
  assert.equal(await page.evaluate(()=>fivephases.ui.forecast),null);
  assert.deepEqual(await snapshot(),before);
  await page.keyboard.press('h');
  await until(page,()=>Boolean(fivephases.ui.forecast),5);
  await page.keyboard.press('f');
  await until(page,()=>fivephases.battle.steps===2,5);
  await idle();
  const after = await snapshot();
  assert.deepEqual(after.energy, move.gains);
  assert.equal(after.steps,before.steps-1);
  await tap('hint');
  await until(page,()=>Boolean(fivephases.ui.forecast),5);
  await page.waitForTimeout(370);
  await shot('second');
  const next = await page.evaluate(()=>fivephases.ui.forecast);
  await tap('confirm');
  await until(page,()=>fivephases.battle.steps===1,5);
  await idle();
  const last = await snapshot();
  for(const key of Object.keys(last.energy)) assert.equal(last.energy[key], after.energy[key]+next.gains[key]);
  // Deliberately prepared two-special case. It exercises the largest set
  // of preview markers and dissolves and does not claim a natural drop.
  await page.evaluate(()=>{
    const b = fivephases.battle;
    b.board.special[0] = 3;
    b.board.special[1] = 1;
  });
  await tap('hint');
  await until(page,()=>fivephases.ui.forecast?.first.length===49,5);
  await page.waitForTimeout(220);
  await tap('confirm');
  await until(page,()=>fivephases.battle.steps===0,5);
  await idle();
  assert.equal(await page.evaluate(()=>fivephases.ui.buttons().find(b=>b.name==='hint').disabled),true);
  await page.keyboard.press('h');
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>fivephases.ui.forecast),null);
  // Use the first unlocked attack, then play naturally to the first
  // counterattack with the live portrait material and outlined numerals.
  await tap('hand-' + move.unlocks[0]);
  await until(page,()=>fivephases.battle.enemy.hp < fivephases.battle.enemy.maxHp,5);
  await idle();
  assert.equal(await page.evaluate(()=>fivephases.stats().lastImpact?.actor),'hero');
  await tap('end-turn');
  await until(page,()=>fivephases.battle.turn===2&&!fivephases.busy,10);
  await tap('hint');
  await until(page,()=>Boolean(fivephases.ui.forecast),5);
  await tap('confirm');
  await until(page,()=>fivephases.battle.steps===2&&!fivephases.busy,15);
  await tap('end-turn');
  await until(page,()=>fivephases.stats().lastImpact?.actor==='enemy',10);
  await shot('hit');
  await idle();
  assert.ok(await page.evaluate(()=>fivephases.battle.hero.hp < fivephases.battle.hero.maxHp));
  const post = await page.evaluate(()=>fivephases.ui.shaders);
  assert.equal(post.refused,0);
  assert.equal(post.screenCopies,0);
  assert.equal(await page.evaluate(()=>fivephases.stats().updateFaults),0);
  assert.deepEqual(page.problems,[]);
  await page.context().close();

  const phone = await openPage(browser,server.url + 'FivePhases/?lang=en',{
    width:390, height:844, touch:true, reducedMotion:true,
    before:p=>p.addInitScript(()=>{
      Date.now = () => 7;
      localStorage.setItem('fivephases.audio.muted','1');
    }),
  });
  await until(phone,()=>window.fivephases?.ready,25);
  const englishScreen = async (match) => {
    const outline = await phone.evaluate(()=>fivephases.ui.tester.outline());
    assert.match(outline, match);
    assert.doesNotMatch(outline, /\p{Script=Han}|undefined/u);
  };
  assert.equal(await phone.evaluate(()=>document.documentElement.lang), 'en');
  await englishScreen(/Five Phases/);
  const press = label => phone.evaluate(name=>fivephases.ui.tester.press('button:'+name), label);
  await press('How to play');
  await englishScreen(/Match tiles/);
  await press('Back');
  await press('Begin');
  await until(phone,()=>fivephases.lock===null&&!fivephases.busy,8);
  await englishScreen(/End turn/);
  const tapPart = async name => {
    const {x,y,width,height}=await phone.evaluate(id=>fivephases.ui.clientRect(id),name);
    assert.ok(width>=44 && height>=44);
    await phone.touchscreen.tap(x+width/2,y+height/2);
  };
  await tapPart('hand-details');
  await until(phone,()=>fivephases.ui.modalOpen,5);
  await englishScreen(/Your hand/);
  await tapPart('close');
  await until(phone,()=>!fivephases.ui.modalOpen,5);
  const points = await phone.evaluate(()=>{
    const r=fivephases.ui.boardRect();
    return fivephases.hint().map(i=>({x:r.x+(i%7+.5)*r.width/7,y:r.y+(Math.floor(i/7)+.5)*r.height/7}));
  });
  await phone.touchscreen.tap(points[0].x,points[0].y);
  await until(phone,()=>Boolean(fivephases.ui.forecast),5);
  assert.match(await phone.evaluate(()=>fivephases.ui.tester.outline()),/Swap row 1 column 5 right.*Fire\+1/);
  assert.equal(await phone.evaluate(()=>fivephases.battle.steps),3);
  await phone.touchscreen.tap(points[0].x,points[0].y);
  await until(phone,()=>fivephases.ui.forecast===null,5);
  assert.equal(await phone.evaluate(()=>fivephases.battle.steps),3);
  const cdp=await phone.context().newCDPSession(phone);
  try {
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points[0],id:1}]});
    await until(phone,()=>Boolean(fivephases.ui.forecast),5);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await until(phone,()=>fivephases.ui.forecast===null,5);
  } finally {
    await cdp.detach();
  }
  assert.equal(await phone.evaluate(()=>fivephases.battle.steps),3);
  await phone.evaluate(()=>fivephases.ui.tester.press('button:Hint'));
  await until(phone,()=>Boolean(fivephases.ui.forecast),5);
  const swap=await phone.evaluate(()=>fivephases.ui.clientRect('confirm'));
  assert.ok(swap.width>=44 && swap.height>=44);
  await phone.touchscreen.tap(swap.x+swap.width/2,swap.y+swap.height/2);
  await until(phone,()=>fivephases.battle.steps===2&&!fivephases.busy,10);
  assert.equal(await phone.evaluate(()=>fivephases.battle.energy.fire),1);
  assert.equal(await phone.evaluate(()=>fivephases.stats().updateFaults),0);
  assert.deepEqual(phone.problems,[]);
  console.log('FivePhases forecast, material, modal, full-board, keyboard and touch checks passed');
} finally {
  await browser?.close();
  await server.close();
}
