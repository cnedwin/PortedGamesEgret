// Original looping cue "Rain on bronze". The same instrument model synthesizes the
// menu chimes, a two-string ostinato and the drums which join in the temple.
const RATE=22050,TAU=2*Math.PI;
function wave(data){
  const raw=new ArrayBuffer(44+data.length*2), d=new DataView(raw);
  const str=(i,w)=>[...w].forEach((s,k)=>d.setUint8(i+k,s.charCodeAt(0)));
  const u=(i,v)=>d.setUint32(i,v,true);
  str(0,'RIFF');u(4,raw.byteLength-8);str(8,'WAVEfmt ');u(16,16);u(20,65537);
  u(24,RATE);u(28,RATE*2);u(32,1048578);str(36,'data');u(40,data.length*2);
  for(let i=0;i<data.length;i++)d.setInt16(44+i*2,Math.tanh(data[i])*32000,true);
  return raw;
}
export function compose(cue){
  let seed=9876;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/2147483648-1);
  const cave=cue==='caves'||cue==='hunt',moon=cue==='moon'||cue==='eclipse';
  const region=/^(travel|duel)([4-9]|10)$/.exec(cue);
  const music=!!region||cue==='rain'||cue==='temple'||cave||moon, span=music?16:cue==='win'?3:1.3;
  const a=new Float32Array(RATE*span);
  function tone(at,hz,len,gain,bend=0,noise=0,attack=.006){
    const offset=Math.floor(at*RATE);let phase=0,n=0;
    for(let j=0;j<len*RATE;j++){
      const t=j/RATE,env=Math.min(t/attack,1)*Math.exp(-5*t/len)*(1-t/len);
      phase+=TAU*(hz+bend*Math.exp(-t*30)+.9*Math.sin(28*t))/RATE;
      n=.72*n+.28*rand();
      const f=Math.sin(phase)+.39*Math.sin(phase*2.003)+.17*Math.sin(phase*4.01);
      a[(offset+j)%a.length]+=gain*env*(f*(1-noise)+n*noise*2);
    }
  }
  if(region){
    // Each 16 s bar cycle is a round trip through a different pitch set.
    // Keep its melodic landmarks during the transition to a boss battle.
    const index=Number(region[2])-4,combat=region[1]==='duel';
    const [base,beats,melody,twang,wind]=[
      [110,24,[12,7,0,3,7,10,3,-2],42,.075],
      [130.81,32,[0,7,8,12,10,7,3,0],-18,.24],
      [146.83,20,[7,12,14,16,9,7,4,2],9,.06],
      [98,16,[-2,0,6,5,3,0,-5,0],-58,.31],
      [164.81,24,[12,16,19,21,24,16,14,9],4,.012],
      [103.83,28,[-5,2,3,7,8,2,6,3],-32,.29],
      [123.47,32,[0,7,9,14,12,5,3,-2],8,.046],
    ][index];
    const beat=16/beats,hz=n=>base*2**(n/12);
    for(let bar=0;bar<4;bar++){
      const note=[0,-5,-2,0][bar],at=bar*4;
      tone(at,hz(note-12),7.8,.32,0,wind*.12,.65);
      tone(at+.07,hz(note+7),5.1,.132,-.9,0,.49);
      if(index===2||index===5)tone(at+.25,82,5.4,.097,-42,.84,.52);
    }
    for(let i=0;i<beats;i++){
      const at=i*beat,high=index===6&&i<beats/2;
      const f=hz(melody[(i+Math.floor(i/8)*3)%8]+(high?12:0));
      if(i%4!==3||combat){
        tone(at,f,beat*3,.216,twang,wind,index===4?.095:.012);
        tone(at+.018,f*2.013,beat*1.9,.115,twang*.5,.09);
        if(i%2===0)tone(at+beat*.71,f*1.5,beat*2.1,.098,2,.032,.03);
      }
      if(combat||i%4===0)tone(at,combat?66:51,.64,combat?.39:.23,85,.225);
      if(combat)tone(at+beat*.54,i%3===0?159:93,.24,.18,-43,.68);
      if(index===0)tone(at+.08,317,.109,.124,52,.47);
    }
  }else if(['stoneBeat','kindle','confluence','boneBreak','palaceBeat','venomSpit','sunTurn','breakCast'].includes(cue)){
    const j=['stoneBeat','kindle','confluence','boneBreak','palaceBeat','venomSpit','sunTurn','breakCast'].indexOf(cue);
    const [f,r,noise,fall]=[[412,2.59,.24,101],[82,4.2,.82,205],[123,1.5,.51,-66],[63,3.11,.74,370],
      [554,1.49,.016,20],[214,5.05,.91,-188],[139,2.02,.13,-58],[277,2.5,.053,163]][j];
    tone(0,f,j===0?.176:.72,.67,fall,noise,.003);
    tone(.043,f*r,j===0?.22:.55,.29,fall*.25,.14);
    if(j===2||j===6||j===7)tone(.23,f*1.5,.89,.33,11,.04);
  }else if(cave||moon){
    // A hollow descending call and its delayed reflection in Luwu. In
    // Qingqiu the answer runs backwards, one octave higher. All trails
    // fold across the 16-second boundary so a music loop has no hard cut.
    const root=moon?164.814:123.471,duel=cue==='hunt'||cue==='eclipse';
    const melody=moon?[0,2,7,9,14,12,7,9,5,2,0,-3,5,7,2,0]:[12,7,3,0,-2,0,5,3,10,7,5,2,3,0,-5,-2];
    const hz=n=>root*2**(n/12);
    for(let i=0;i<4;i++){
      const base=i*4,f=hz(melody[i*4]-12);
      tone(base,f*.5,7.8,.32,0,.013,.59);
      tone(base+.12,f*1.501,6.7,.11,0,.021,.72);
      for(let j=0;j<4;j++){
        const k=i*4+j,at=base+j+(j%2?.18:0),note=hz(melody[k]);
        tone(at,note,moon?2.45:3.8,.236,moon?16:-4,moon?.021:.14,moon?.006:.12);
        tone(at+.019,note*(moon?3.01:2.07),.83,.061,-15,.025);
        const answer=moon?hz(melody[15-k]+12):note*.996;
        tone(at+(moon?.47:.64),answer,2.36,.086,4,.024,.047);
        if(duel){
          tone(at,moon?84:56,.51,j%2?.23:.39,127,.29);
          tone(at+.41,144,.23,.125,-37,.64);
          if(j===3)tone(at+.69,117,.27,.24,43,.33);
        }else if(cave&&j%2===0){
          tone(at+.81,720+84*i,.29,.102,-97,.18);
          tone(at+1.1,711+84*i,.26,.044,-71,.13);
        }
      }
    }
  }else if(cue==='ripple'||cue==='glass'){
    const f=cue==='ripple'?207.65:493.88;
    tone(0,f,.79,.54,-52,.16);
    tone(.18,f*1.5,.6,.28,4,.09);
    tone(.37,f*(cue==='ripple'?.75:2),.82,.21,7,.034);
  }else if(music){
    const ch=[146.83,110,130.81,98];
    const score=[0,7,12,15,17,15,12,7,5,7,10,12,7,5,3,-2];
    for(let i=0;i<4;i++){
      tone(i*4,ch[i]/2,8,.29,0,0,.51);
      tone(i*4,ch[i]*1.501,6,.1,0,.05,.37);
      tone(i*4,50,2,.42,70,.23);
      if(cue==='temple')for(let n=1;n<8;n++)
        tone(i*4+n*.5,62+(n%3)*16,.55,n%2?.31:.18,110,.36);
      for(let k=0;k<4;k++){
        const at=i*4+k+(k%2?.25:0);
        const f=146.83*2**(score[i*4+k]/12);
        tone(at,f,2.7,.19,5,.08);
        tone(at+.34,f*1.003,2.2,.05,2);
        if(k===0)tone(at+.26,f*2,3.4,.116,-8,.21,.42);
      }
    }
    let n=0;
    for(let j=0;j<a.length;j++){
      n=.94*n+.06*rand();
      a[j]+=(.8+.2*Math.cos(TAU*j/a.length*5))*(.025*rand()+.105*n);
    }
  }else if(cue==='levelup'||cue.startsWith('rank')){
    // Keep a common D–A answer. Each register adds another struck jade
    // pendant, then a low bronze bell when the final technique is learned.
    const rank=Number(cue.slice(4))||0;
    const notes=rank===60?[1,1.5,2,3,4,3,4]:rank===45?[1,1.5,2,2.25,3,4]:rank===35?[1,1.5,2.25,3,4]:
      rank===15?[1,1.125,1.5,2]:rank===10?[1,1.5,2]:[1.5,2];
    if(rank>=15)tone(0,rank>=45?73.4:146.83,.94,.46,72,.19,.004);
    for(let i=0;i<notes.length;i++){
      const f=293.66*notes[i],at=i*(rank===45?.097:.076);
      tone(at,f,rank?.74:.4,.25,19,.018,.002);
      tone(at+.008,f*2.41,.29,.073,-14,.075,.004);
    }
  }else if(cue==='ultimate3'){
    // Three stone terraces heave upward behind the first heavy drum.
    tone(0,55,1.29,1.08,176,.23,.002);
    tone(.007,163,.49,.65,458,.78,.001);
    for(let i=0;i<3;i++){
      const t=.086+i*.112;
      tone(t,111-i*14,.89,.41,119,.51,.002);
      tone(t+.02,304+i*32,.25,.23,96,.71,.002);
    }
  }else if(cue==='ultimate4'){
    // A temple bowl. Beating partials shimmer without a second impact.
    tone(0,98,.72,.79,81,.34,.003);
    for(const f of [220,222,586,882,1297]){
      tone(.009,f,1.277,f>500?.115:.21,4,.016,.006);
    }
    tone(.264,440,.96,.18,-2,.018,.084);
  }else if(cue==='ultimate5'){
    // A close double pulse with a rising intake and a low answering stroke.
    tone(0,86,.63,.98,194,.41,.002);
    tone(.043,335,.69,.48,-271,.79,.131);
    tone(.119,137,.41,.51,-73,.28,.094);
    tone(.26,57,.99,.93,109,.18,.006);
    tone(.27,178,.29,.44,163,.71,.005);
  }else if(cue==='ultimate6'){
    // Four short silk-string swishes follow the four sweeping cuts.
    for(let i=0;i<4;i++){
      const t=i*.15;
      tone(t,201+i*31,.24,.67,476,.95,.013);
      tone(t+.006,[440,587,660,880][i],i===3?.72:.32,.19,118,.16,.003);
      tone(t,i===3?61:116,.39,i===3?.82:.29,146,.29,.002);
    }
  }else if(cue==='bronze'||cue==='stone'||cue==='hide'){
    const metal=cue==='bronze';
    tone(0,metal?123:72,metal?.45:.57,.83,158,.42,.002);
    if(metal){
      tone(.003,712,.64,.18,57,.13,.001);
      tone(.011,1196,.48,.14,160,.17,.002);
    }else{
      tone(.014,133,.26,.46,192,.73,.002);
      if(cue==='stone')for(let i=0;i<3;i++)tone(.019+i*.025,234+i*86,.12,.33,201,.68,.001);
    }
  }else if(cue==='scale'||cue==='feather'||cue==='spirit'){
    tone(0,88,.34,.71,213,.5,.001);
    tone(.008,406,.31,.41,357,.96,.018);
    if(cue==='scale')tone(.032,245,.29,.34,-101,.4);
    if(cue==='spirit')tone(.045,694,.61,.22,-138,.17);
  }else if(cue==='relay'){
    // An ascending open fifth above the falling thunder, followed by
    // a damped octave. This replaces the normal perfect-dodge bell.
    tone(.018,587,.47,.39,53,.04,.003);
    tone(.079,880,.55,.35,32,.04,.003);
    tone(.158,1174,.39,.18,-16,.13,.009);
  }else if(cue==='chain'){
    tone(0,440,.33,.26,55,.1);
    tone(.069,880,.51,.28,23,.02);
    tone(.137,1320,.62,.19,-16,.02);
  }else if(cue==='interrupt'){
    tone(0,189,.24,.69,437,.61,.001);
    tone(.035,105,.32,.37,154,.43,.006);
  }else if(cue==='heavy'||cue==='counter'){
    const counter=cue==='counter';
    // Keep a short skin crack above the body of the hit. The lower-mid
    // answer stays audible through a phone speaker that loses the bass.
    tone(0,854,.066,counter?.74:.57,662,.76,.0008);
    tone(.004,counter?69:81,.54,.84,212,.22,.0018);
    tone(.012,169,.317,.49,115,.51,.002);
    tone(.028,332,.21,.23,-76,.62,.011);
    tone(.082,104,.29,.22,34,.47,.023);
    if(counter){
      // A jade overtone and a soft rebound exactly one hit stop later.
      tone(.008,1174,.36,.19,220,.09,.001);
      tone(.046,880,.68,.174,25,.08);
      tone(.083,143,.45,.37,93,.26,.005);
      tone(.125,1174,.49,.083,-22,.09);
    }
  }else if(cue==='drum'){
    // Two drumheads and a short early reflection from the temple walls.
    tone(0,62,1.23,.96,152,.25,.003);
    tone(.021,106,.76,.56,115,.42);
    tone(.13,93,.83,.31,65,.56);
  }else if(cue==='kui'){
    for(let i=0;i<3;i++){
      tone(.13*i,77+i*8,.97,.42,-25,.25,.094);
      tone(.13*i,155+i*16,.83,.19,-35,.34,.105);
    }
    tone(.214,267,.49,.16,-130,.61,.132);
    tone(.385,448,.35,.117,-211,.29,.103);
  }else if(cue==='wing'){
    for(let i=0;i<3;i++)tone(.092*i,587+147*i,.57,.19,-315,.26,.042);
  }else if(cue==='turtle'){
    for(let i=0;i<3;i++)tone(.115*i,115+i*24,.36,.53,117,.23,.002);
    tone(.04,440,.74,.14,-160,.27);
  }else if(cue==='fish'){
    for(let i=0;i<7;i++)tone(.045*i,314+i*42,.37,.17,-140,.47,.02);
    tone(.09,133,.74,.47,-43,.5,.06);
  }else if(cue==='attack'){
    // A short intake peaks before the first contact at about 80 ms.
    tone(0,301,.173,.69,532,.94,.032);
    tone(.019,179,.149,.34,138,.82,.017);
  }else if(cue==='dodge'){
    tone(0,230,.29,.76,570,1,.078);
    tone(.036,148,.28,.35,-46,.84,.034);
  }else if(cue==='hit'||cue==='hurt'){
    tone(0,81,.41,.71,166,.42,.002);
    tone(.006,cue==='hurt'?153:731,.28,.34,122,.52,.001);
  }else if(cue==='kill'){
    // Resolve after the material impact, without doubling its transient.
    tone(.045,246,.38,.46,-94,.83,.026);
    tone(.102,146.83,.58,.28,57,.41,.012);
  }else if(cue==='thunder'){
    // Small discharge, spatially distinct from the original Surge drum.
    tone(.008,1140,.11,.62,347,.72,.001);
    tone(.038,612,.25,.49,-218,.91,.008);
    tone(.071,118,.41,.44,143,.56,.01);
  }else if(cue==='skill'){
    tone(0,53,1.27,1.3,218,.46);tone(.07,132,1.1,.8,39,.94);
    tone(0,1130,.14,.55,700,.3);
  }else{
    const tune=cue==='win'?[1,1.5,2,2.25,3]:cue==='perfect'?[2,3]:[1,1.5,2];
    tune.forEach((r,i)=>tone(i*(cue==='win'?.24:.083),r*293.66,span*.63,.3,0,.025));
  }
  return wave(a);
}


// Transfer, rather than copy, the PCM file. The mixer stays in Egret's audio context.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=({data})=>{
    const buffer=compose(data);
    self.postMessage(buffer,[buffer]);
  };
}
