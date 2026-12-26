// Local, opt-in two-run comparison. Use separately from automated driving.
// node test/player-trial.mjs --check   (headless, never creates a player's record)
// node test/player-trial.mjs /outside/repo/round-01.json 1
// Alternate the order for consecutive volunteers. Both runs have clean storage.
import { tapControl } from './play.mjs';
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFile, readFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { ROOT, serve } from '../../tools/lib/browser.mjs';

const [, , file, number] = process.argv;
const check = file === '--check';
if (!check && (!file || !/^[1-9]\d*$/.test(number) || !process.stdin.isTTY ||
    !relative(ROOT,resolve(file)).startsWith('..' + sep))) {
  throw Error('请在终端提供仓库外的全新 JSON 路径及从 1 开始的试玩序号。');
}
const base = '9535e4675ad2396f13034f5fe0991ae1abe03444';
const old = execFileSync('git',['show',base+':TeaHorseRoad/bundle/game-76IOA77X.mjs'],{cwd:ROOT,maxBuffer:4e6});
const entry = (await readFile(resolve(ROOT,'TeaHorseRoad/index.html'),'utf8')).match(/bundle\/game-[\w-]+\.mjs/)[0];
const current = await readFile(resolve(ROOT,'TeaHorseRoad',entry));
if (current.equals(old)) throw Error('The two builds are identical.');
const seed = (Math.floor((Number(number || 1)-1)/2) % 2) ? 55 : 80;
const order = (Number(number||1)%2) ? [old,current] : [current,old];
const terminal = check ? null : createInterface({input:process.stdin,output:process.stdout});
async function ask(label,choices) {
  let answer;
  do {
    answer = (await terminal.question(label+'  '+choices.join(' / ')+'  ')).trim();
  } while (!choices.includes(answer));
  return answer;
}
const runs = [];
let verified = 0;
let server,browser;
try {
  if (!check) {
    console.log('请各跑到第一座驿站，自由决定如何开。提前结束可直接关闭试玩窗口。');
    console.log('只在本机记录接单结果、主单奖励、路印、送达数量、评分和重玩选择，不采集身份或按键。');
    if (await ask('同意参加这两趟试玩吗？',['是','否'])!=='是') process.exitCode=0;
    else await start();
  } else await start();
} finally {
  terminal?.close();
  try { await browser?.close(); } finally { await server?.close(); }
  console.log('browser closed',!browser?.isConnected(),'server closed');
}
async function start(){
  server=await serve();
  browser=await chromium.launch({headless:check,
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    args:['--enable-gpu','--ignore-gpu-blocklist']});
  for (const body of order) {
    if (!browser.isConnected()) break;
    const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1152,height:648}});
    const page=await ctx.newPage();
    const record={build:createHash('sha256').update(body).digest('hex'),candidate:body===current};
    let served=false;
    try {
      await page.route('**/TeaHorseRoad/'+entry,route=>{
        served=true;
        return route.fulfill({body,contentType:'text/javascript'});
      });
      await page.goto(server.url+'TeaHorseRoad/?quiet&lang=zh&seed='+seed,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.egretGame?.ready,null,{timeout:60000});
      if(!served || await page.evaluate(()=>window.teaHorseRoad.save.data.journey!=null))
        throw Error('Unverified build or existing save');
      if(check){
        await tapControl({page,read:(fn,arg)=>page.evaluate(fn,arg)}, '出发 新的旅程');
        await page.waitForFunction(()=>window.teaHorseRoad.state==='drive',null,{timeout:15000});
        const source=await page.evaluate(()=>window.teaHorseRoad.haul?.seed);
        if(source!==(record.candidate?seed:undefined))throw Error('Wrong pickup condition');
        verified++;
        console.log('Driving',record.build);
        continue;
      }
      try {
        await page.waitForFunction(()=>window.teaHorseRoad.save.data.journey?.station===1,null,{timeout:900000,polling:300});
        Object.assign(record,await page.evaluate(()=>{
          const {bill,cargo}=window.teaHorseRoad.save.data.journey;
          return {delivered:cargo.reduce((a,b)=>a+b,0),pickup:bill.haul??null,
            seals:bill.seals,mainBonus:bill.bonus,tickets:bill.reward};
        }));
      } catch(error) {
        if (!page.isClosed() && error.name!=='TimeoutError') throw error;
        record.stoppedEarly=true;
      }
    } finally { await ctx.close().catch(e=>{if(browser.isConnected())throw e;}); }
    runs.push(record);
    if (record.stoppedEarly) break;
    record.fun=Number(await ask('刚才这趟有多好玩？1 很无聊，5 很好玩。',['1','2','3','4','5']));
    record.again=await ask('如果奖励不变，还想再跑一趟吗？',['想','不想','不确定']);
  }
  if (check) {
    if (runs.length || verified!==2) throw Error('Require two simulated launches and no survey records');
    return;
  }
  const preference=runs.length===2?await ask('自由选下一趟会选哪一版？',['第一趟','第二趟','都可以','都不想']):null;
  const reason=await ask('哪一点最影响你的选择？',['操作','路况','途中选择','奖励','节奏','看不懂','其他']);
  await writeFile(resolve(file),JSON.stringify({base,seed,runs,preference,reason},null,2)+'\n',{flag:'wx',mode:0o600});
}
