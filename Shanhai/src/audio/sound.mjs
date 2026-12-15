import {createBrowserAudio} from '@egret/engine/web/audio';
import {compose} from './score.mjs';
import {levelMilestone} from '../sim/progression.mjs';

// Only the highest threshold crossed sounds, even when one crowd grants
// several levels. A promotion can also be chosen after the milestone.
export function eventCue(e){
  if(e.type==='link')return 'chain';
  if(e.type==='perfect'&&e.relay)return 'relay';
  if(e.type==='ultimate')return 'ultimate'+e.job;
  if(e.type==='promotion')return e.job>2?'rank35':'rank15';
  if(e.type!=='levelup')return e.type;
  const n=levelMilestone(e);
  return n?'rank'+n:'levelup';
}

// Both editions use the same score. The offline edition embeds the worker
// source so it never fetches a sibling file from an opaque file:// origin.
function studio(){
  let worker,objectUrl,resolve;
  function close(){
    worker?.terminate();worker=undefined;
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=undefined}
    resolve?.(null);resolve=undefined;
  }
  try{
    const file=typeof INLINE_SCORE==='string'
      ?(objectUrl=URL.createObjectURL(new Blob([INLINE_SCORE],{type:'text/javascript'})))
      :new URL('./src/audio/score.mjs',document.baseURI);
    worker=new Worker(file,{type:'module',name:'liubo-music'});
    worker.onmessage=({data})=>{resolve?.(data);resolve=undefined};
    worker.onerror=e=>{e.preventDefault();close()};
  }catch{close()}
  return {
    close,
    get active(){return !!worker},
    async render(name){
      if(!worker)return null;
      return new Promise(done=>{resolve=done;worker.postMessage(name)});
    }
  };
}
// Dip only the music bus. A second accent may extend the release, but must
// never unduck a stronger counter, mute enemy tells or start a second loop.
const detail={attack:.47,levelup:.43,kill:.53,thunder:.59,hit:.67,chain:.49};
const emphasis={heavy:.83,counter:.62,drum:.76};
const substitute={
  relay:'perfect',heal:'perfect',chest:'perfect',open:'perfect',stone:'hit',scale:'hit',feather:'hit',
  spirit:'hit',hide:'hit',bronze:'hit',chain:'perfect',heavy:'hit',counter:'hit'
};
export function cuePlayer(m,clips){
  const music=m.bus('music');
  let restore;
  function play(name,gain=1,pan=0){
    if(m.state!=='running'||!Number.isFinite(gain)||gain<=0)return;
    const ultimate=name.startsWith('ultimate'),rank=name.startsWith('rank')||name==='levelup';
    const fallback=ultimate?'skill':rank?'perfect':substitute[name];
    const clip=clips[name]??clips[fallback];
    if(!clip)return;
    const volume=Math.min(1,(detail[name]??.75)*gain);
    m.play(clip,{bus:'cues',volume,pan:Number.isFinite(pan)?Math.max(-1,Math.min(1,pan)):0,
      maxInstances:ultimate||rank?1:3,rate:ultimate||rank?1:1+(Math.random()-.5)*.08});
    const dip=ultimate?.71:emphasis[name];
    if(dip&&music.voices){
      clearTimeout(restore);
      if(music.volume>dip)music.setVolume(dip,{fade:.017});
      restore=setTimeout(()=>music.setVolume(1,{fade:.21}),name==='heavy'?82:121);
    }
  }
  return {play,dispose(){clearTimeout(restore)}};
}

export function soundscape(){
  let audio;try{audio=createBrowserAudio({limiter:true,maxVoices:14,buses:[{name:'music'},{name:'cues'}],pauseWhenHidden:true})}catch{}
  const m=audio?.mixer,clips={},queue=['attack','hit','dodge','skill','perfect','hurt','bronze','rain','heavy','counter','kill','thunder','relay',
    'levelup','rank10','drum','kui','turtle','fish','wing','win','temple','hide','scale','feather','stone','spirit','chain','interrupt',
    'rank15','rank35','rank45','rank60','ultimate3','ultimate4','ultimate5','ultimate6'];
  const cues=m&&cuePlayer(m,clips);
  // Synthesize later chapters only after the first visit. One worker
  // drains the queue even if the player changes rooms during decoding.
  const accents=['stoneBeat','kindle','confluence','boneBreak','palaceBeat','venomSpit','sunTurn'];
  function tracks(n){
    return n===2?['caves','hunt','ripple']:n===3?['moon','eclipse','glass']:
      ['travel'+n,'duel'+n,accents[n-4]];
  }
  let region=1;
  let synth,offThread=false,idle=false;
  function requestScore(chapter){
    if(region===chapter||!m||closed)return;
    if(region>1){
      for(const name of tracks(region)){
        const i=queue.indexOf(name);
        if(i>=0)queue.splice(i,1);
        delete clips[name];
      }
    }
    region=chapter;
    if(chapter===1)return;
    if(chapter>=4&&!clips.breakCast&&!queue.includes('breakCast'))queue.unshift('breakCast');
    const [explore,battle,accent]=tracks(chapter);
    queue.unshift(accent,explore,battle);
    if(idle){idle=false;timer=setTimeout(prepare,0)}
  }
  let timer,track='',wanted='',muted=false,closed=false;
  function music(){
    if(!m||closed||!wanted||track===wanted||m.state!=='running'||!clips[wanted])return;
    m.playMusic(clips[wanted],{bus:'music',loop:true,volume:.56,fadeIn:1.2});
    track=wanted;
  }
  async function prepare(){
    if(!m||closed)return;
    const name=queue.shift();
    if(!name){synth?.close();synth=undefined;idle=true;return}
    try{
      synth??=studio();
      const requested=region;
      const bytes=await synth.render(name);
      if(closed)return;
      offThread=!!bytes;
      const clip=await m.decode(bytes??compose(name));
      if(requested===region||requested===1||!tracks(requested).includes(name))clips[name]=clip;
      music();
    }catch{}
    if(!closed)timer=setTimeout(prepare,offThread?15:65);
  }
  timer=setTimeout(prepare,20);
  return {
    setMute(v){muted=v;m?.master.setVolume(v?0:.83,{fade:.06})},
    update(started,temple,chapter=1){
      if(started)requestScore(chapter);
      wanted=!started?'':chapter>=4?(temple?'duel':'travel')+chapter:chapter===2?(temple?'hunt':'caves'):
        chapter===3?(temple?'eclipse':'moon'):(temple?'temple':'rain');
      if(!wanted&&track){m?.stopAll({bus:'music',fade:.5});track=''}
      music();
    },
    play(name,gain=1,pan=0){if(!muted)cues?.play(name,gain,pan)},
    info(){return {state:m?.state,track,offThread,clips:Object.keys(clips).length}},
    dispose(){closed=true;clearTimeout(timer);cues?.dispose();synth?.close();audio?.dispose()}
  };
}
