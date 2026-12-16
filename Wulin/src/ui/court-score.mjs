// Lazily synthesised into one mono voice per layer. The exploration
// recording centres on D E G A B, so each entrance uses the same five tones.
const rate = 16000;
const scale = [146.83,164.81,196,220,246.94,293.66,329.63,392,440,493.88,587.33,659.26,783.99,880];
const qin = [[1,1,1], [2,.41,.57], [3.01,.21,.30], [5,.12,.19]];
const chime = [[1,1,1], [2.02,.29,.64], [2.77,.16,.51], [4.05,.085,.24]];
// Beat length, instrument, [half-beat, scale index] pairs. The last
// tone is held, with a faint response from the opposite courtyard.
const scores = {
  shaolin:    [.52,chime,[0,0, 3,5, 5,7]],
  wudang:     [.43,qin,  [0,2, 1,5, 3,6, 4,8, 7,5]],
  emei:       [.34,chime,[0,7, 2,9, 3,10, 5,12, 8,9]],
  huashan:    [.31,qin,  [0,0, 2,5, 3,8, 4,10, 7,8]],
  gaibang:    [.36,qin,  [0,3, 1,3, 3,5, 6,2, 8,0]],
  mingjiao:   [.34,qin,  [0,1, 2,6, 3,7, 5,6, 6,4, 8,6]],
  kunlun:     [.47,chime,[0,12, 3,10, 4,7, 7,5]],
  caobang:    [.35,qin,  [0,2, 2,5, 3,7, 5,5, 6,7, 9,8]],
  yaowang:    [.45,qin,  [0,6, 2,7, 4,5, 5,3, 7,2]],
  chongsheng: [.43,chime,[0,2, 1,7, 4,9, 7,7]],
  quanzhen:   [.41,chime,[0,5, 2,8, 5,6, 7,5]],
  tangmen:    [.27,qin,  [0,9, 1,8, 2,6, 5,4, 6,6, 9,1]],
};

// A damped resonator with a short rounded attack. No timers, oscillator
// fanout or per-frame DSP; the engine owns playback and audio lifecycle.
function tone(samples, offset, hz, decay, level) {
  const d=Math.exp(-6/(rate*decay)), k=2*d*Math.cos(2*Math.PI*hz/rate);
  let a=0, b=-level*Math.sin(2*Math.PI*hz/rate);
  const end=Math.min(samples.length,offset+Math.round(rate*decay));
  for(let i=offset;i<end;i++){
    const next=k*a-d*d*b;
    b=a; a=next;
    samples[i]+=next*Math.min(1,(i-offset)/56,(end-i)/96);
  }
}

export function schoolPhrase(context, school) {
  if(!Object.hasOwn(scores,school))return;
  const [beat,voice,notes]=scores[school];
  const buffer=context.createBuffer(1,Math.ceil((notes.at(-2)*beat/2+1.85)*rate),rate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<notes.length;i+=2){
    const at=Math.round((.055+beat*notes[i]/2)*rate);
    const decay=i===notes.length-2 ? 1.72 : voice===chime ? 1.38 : .88;
    const level=i%4===0 ? .204 : .157;
    const hz=scale[notes[i+1]];
    for(const [partial,gain,life] of voice)tone(samples,at,hz*partial,decay*life,level*gain);
    tone(samples,at+Math.round(.163*rate),hz*.998,.91,level*.125);
  }
  return buffer;
}

// Air through bamboo and water falling from eaves. Use two slow,
// independent gust envelopes and join the ends at a zero crossing.
export function weatherBed(context, sky) {
  const buffer=context.createBuffer(1,rate*7,rate);
  const samples=buffer.getChannelData(0);
  const rain=sky==='rain',snow=sky==='snow',after=sky==='after';
  let seed=69257;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let low=0,mid=0;
  const cut=rain ? .56 : snow ? .084 : .044;
  const gain=rain ? .215 : snow ? .36 : after ? .108 : .244;
  for(let i=0;i<samples.length;i++){
    const phase=i/samples.length*Math.PI*2;
    const gust=.69+.19*Math.sin(phase*2)+.11*Math.sin(phase*5);
    mid+=cut*(random()-.5-mid);
    low+=.016*(mid-low);
    samples[i]=(mid-low)*gain*gust*Math.min(1,i/196,(samples.length-1-i)/196);
  }
  if(rain||after){
    const drops=rain ? 168 : 13;
    for(let i=0;i<drops;i++){
      const at=Math.floor(random()*(samples.length-rate*.23));
      const hz=610+random()*1410;
      const level=(.3+random())*(rain ? .047 : .089);
      tone(samples,at,hz,.075+random()*.14,level);
      tone(samples,at+94,hz*1.42,.075,level*.43);
    }
  }
  return buffer;
}
