// Capture the game's World3D meshes, actors and materials without a HUD.
// EDGE=1 node tools/realm-lens.mjs /tmp/realms [frames per shot at 30 Hz]
// Set DUEL=1 for a real-time deterministic hunt with all four origins.
// MEASURE=42 PREPARE=1 times a cold shot including explicit program preparation.
// Omit PREPARE to compare the original synchronous path on the same build.
// No test hook or alternate assets in the shipped game.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {serve,launch,identifyGpu} from '../../tools/lib/browser.mjs';
import {chromium} from 'playwright';

const output=resolve(process.argv[2]),frames=Number(process.argv[3]||0);
const duel=!!process.env.DUEL;
const low=!!process.env.LOW,bench=Number(process.env.MEASURE||0),prepare=process.env.PREPARE==='1';
const width=Number(process.env.WIDTH||1280),height=Math.round(width*9/16);
const chapters=(process.env.CHAPTERS||'1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
const host=await serve(),report=[],issues=[];
let browser;
try{
  await mkdir(output,{recursive:true});
  const angle=process.platform==='win32'?'d3d11':process.platform==='darwin'?'metal':'gl';
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle='+angle]}):await launch();
  console.log(await identifyGpu(browser));
  const page=await browser.newPage({viewport:{width,height}});
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error'){issues.push(m.text());console.error(m.text().slice(-1024))}});
  const map=await readFile('vendor/importmap.json','utf8');
  await page.route('**/lens.html',r=>r.fulfill({contentType:'text/html',body:
    '<script type="importmap">'+map+'</script><canvas></canvas>'}));
  if(process.env.PREVIOUS)await page.route('**/Shanhai/src/**/*.mjs',r=>{
    const source=new URL(r.request().url()).pathname.split('/Shanhai/')[1];
    return r.fulfill({path:join(process.env.PREVIOUS,source),contentType:'text/javascript'});
  });
  await page.goto(host.url+'Shanhai/lens.html');
  await page.evaluate(async({width,height,low,duel,prepare})=>{
    const E=await import('@egret/engine/world3d'),W=await import('@egret/engine/webgl2/world3d');
    const {createEnvironment}=await import('./src/environment.mjs'),{createActors}=await import('./src/actors.mjs');
    const warm=prepare?(await import('./src/first-light.mjs')).prepareVisible:null;
    const {framing}=await import('./src/camera.mjs'),{loadHero}=await import('./src/actors/wuzu.mjs');
    const {createGame}=await import('./src/sim/game.mjs'),{collectibles}=await import('./src/actors/collection.mjs');
    const {laterKeys,realms}=await import('./src/sim/realms.mjs');
    const canvas=document.querySelector('canvas'),scene=new E.Scene3D();
    const renderer=await W.createWebGL2Renderer3D({canvas,antialias:!low,shadows:!low,toneMapping:'none'});
    renderer.setSize(width,height,1);
    Object.assign(renderer.postProcess,{enabled:!low,bloom:!low,bloomThreshold:.79,bloomIntensity:.235,bloomLevels:3,fxaa:true,contrast:1.095,saturation:.96,vignette:.27});
    scene.environment=E.createGradientCubeTexture3D([117,167,214],[196,157,121],[29,42,55],32);
    const {loadSky}=await import('./src/land/skyline.mjs');
    const env=createEnvironment(scene,{low,sky:loadSky}),actors=createActors(scene,{low});
    const {HERO_FILES}=await import('./src/origins.mjs');
    const {routes,createHunt,stepHunt}=await import('./src/sim/hunt.mjs');
    const {botInput}=await import('./test/sim-bot.mjs');
    const fx=duel?(await import('./src/effects.mjs')).createEffects(scene,{low}):null;
    if(!duel)actors.setHero(await loadHero(scene,'./assets/wuzu.glb'));
    const profile={clears:10,...Object.fromEntries(laterKeys.map(k=>[k,1]))};
    const plate=document.createElement('canvas');
    plate.width=width;plate.height=height;
    const art=plate.getContext('2d');
    // The export alone carries this caption. All depth, movement, cloth,
    // creatures and illumination come from the live engine render.
    function caption(n,u){
      art.drawImage(canvas,0,0);
      art.save();art.scale(width/1600,height/900);
      if(duel){
        const a=realms[n-1];
        art.globalAlpha=Math.min(1,10*u+.4,10*(1-u)+.4);
        art.shadowColor='#071324';art.shadowBlur=9;art.shadowOffsetY=2;
        art.fillStyle='#f4d7a6';art.font='21px Georgia';
        art.fillText('SHANHAI    /    '+String(n).padStart(2,'0'),51,62);
        art.font='bold 36px "Songti SC",serif';art.fillStyle='#fff3d9';
        art.fillText(a.name+'  ·  '+a.boss,50,112);
        art.restore();
        return plate;
      }
      const fog=art.createLinearGradient(0,654,0,900);
      fog.addColorStop(0,'rgba(5,8,13,0)');fog.addColorStop(1,'rgba(4,9,16,.84)');
      art.fillStyle=fog;art.fillRect(0,654,1600,246);
      art.globalAlpha=Math.min(1,6*u+.24,8*(1-u)+.29);
      const a=realms[n-1],x=74-12*Math.min(1,4*u);
      art.fillStyle='#e6c68e';
      art.font='22px Georgia';art.fillText('SHANHAI     /     '+String(n).padStart(2,'0'),x,747);
      art.fillRect(x,768,45,2);
      art.fillStyle='#f7e7cb';art.font='bold 50px "Songti SC",serif';
      art.fillText(a.name,x,835);
      art.font='27px "Songti SC",serif';art.fillStyle='#e2bd82';
      art.fillText('·   '+a.boss,x+213,833);
      art.textAlign='right';art.font='21px Georgia';art.fillStyle='rgba(234,226,207,.86)';
      art.fillText('EGRET   7.7.0     /     WORLD 3D',1534,830);
      art.restore();
      return plate;
    }
    let state,boss,skin,eye,camera,clock;
    window.prepare=async n=>{
      const origin=(n-1)%4;
      state=duel?createHunt(origin+3,origin,routes.findIndex(r=>r[0]===n)):createGame(722,profile,n);
      if(duel){
        actors.setHero(await loadHero(scene,'./'+HERO_FILES[origin]));
        fx.update(state,0,{title:true});
      }
      if(skin)actors.setCreature(skin,null);
      skin=collectibles(state)?.kui??'kui';
      actors.setCreature(skin,await W.loadGltfFromUrl3D('./assets/creatures/'+skin+'.glb'));
      boss=state.enemies.find(e=>e.kind==='kui');
      if(!duel){
        state.phase=1;state.room=5;state.power=0;state.keys=3;
        Object.assign(state.player,{x:0,z:boss.z+5.6,angle:Math.PI});
      }
      camera=E.createPerspectiveCamera3D({near:.095,far:196,fov:43,aspect:width/height});
      eye=framing(camera);
      clock=0;
      return realms[n-1].name;
    };
    // No animation retiming or separate camera. Simulate every input at
    // 60 Hz and sample every other tick for the 30 fps presentation.
    window.fight=(ticks,u)=>{
      const s=state,events=[];
      for(let i=0;i<ticks;i++){
        stepHunt(s,botInput(s));
        for(const e of s.events){
          fx.emit(e);env.emit(e);actors.emit(e);
          if(e.type==='impact'){
            eye.impact?.(e);
            eye.shake(e.riposte?.24:e.combo===3?.17:e.major?.10:.066,e.angle);
          }
          if(e.type==='release'&&e.kind==='kui')eye.shake(.125,e.angle);
          if(e.type==='ultimate')eye.shake(.28,e.angle);
          if(['skill','perfect','impact','release','windup','ultimate'].includes(e.type))
            events.push([s.tick,e.type,e.riposte||false,e.combo||0]);
        }
      }
      const dt=ticks/60;
      env.update(s,dt,eye.move(s,dt,false,false));
      actors.update(s,dt,{eye,inView:eye.inView});
      fx.update(s,dt,{cover:actors.cover,inView:eye.inView});
      renderer.render(scene,camera);
      const raw=u==null;
      const shot=raw?canvas.toDataURL():caption(s.chapter,u).toDataURL('image/jpeg',.96);
      return {events,shot:shot.split(',')[1],draws:renderer.info.drawCalls};
    };
    window.ready=async()=>{
      window.fight(0);
      await env.sky.pending;
    };
    function pose(dt,u,timing){
      const s=state,n=s.chapter??1;
      clock+=dt;s.time=clock;s.tick=s.actionTick=Math.round(clock*60);
      let target;
      if(u<0)target=eye.move(s,dt,false,false);
      else{
        const z=boss.z,dir=n%2?1:-1;
        const track=n===3||n===6||n===9?1-u:u;
        const a=track*track*(3-2*track),t=.27*track+.73*a;
        const yaw=dir*((n===4||n===7?.47:.27)-u*(n===4||n===7?.81:.5));
        const tall=n===9||n===10;
        const d=18.7-(tall?6.1:7.7)*t;
        if(n===10)boss.moveNo=u<.42?2:3;
        camera.setPosition(d*Math.sin(yaw),11.83-(tall?7.23:8.22)*t,z+d*Math.cos(yaw));
        camera.lookAt(0,1.1+(tall?1.94:1.12)*t,z+.44);
        target={x:0,z:z+1};
      }
      const begin=timing&&performance.now();
      env.update(s,dt,target);
      const placed=timing&&performance.now();
      actors.update(s,dt,{eye:u<0?eye:{position:camera.position},inView:u<0?eye.inView:undefined});
      if(timing){
        timing.environment=placed-begin;
        timing.actors=performance.now()-placed;
      }
    }
    window.frame=(dt,u=-1,format='')=>{
      pose(dt,u);
      renderer.render(scene,camera);
      if(format)return (u<0?canvas:caption(state.chapter??1,u)).toDataURL(format,.96).split(',')[1];
      return [renderer.info.drawCalls,renderer.info.triangles];
    };
    window.measure=async count=>{
      // Separate cold world activation from warmed presentation. No readback
      // during the rAF window. Includes idle animation, excludes HUD & input.
      const now=()=>performance.now(),t=now();
      const timing={};
      pose(1/60,-1,timing);
      const queued=now();
      if(warm)await warm(renderer,scene);
      const start=now();
      renderer.render(scene,camera);
      const end=now(),{drawCalls:draws,triangles}=renderer.info;
      // Wall time includes the asynchronous preparation, not just its submit.
      const cpu=end-start+queued-t;
      Object.assign(timing,{link:start-queued,submit:end-start,elapsed:end-t});
      await env.sky?.pending;
      const raf=()=>new Promise(r=>requestAnimationFrame(r));
      let stamp=await raf(),costs=[];
      for(let i=0;i<count+12;i++){
        window.frame(1/60);
        const next=await raf();
        if(i>=12)costs.push(next-stamp);
        stamp=next;
      }
      costs.sort((a,b)=>a-b);
      return {cpu,...timing,draws,triangles,median:costs[count>>1],p95:costs[Math.floor(.95*count)],max:costs.at(-1)};
    };
  },{width,height,low,duel,prepare});
  let k=0;
  for(const chapter of chapters){
    const title=await page.evaluate(n=>window.prepare(n),chapter);
    if(duel){
      await page.evaluate(()=>window.ready());
      const row={chapter,title,events:[],draws:[]};
      for(let i=0;i<(frames||1);i++){
        const {events,shot,draws}=await page.evaluate(([i,n])=>window.fight(i?2:0,n?i/Math.max(1,n-1):null),[i,frames]);
        row.events.push(...events);row.draws.push(draws);
        const file=frames?String(k++).padStart(5,'0')+'.jpg':'ch'+chapter+'.png';
        await writeFile(join(output,file),Buffer.from(shot,'base64'));
      }
      report.push(row);console.log(chapter,title,row.events.length);
      if(issues.length)throw Error(issues.join('\n').slice(-1200));
      continue;
    }
    const metrics=await page.evaluate(count=>window.measure(count),bench);
    const row={chapter,title,...metrics};
    report.push(row);console.log(JSON.stringify(row));
    if(!frames){
      const shot=await page.evaluate(()=>window.frame(1/60,-1,'image/png'));
      await writeFile(join(output,'ch'+chapter+'.png'),Buffer.from(shot,'base64'));
    }else for(let i=0;i<frames;i++){
      const shot=await page.evaluate(u=>window.frame(1/30,u,'image/jpeg'),i/Math.max(1,frames-1));
      await writeFile(join(output,String(k++).padStart(5,'0')+'.jpg'),Buffer.from(shot,'base64'));
    }
    if(issues.length)throw Error(issues.join('\n').slice(-1200));
  }
  await writeFile(join(output,'results.json'),JSON.stringify({width,height,low,duel,bench,prepare,report},null,2));
}finally{await browser?.close();await host.close()}
