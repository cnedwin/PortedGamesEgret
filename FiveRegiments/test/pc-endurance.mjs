// Desktop real-time benchmark. Counts active combat only. The default runs
// one game at a time. Parallel runs are a separate GPU contention test.
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { serve } from '../../tools/lib/browser.mjs';

const arg = key => process.argv.slice(2).find(v=>v.startsWith('--'+key+'='))?.split('=').slice(1).join('=');
const seconds = Number(arg('seconds') ?? 600), parallel=Number(arg('parallel') ?? 1);
const directory = arg('out');
if (!Number.isInteger(parallel) || parallel<1 || parallel>5 || !Number.isFinite(seconds) || seconds<=0 || !directory) {
  throw Error('Expected --out=/path [--seconds=600] [--parallel=1..5]');
}
const jobs = [
  ['yulin','tiger','county',42], ['tiger','yulin','peach',77],
  ['vanguard','tiger','bamboo',19], ['plume','vanguard','snow',105],
  ['archer','tiger','palace',17]
].filter(([id])=>!arg('role')||arg('role')===id);
if (!jobs.length) throw Error('Unknown role');
const digest = async()=>createHash('sha256').update(await readFile(new URL('../assets/five-regiments.mjs',import.meta.url))).digest('hex');
await mkdir(directory,{recursive:true});
const sha = await digest(),server = await serve();
let browser;
const size={width:1440,height:810};
async function run([role,vs,place,seed]){
  const page = await browser.newPage({viewport:size,hasTouch:false});
  const info={role,vs,place,seed,sha,seconds,parallel,size,version:browser.version(),errors:[],closed:false,samples:[]};
  const save = ()=>writeFile(directory+'/'+role+'.json',JSON.stringify(info,null,2));
  page.on('pageerror',e=>info.errors.push(e.message));
  page.on('crash',()=>info.errors.push('renderer crash'));
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon'))info.errors.push(r.status()+' '+r.url())});
  try {
    await page.goto(server.url+'FiveRegiments/?lang=zh&auto&endurance&quality=high&kit=full&timing&'+new URLSearchParams({practice:role,vs,place,seed}));
    await page.waitForFunction(()=>window.egretGame?.mode==='fight');
    await page.keyboard.press('KeyH');
    await page.evaluate(()=>{
      const p=window.bench={ms:0,sim:0,frames:0,gaps:[],rounds:0,hits:0,hidden:0,wrongMount:0};
      let prev,clock,game,frames;
      function sample(){
        const e=egretGame, g=e.game;
        const now=performance.now();
        if (game!==g) {
          if(g && e.mode==='fight') {game=g;p.rounds++}
          prev=null;
        }
        if(document.hidden)p.hidden++;
        if (e.mode==='fight' && g && !g.over) {
          if(g.hero.regiment!=='plume' && (g.hero.horse||g.hero.mounted)) p.wrongMount++;
          if (prev!=null && e.status.frames!==frames) {
            p.ms+=now-prev;p.frames+=e.status.frames-frames;
            p.sim+=Math.max(0,g.time-clock);p.gaps.push(+(now-prev).toFixed(3));
          }
          if(prev==null||e.status.frames!==frames) {prev=now;clock=g.time;frames=e.status.frames}
        }else prev=null;
        requestAnimationFrame(sample);
      }
      sample();
    });
    const start=Date.now();
    let last=0,frozen=0;
    for(;;){
      await page.waitForTimeout(Math.min(seconds<25?1000:10000,Math.max(500,1000*(seconds-last))));
      const sample = await page.evaluate(()=>{
        const e=egretGame,p=window.bench;
        return {backend:e.backend,quality:e.quality,mode:e.mode,rounds:p.rounds,wall:p.ms/1000,sim:p.sim,frames:p.frames,
          hidden:p.hidden,wrongMount:p.wrongMount,heap:performance.memory?.usedJSHeapSize};
      });
      info.samples.push(sample);
      const elapsed = Math.min(sample.wall,sample.sim);
      if (sample.mode==='error' || sample.wrongMount || sample.backend!=='webgl2' || sample.quality!=='high') throw Error(JSON.stringify(sample));
      frozen=elapsed<=last?frozen+1:0;
      if(frozen>4 || Date.now()-start>Math.max(90000,seconds*1800)) throw Error('Combat stopped advancing');
      if(elapsed>=seconds)break;
      last=elapsed;
      await save();
    }
    const times=await page.evaluate(()=>bench.gaps);
    await writeFile(directory+'/'+role+'-frames.json',JSON.stringify(times));
    const ordered=times.slice().sort((a,b)=>a-b),lastSample=info.samples.at(-1);
    info.result={...lastSample,fps:lastSample.frames/lastSample.wall,p95:ordered[Math.ceil(ordered.length*.95)-1],
      p99:ordered[Math.ceil(ordered.length*.99)-1],max:ordered.at(-1),slow50:ordered.filter(t=>t>=50).length};
    await page.screenshot({path:directory+'/'+role+'.png'});
    if(info.errors.length || lastSample.hidden || sha!==await digest())throw Error('Check runtime, document visibility and bundle');
    console.log(role,info.result.fps.toFixed(1),info.result.p95,info.result.rounds);
  } catch(error) {
    info.errors.push(String(error));
    process.exitCode=1;
    console.error(role,error);
  } finally {
    await save();
    await page.close();
    info.closed=page.isClosed();
    await save();
  }
}
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
    args:['--enable-webgl','--use-angle=metal','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  for(let i=0;i<jobs.length;i+=parallel)await Promise.all(jobs.slice(i,i+parallel).map(run));
} finally { await browser?.close();await server.close(); }
