import {SOUNDS,tone,RATE,createSound} from './sound.mjs';
const tunes=[
 [0,2,4,7,9,12,14,16,19,21],
 [0,3,5,7,10,12,15,17,19,22],
 [0,2,5,7,9,12,14,17,19,21]
];
const phrases=[
 [3,-1,5,6,7,-1,5,-1,4,3,2,-1,1,-1,2,-1,3,5,6,-1,8,7,6,4,5,-1,3,-1,2,-1,0,-1],
 [4,3,-1,1,2,3,5,-1,7,-1,6,-1,3,4,2,-1,5,6,7,8,-1,7,5,3,1,3,-1,2,0,-1,-1,-1],
 [0,5,7,-1,6,4,3,-1,1,4,6,8,9,-1,-1,8,5,3,-1,1,2,4,6,-1,7,-1,4,3,0,-1,2,-1]
];
function breath(frequency,seconds,slope){
 const pcm=tone(frequency,seconds,{gain:.19,partials:[[1,.9],[2,.19],[3.015,.15]],decay:slope});
 for(let k=0;k<pcm.length;k++){
  const p=k/RATE;
  pcm[k]*=Math.min(1,p*15)*(1+.065*Math.sin(32*p))*Math.min(1,(seconds-p)*17);
 }
 return pcm;
}
Object.assign(SOUNDS,{
 string:()=>tone(330,1.15,{gain:.28,decay:5.2,partials:[[1,.94],[2.003,.34],[3.01,.26],[5.014,.095]]}),
 pipe:()=>breath(330,1.3,2.95),
 wood:()=>tone(178,.17,{gain:.32,decay:33,partials:[[1,.88],[2.57,.45],[3.52,.45]]}),
 chime:()=>tone(660,1.6,{gain:.21,decay:4.1,partials:[[1,.95],[2.02,.4],[3.94,.23]]}),
 paper:()=>{
  const pcm=new Float32Array(Math.floor(RATE*.24));let seed=43,y=0;
  for(let i=0;i<pcm.length;i++){
   seed=Math.imul(seed,1664525)+1013904223|0;
   y=y*.74+seed/2147483648*.24;pcm[i]=y*Math.exp(-i/RATE*24)*Math.min(1,i/90);
  }return pcm;
 }
});
export async function createScore(scope){
 const synth=await createSound(scope);
 let beat=0,wait=0;
 return {
  reset(){beat=0;wait=0;},
  tap(opt){if(opt.sound)synth.play('tap',{volume:.32});},
  frame(dt,s,opt){
   const ch=s.course.chapter,root=[.89,.79,1][ch];
   const ratio=i=>root*2**(tunes[ch][i]/12);
   const sound=(id,volume,rate=1)=>synth.play(id,{volume,rate});
   if(opt.music&&s.started&&s.mode==='play'&&(wait-=dt)<=0){
    const n=phrases[ch][beat%32];
    if(n>=0)sound(ch===2?'chime':'string',.54,ratio(n));
    if(beat%8===0)sound('pipe',.68,ratio([3,1,4,0][beat/8%4]));
    if(beat%4===0)sound('string',.68,ratio([0,2,3,1][beat/4%4])*.5);
    if(beat%2===0&&s.speed>3)sound('wood',.31,beat%4?.88:.61);
    if(s.combo>=3&&beat%4===3)sound('paper',.47,1.27);
    if(s.combo>=5&&n>0)sound('string',.28,ratio(n-1)*.5);
    beat++;wait+=30/[106,114,98][ch];
   }
   if(!opt.sound)return;
   for(const name of s.events){
    if(name==='bead')sound('chime',.46,ratio((s.beads-1)%6+2));
    if(name==='draft'){sound('pipe',.46,ratio(6));sound('string',.42,ratio(8));}
    if(name==='snag'){sound('wood',.91,.55);sound('paper',.83,.64);}
    if(name==='fork')sound('string',.34,ratio(1));
    if(name==='jump')sound('paper',.63,1.35);
    if(name==='land'){
     const k=s.tiles[s.standing]?.kind;
     sound(k==='bridge'?'paper':k==='lift'?'chime':'wood',.68,ch===0?1:ch===1?.74:1.28);
    }
    if(name==='perfect')sound('string',.57,ratio((s.combo+2)%8));
    if(name==='fall')sound('wood',.54,.38);
    if(name==='wind'||name==='mountain')sound('pipe',.71,name==='wind'?1.65:.79);
    if(name==='seal'||name==='checkpoint')sound('chime',.89,ratio(s.stamps.length+1));
    if(name==='finish')sound('done',.91);
   }
  }
 };
}
