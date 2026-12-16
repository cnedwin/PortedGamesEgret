// A self-contained three-minute score attack. Never consume the campaign
// random stream for trail layout, effects, records or UI.
import { groundHeight } from './island.mjs';

export const FESTIVAL = Object.freeze({
  seconds: 180, bossTime: 132, length: 5, burst: 8, gap: 5,
  firstElite: 40, firstSurge: 24, surgeEvery: 65, surgeSeconds: 12
});

export function createLanternRun() {
  return { trail: [], count: 0, chains: 0, streak: 0, maxStreak: 0, last: -Infinity,
    refresh: 0, until: 0, nextPulse: 0, bonus: 0, score: 0, circuit: 0, bossCleared: false };
}

// A new trail starts in front of the player. At the shore turn it back
// inland as a whole, keeping the pearls separated and within dry land.
function route(run, panda, time) {
  const radius = Math.hypot(panda.x, panda.z);
  const heading = radius>18 ? Math.atan2(-panda.x,-panda.z)
    : run.circuit===0 ? Math.PI : Math.atan2(panda.headingX,panda.headingZ);
  const dx=Math.sin(heading), dz=Math.cos(heading);
  const flip=run.circuit%2?1:-1;
  run.trail.length=0;
  for(let i=0;i<FESTIVAL.length-run.count;i++){
    const lateral = flip*(run.circuit ? 2.9 : .62)*Math.sin(i*.82);
    const d=3.7+i*2.8;
    const x=panda.x+dx*d+dz*lateral,z=panda.z+dz*d-dx*lateral;
    run.trail.push({x,z,y:groundHeight(x,z),slot:i});
  }
  run.circuit++;
  run.refresh=time+11;
}

export function touchLanterns(game,panda,reach=1.65){
  const run=game.lantern;
  if(!run || !panda.human || panda.down || game.state!=='play')return;
  for(let i=run.trail.length-1;i>=0;i--){
    const a=run.trail[i];
    if((panda.x-a.x)**2+(panda.z-a.z)**2>reach*reach || Math.abs(panda.y-a.y)>2.9)continue;
    run.trail.splice(i,1);
    run.count++;
    run.streak=game.t-run.last<=2.1?run.streak+1:1;
    run.maxStreak=Math.max(run.maxStreak,run.streak);
    run.last=game.t;
    run.refresh=game.t+9;
    run.bonus+=40+run.streak*10;
    game.emit('lantern',a.x,a.y+.8,a.z,{count:run.count,streak:run.streak,panda:panda.index});
    if(run.count===FESTIVAL.length){
      run.chains++;
      run.count=0;
      run.bonus+=run.streak===FESTIVAL.length?300:125;
      run.until=game.t+FESTIVAL.burst;
      run.nextPulse=game.t;
      run.refresh=run.until+FESTIVAL.gap;
      panda.hp=Math.min(panda.maxHp,panda.hp+8);
      panda.stamina=2.5;
      game.emit('festival',panda.x,panda.y,panda.z,{duration:FESTIVAL.burst,perfect:run.streak===FESTIVAL.length,panda:panda.index});
    }
  }
}

export function advanceLanternRun(game) {
  const run=game.lantern;
  const p=game.pandas.find(a=>a.human);
  if(!run || game.state!=='play')return;
  if(p && !p.down){
    if(game.t>=run.refresh)route(run,p,game.t);
    touchLanterns(game,p,p.rolling||p.bumpT>0?2.15:1.65);
    if(game.t<run.until && game.t>=run.nextPulse){
      const first=run.until-game.t>FESTIVAL.burst-.1;
      run.nextPulse=game.t+2;
      const radius=first?8:5;
      game.eachEnemyNear(p.x,p.z,radius,(enemy,d)=>{
        const k=10/Math.max(.5,d);
        game.damage(enemy,(first?22:13)+game.level*1.5,p,(enemy.x-p.x)*k,(enemy.z-p.z)*k,4);
      });
      game.emit('lanternPulse',p.x,p.y,p.z,{radius});
    }
  }
  const win=game.t>=FESTIVAL.seconds;
  if(win){
    game.t=FESTIVAL.seconds;
    game.state='won';
    game.emit('won',p?.x??0,p?.y??0,p?.z??0);
  }
  tally(game);
}

export function tally(game) {
  const r=game.lantern;
  // Bot companions clear crowds automatically. Split their shared candy
  // points so active lantern chains remain the best way to set a record.
  if(r)r.score=r.bonus+Math.floor(game.kills*10/game.pandas.length)+(r.bossCleared?1500:0)+(game.state==='won'?1000:0);
}
