// Run from the repository root with node OneScroll/test/desktop-walk.mjs.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
let browser;
try {
  browser = await launch({nativeGpu: process.argv.includes('--native-gpu')});
  const page = await openPage(browser, server.url+'OneScroll/?verify=1', {width:1280,height:860});
  const read = () => page.evaluate(() => {
    const {x,z,inked,moving} = window.__scrollReadout();
    return {x,z,inked,moving};
  });
  await page.locator('#egret-launch').waitFor({state:'hidden'});
  await page.waitForFunction(()=>window.__scrollReadout?.()?.coverReady);
  const box = await page.locator('#game').boundingBox();
  const centre = box.x+box.width/2;
  await page.mouse.click(centre,709);
  await page.waitForFunction(()=>window.__scrollReadout().mode==='game' && window.__scrollReadout().zoom>.99);
  const start = await read();
  // Aim at the same on-screen pad that used to ignore mouse contacts.
  await page.mouse.move(centre-118,747);
  await page.mouse.down();
  try {
    await page.mouse.move(centre-118,670);
    await page.waitForFunction(z=>window.__scrollReadout().z<z-.45,start.z);
  } finally { await page.mouse.up(); }
  await page.waitForFunction(()=>!window.__scrollReadout().moving);
  const stopped=await read();
  await page.waitForFunction(frame=>window.__scrollReadout().frame>frame+3,
    await page.evaluate(()=>window.__scrollReadout().frame));
  assert.deepEqual(await read(),stopped);
  await page.mouse.click(centre+110,605);
  await page.waitForFunction(x=>window.__scrollReadout().x>x+.25 && !window.__scrollReadout().moving,stopped.x);
  const arrived=await read();
  assert.equal(arrived.inked,false);
  // This part of the ground lies inside the floating touch zone. A mouse
  // must still be able to point there before a drag has started.
  await page.mouse.click(centre-95,692);
  await page.waitForFunction(x=>window.__scrollReadout().x<x-.35 && !window.__scrollReadout().moving,arrived.x);
  assert.deepEqual(page.problems,[]);
  console.log({start,stopped,arrived});
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
