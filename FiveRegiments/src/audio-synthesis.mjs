// Deterministic, platform-independent sound design shared by the score worker and the mixer fallback.
export const RATE = 32000;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const buffer = (seconds) => new Float32Array(Math.round(seconds * RATE));

/** Filtered noise with an envelope; `tone(t)` sets the brightness 0..1 over time. */
function noise(seconds, env, { tone = () => 0.5, gain = 0.5, seed = 1 } = {}) {
  const out = buffer(seconds),
    r = rng(seed);
  let lo = 0,
    hi = 0;
  for (let n = 0; n < out.length; n++) {
    const t = n / RATE;
    const w = r() * 2 - 1;
    const k = Math.max(0.02, Math.min(0.98, 1 - tone(t)));
    lo = lo * k + w * (1 - k);
    hi = w - lo;
    out[n] = (lo * (1 - tone(t)) + hi * tone(t)) * env(t, seconds) * gain;
  }
  return out;
}
/** Inharmonic partials ringing down: the sound of struck steel. */
function ring(seconds, base, { partials = [1, 2.76, 5.4, 8.93], decay = 9, gain = 0.3, seed = 2 } = {}) {
  const out = buffer(seconds),
    r = rng(seed);
  const ph = partials.map(() => r() * 6.28);
  for (let n = 0; n < out.length; n++) {
    const t = n / RATE;
    let v = 0;
    partials.forEach((p, i) => (v += (Math.sin(2 * Math.PI * base * p * t + ph[i]) * Math.exp(-t * decay * (1 + i * 0.6))) / (1 + i * 0.7)));
    out[n] = v * gain * Math.min(1, t * 3000);
  }
  return out;
}
function tone(seconds, f0, f1, { decay = 8, gain = 0.5 } = {}) {
  const out = buffer(seconds);
  let ph = 0;
  for (let n = 0; n < out.length; n++) {
    const t = n / RATE;
    const f = f0 + (f1 - f0) * Math.min(1, t / seconds);
    ph += (2 * Math.PI * f) / RATE;
    out[n] = Math.sin(ph) * Math.exp(-t * decay) * gain * Math.min(1, t * 2000);
  }
  return out;
}
function mix(seconds, parts) {
  const out = buffer(seconds);
  for (const [samples, at = 0, g = 1] of parts) {
    const s = Math.round(at * RATE);
    for (let k = 0; k < samples.length && s + k < out.length; k++) out[s + k] += samples[k] * g;
  }
  return out;
}
function pluck(f, seconds, { gain = 0.4, damping = 0.996, seed = 3 } = {}) {
  const out = buffer(seconds),
    period = Math.max(2, Math.round(RATE / f)),
    line = new Float32Array(period),
    r = rng(seed);
  for (let k = 0; k < period; k++) line[k] = r() * 2 - 1;
  let at = 0;
  for (let n = 0; n < out.length; n++) {
    const next = line[(at + 1) % period];
    const v = damping * 0.5 * (line[at] + next);
    line[at] = v;
    at = (at + 1) % period;
    out[n] = v * gain;
  }
  return out;
}
const swoosh = (len, seed, gain = 0.45) => noise(len, (t, s) => Math.sin((Math.PI * t) / s) ** 2, { tone: (t) => 0.2 + 0.6 * Math.sin((Math.PI * t) / len), gain, seed });
const thud = (f, len, gain = 0.6) => mix(len, [[tone(len, f * 1.6, f, { decay: 14, gain })], [noise(len * 0.5, (t) => Math.exp(-t * 40), { tone: () => 0.3, gain: gain * 0.6, seed: 7 })]]);
const bladeAir = (len, rise, seed, brightness, gain) => noise(len, (t) => {
  const x = t / rise;
  return x * Math.exp(1 - x) * (1 - t / len);
}, { tone: (t) => 0.2 + brightness * Math.exp(-(((t - rise) / (rise * 0.8)) ** 2)), seed, gain });
const contactNoise = (len, decay, brightness, gain, seed) => noise(len, (t) => Math.min(1, t * 2600) * Math.exp(-t * decay), {
  tone: () => brightness, gain, seed
});

/** Leave headroom before WAV encoding, with a short attack and click-free tail. */
function contactMix(seconds, parts) {
  const out = mix(seconds, parts);
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, i / (RATE * 0.0006), (out.length - 1 - i) / (RATE * 0.016));
    peak = Math.max(peak, Math.abs(out[i]));
  }
  if (peak > 0.88) {
    const headroom = 0.88 / peak;
    for (let i = 0; i < out.length; i++) out[i] *= headroom;
  }
  return out;
}

function skillImpact(armour) {
  const texture = armour
    ? ring(0.27, 510, { partials: [1, 1.59, 2.83, 4.12], gain: 0.31, decay: 14, seed: 47 })
    : tone(0.19, 680, 310, { decay: 19, gain: 0.28 });
  return contactMix(0.34, [
    [thud(78, 0.3, 0.56)],
    [contactNoise(0.1, 37, armour ? 0.77 : 0.48, 0.45, 46)],
    [texture, 0.006],
    [contactNoise(0.115, 53, armour ? 0.65 : 0.34, 0.22, 48), 0.036]
  ]);
}

// Two alternating sole contacts. Keep the cloth scuff underneath, not on the transient.
function earth(seed,iron) {
  return contactMix(.29,[
    [thud(iron?89:116,.2,.42)],
    [contactNoise(.11,37,.24,.34,seed)],
    [noise(.18,t=>Math.sin(t/.18*Math.PI)**2,{tone:()=>.2,gain:.13,seed:seed+3}),.017],
    [contactNoise(.11,31,.72,.12,seed+1),.056],
    [ring(.19,iron?654:408,{gain:iron?.048:.012,decay:23,partials:[1,1.53,2.41],seed}),.043]
  ]);
}
// Low transient and a quieter early reflection under the existing contact.
// The tail is baked once into each voice, so it can never fire after a pause.
function resonance(seed, pitch, delay) {
  const overtone = ring(.32,pitch*3.16,{partials:[1,1.91,3.13],gain:.17,seed,decay:17});
  return contactMix(.44,[
    [tone(.14,pitch*1.48,pitch*.58,{decay:28,gain:.38})],
    [contactNoise(.06,55,.31,.23,seed)],
    [overtone,.009],
    [ring(.22,pitch*3.23,{partials:[1,1.36,2.04],decay:19,gain:.064,seed:seed+19}),delay]
  ]);
}

function exertion(seed) {
  const r=rng(seed), out=buffer(.45);
  let l=0,mid=0;
  for(let i=0;i<out.length;i++){
    const u=i/out.length;
    l+=.04*((r()*2-1)-l);
    mid+=(.13-.067*u)*(l-mid);
    out[i]=(l-mid)*Math.min(1,u*9)*(1-u)**2*(.85+.15*Math.sin(u*15));
  }
  return out;
}

// Turbulent rush with two moving resonances. Each attack has its own arc,
// speed and settling time. Only the actual contact adds metal or a thump.
function cutAir(seconds, rise, pitch, colour, seed, echo = 0) {
  const out=buffer(seconds), random=rng(seed);
  let body=0, edge=0, phase=0;
  for(let i=0;i<out.length;i++){
    const t=i/RATE, u=t/seconds, v=t/rise;
    const a=v*Math.exp(1-v), w=random()*2-1;
    body+=(w-body)*(.047+.08*a);
    edge+=(w-edge)*(.19+colour*.44*a);
    phase+=2*Math.PI*pitch*(1.15-.57*u)/RATE;
    const edgeTone=(edge-body)*colour;
    out[i]=(body*1.21+edgeTone+.055*Math.sin(phase))*a*(1-u);
  }
  if(!echo)return out;
  return contactMix(seconds,[[out],[out,echo,.37]]);
}

// Accumulate resonant modes with recurrences. Only the instrument attack and
// tuning require trigonometry, keeping the workerless path inexpensive.
function modes(seconds, root, bands, attack) {
  const out=buffer(seconds);
  for(const [multiple,level,decay] of bands) {
    const step=root*multiple*2*Math.PI/RATE, damp=Math.exp(-decay/RATE);
    const a=2*damp*Math.cos(step), b=damp*damp;
    let prev=-Math.sin(step)*level, value=0;
    for(let i=0;i<out.length;i++){
      out[i]+=value;
      const next=a*value-b*prev;
      prev=value; value=next;
    }
  }
  const rise=attack*RATE, fall=RATE*.042;
  for(let i=0;i<out.length;i++)out[i]*=Math.min(1,i/rise,(out.length-1-i)/fall);
  return out;
}

// The slight detuning is easiest to hear in the decay of a long note.
// A brushed attack and a short pitch fall keep the plucks out of lockstep.
function pluckedString(root) {
  const note=modes(2.38,root,[
    [1,.232,1.84],[1.003,.091,1.31],[2.002,.155,2.43],[3.009,.117,2.91],
    [4.021,.053,7],[5.038,.077,6.5],[7.075,.053,10],[9.14,.042,16],
    [10.21,.029,17],[12.38,.024,21],[14.55,.018,28],[17.84,.019,34]
  ],.0023);
  const pick=rng(Math.round(root*36));
  let body=0;
  for(let i=0;i<RATE*.059;i++){
    const u=i/(RATE*.059), at=i+7.5*u*(1-u)*(1-u), a=Math.floor(at);
    body+=.32*(2*pick()-1-body);
    note[i]=note[a]+(note[a+1]-note[a])*(at-a)+
      .16*body*Math.min(1,u*68)*(1-u)**5;
  }
  return note;
}

function head(root){
  const note=modes(.81,root,[
    [1,.42,7.4],[1.57,.167,10],[2.08,.077,14],[2.66,.079,23],[4.19,.057,37],[8.25,.042,52]
  ],.0012);
  const grain=rng(root*13);
  let air=0;
  for(let i=0;i<RATE*.081;i++){
    const u=i/(RATE*.081);
    air+=.38*(grain()*2-1-air);
    note[i]+=air*.36*Math.min(1,u*62)*(1-u)**4;
  }
  return note;
}

// Breath in the upper register. Let the pitch settle from a soft entry
// before adding a small amount of vibrato on the longer notes.
function* reed(root, seconds) {
  const note=buffer(seconds), noise=rng(Math.round(root*10));
  let phase=0,air=0;
  for(let i=0;i<note.length;i++){
    if (i && !(i%16384)) yield;
    const t=i/RATE, u=i/note.length;
    const lift=Math.min(1,t*8),hold=Math.min(1,t*2.1);
    const vibrato=hold*Math.sin(32*t+u*u*4);
    phase+=root*(1-.03*(1-lift)**2+.0036*vibrato)/RATE;
    if(phase>=1)phase--;
    const first=Math.sin(phase*2*Math.PI);
    const second=Math.sin(phase*4*Math.PI);
    const tone=first*(1+.036*vibrato)+.14*second+.105*first*(3-4*first*first);
    const wind=noise()*2-1;
    air+=.14*(wind-air);
    const env=lift*Math.min(1,4*(1-u))*(.84+.48*u*(1-u)-.18*u);
    note[i]=env*(.083*tone+.039*air);
  }
  return note;
}
const bronze = root => modes(3,root,[
  [1,.27,1.48],[1.011,.14,1.96],[1.49,.098,2.4],[2.027,.083,2.8],[2.76,.058,3.1],[3.23,.047,4.5]
],.012);

const D = 146.8324;
function cadence(won) {
  const parts=[[bronze(won?D:D*.75),0,.78],[head(won?71:59),0,.81]];
  const phrase=won?[[0,0],[7,.21],[12,.43],[16,.5],[19,.86]]:[[7,0],[4,.32],[0,.57],[-5,1.01]];
  for(const [interval,at] of phrase)parts.push([pluckedString(D*2**(interval/12)),at,.43]);
  return contactMix(2.29,parts);
}

// Layer a dry impulse, closely spaced modes and a softer scrape. A guard
// rings briefly. Only a successful deflection leaves a clear, high tail.
function metal(parry) {
  const bright=parry ? 1067 : 702;
  const steel=modes(parry?.49:.26,bright,[
    [1,.138,parry?7.1:23],[1.014,.062,parry?9:25],[1.713,.082,parry?13:30],
    [2.82,.066,24],[3.92,.039,36],[5.28,.026,54]
  ],.0007);
  const parts=[
    [steel],
    [steel,.031,.16],
    [modes(.16,224,[[1,.16,30],[1.87,.091,35],[3.28,.061,52]],.0013)],
    [contactNoise(.057,73,.82,.38,71)],
    [cutAir(.122,.021,512,.44,79),.007,.71]
  ];
  if(parry)parts.push([modes(.4,1673,[[1,.061,14],[1.51,.049,22],[2.24,.045,31]],.003),.013]);
  return contactMix(parry?.52:.28,parts);
}

function strike(armour,heavy) {
  const shell=armour ? modes(.26,614,[
    [1,.157,19],[1.54,.128,27],[2.417,.073,34],[3.135,.065,46],[4.68,.037,58]
  ],.001) : modes(.19,264,[[1,.13,33],[1.39,.073,45],[2.4,.054,65]],.0017);
  const weight=heavy?78:armour?129:101;
  return contactMix(heavy?.34:.27,[
    [contactNoise(.092,54,armour?.68:.38,.62,armour?253:259)],
    [modes(.22,weight,[[1,.32,18],[1.63,.134,25],[2.04,.092,31]],.0012),.003],
    [shell,.003], [shell,.041,.18],
    [cutAir(.16,.023,325,.37,armour?62:43),.008,.77],
    [contactNoise(.091,34,.46,.26,92),.038],
    [modes(.24,weight*.78,[[1,.26,14],[1.38,.117,22]],.004),.028,heavy?1:.32]
  ]);
}

export const SOUNDS = {
  sabreAir: () => cutAir(.225,.034,434,.64,309),
  tigerAir: () => cutAir(.191,.018,612,.79,311,.046),
  axeAir: () => cutAir(.311,.053,181,.31,313,.031),
  plumeAir: () => cutAir(.246,.028,291,.47,317,.068),
  knifeAir: () => cutAir(.148,.016,760,.9,319),
  victory: () => cadence(true),
  defeat: () => cadence(false),
  resonanceCourt: () => resonance(51,103,.079),
  resonanceField: () => resonance(57,86,.041),
  breathIn: () => exertion(38),
  breathOut: () => exertion(107),
  snowStep: () => contactMix(.25, [
    [contactNoise(.145,23,.33,.18,64)], [contactNoise(.16,21,.57,.14,29),.045],
    [contactNoise(.091,36,.47,.09,99),.087]
  ]),
  stoneStep: () => contactMix(.17, [
    [contactNoise(.049,82,.81,.18,31)], [tone(.14,244,147,{decay:44,gain:.21}),.009],
    [contactNoise(.076,55,.27,.13,40),.04]
  ]),
  leafStep: () => contactMix(.19, [
    [contactNoise(.093,71,.76,.19,124)],[contactNoise(.105,41,.83,.14,125),.021],
    [contactNoise(.075,32,.69,.13,128),.052]
  ]),
  treadL: () => earth(92,false),
  treadR: () => earth(81,false),
  ironL: () => earth(22,true),
  ironR: () => earth(36,true),
  swing: () => bladeAir(0.22, 0.038, 11, 0.56, 0.51),
  heavy: () => bladeAir(0.31, 0.054, 12, 0.32, 0.66),
  // Commit quickly from the saddle. Let the separate hit or guard carry the weight.
  mountedCut: () => contactMix(0.14, [
    [bladeAir(0.13, 0.012, 51, 0.52, 0.66)],
    [bladeAir(0.096, 0.008, 52, 0.20, 0.25)],
    [tone(0.075, 360, 146, { decay: 50, gain: 0.11 }), 0.002]
  ]),
  steelReady: () => mix(0.13, [[contactNoise(0.09, 38, 0.67, 0.3, 33)], [ring(0.13, 516, { gain: 0.1, decay: 30, seed: 34 })]]),
  bladeWave: () => mix(0.34, [[bladeAir(0.32, 0.027, 35, 0.73, 0.53)], [tone(0.24, 290, 105, { decay: 12, gain: 0.23 })]]),
  spearPlant: () => mix(0.18, [[tone(0.13, 493, 220, { decay: 22, gain: 0.43 })], [contactNoise(0.16, 25, 0.32, 0.45, 42)]]),
  spearThrust: () => mix(0.28, [[bladeAir(0.28, 0.024, 43, 0.66, 0.55)], [tone(0.21, 930, 435, { decay: 11, gain: 0.32 })]]),
  clash: () => metal(false),
  deflect: () => metal(true),
  shield: () => contactMix(.26,[
    [strike(false,false),0,.72],
    [modes(.24,341,[[1,.167,20],[1.9,.112,27],[3.72,.061,36]],.0012)],
    [contactNoise(.07,54,.73,.32,87),.022]
  ]),
  hit: () => strike(false,false),
  armourHit: () => strike(true,false),
  heavyHit: () => strike(false,true),
  skillHit: () => skillImpact(false),
  skillArmourHit: () => skillImpact(true),
  horseRam: () => mix(0.34, [[thud(62, 0.33, 0.7)], [contactNoise(0.15, 39, 0.27, 0.36, 44)], [ring(0.21, 362, { gain: 0.13, decay: 24, seed: 45 }), 0.024]]),
  crit: () => contactMix(0.38, [
    [thud(87, 0.3, 0.51)], [ring(0.34, 935, { gain: 0.26, decay: 16, seed: 14 })],
    [ring(0.23, 1640, { gain: 0.13, decay: 24, seed: 32 }), 0.014],
    [contactNoise(0.08, 59, 0.79, 0.4, 15)]
  ]),
  kick: () => thud(70, 0.3, 0.8),
  break: () => contactMix(0.33, [
    [contactNoise(0.085, 56, 0.77, 0.56, 16)],
    [tone(0.17, 428, 181, { gain: 0.30, decay: 20 })],
    [thud(84, 0.25, 0.55), 0.009],
    [contactNoise(0.11, 51, 0.58, 0.36, 49), 0.031],
    [ring(0.21, 355, { gain: 0.16, decay: 21, seed: 50 }), 0.035]
  ]),
  step: () => noise(0.25, (t, s) => Math.sin((Math.PI * t) / s), { tone: () => 0.25, gain: 0.3, seed: 17 }),
  draw: () => noise(0.7, (t, s) => (t / s) * Math.exp(-((t - s) ** 2)), { tone: (t) => 0.1 + t * 0.4, gain: 0.18, seed: 18 }),
  bowDraw: () => contactMix(0.28, [
    [noise(0.27, (t, s) => Math.sin(Math.PI * t / s) ** 1.3, { tone: (t) => 0.25 + t * 1.8, gain: 0.23, seed: 64 })],
    [tone(0.16, 204, 264, { decay: 17, gain: 0.065 }), 0.065]
  ]),
  loose: () => mix(0.6, [[tone(0.5, 180, 120, { decay: 9, gain: 0.35 })], [swoosh(0.25, 19, 0.35), 0.02]]),
  bowLoose: () => contactMix(0.19, [
    [pluck(327, 0.12, { gain: 0.53, damping: 0.955, seed: 65 })],
    [contactNoise(0.045, 93, 0.78, 0.33, 66)],
    [tone(0.084, 248, 151, { decay: 42, gain: 0.19 }), 0.002],
    [bladeAir(0.13, 0.011, 67, 0.68, 0.30), 0.004]
  ]),
  fanLoose: () => mix(0.24, [[pluck(244, 0.16, { gain: 0.27, damping: 0.966, seed: 36 })], [bladeAir(0.23, 0.025, 37, 0.69, 0.32), 0.008]]),
  galeLoose: () => mix(0.44, [[pluck(145, 0.18, { gain: 0.27, damping: 0.955, seed: 39 })], [bladeAir(0.41, 0.033, 38, 0.36, 0.45)], [tone(0.3, 184, 56, { decay: 10, gain: 0.24 })]]),
  arrowHit: () => mix(0.3, [[thud(150, 0.25, 0.5)], [noise(0.08, (t) => Math.exp(-t * 70), { tone: () => 0.7, gain: 0.3, seed: 20 })]]),
  blast: () => mix(1.6, [[tone(1.4, 90, 38, { decay: 3, gain: 0.8 })], [noise(1.5, (t) => Math.exp(-t * 3.5), { tone: (t) => 0.5 - t * 0.3, gain: 0.7, seed: 21 })]]),
  mist: () => noise(1.2, (t, s) => Math.sin((Math.PI * t) / s), { tone: () => 0.75, gain: 0.25, seed: 22 }),
  web: () => swoosh(0.4, 23, 0.3),
  shout: () => mix(1.2, [[tone(1.1, 140, 95, { decay: 2.5, gain: 0.35 })], [noise(1.0, (t, s) => Math.sin((Math.PI * t) / s), { tone: () => 0.35, gain: 0.25, seed: 24 })]]),
  fall: () => thud(55, 0.6, 0.8),
  drum: () => thud(62, 0.6, 0.9),
  gong: () => ring(3.2, 168, { partials: [1, 1.48, 2.01, 2.73, 3.6], decay: 1.1, gain: 0.32, seed: 25 }),
  click: () => tone(0.08, 900, 700, { decay: 40, gain: 0.2 })
};

// A single D pentatonic theme across the title, practice court and campaign.
// Events use beat offsets. Wrap resonances and first reflections into the
// start of the loop instead of crossfading a new stream every eight seconds.
function* score(beat, beats, lead, bass, rhythm, reeds) {
  const out=buffer(beat*beats), notes=new Map();
  function add(sound,time,level) {
    let j=Math.round(time*beat*RATE)%out.length;
    for(let i=0;i<sound.length;i++){
      out[j]+=sound[i]*level;
      if(++j===out.length)j=0;
    }
  }
  function string(time, interval, level) {
    if(!notes.has(interval))notes.set(interval,pluckedString(D*2**(interval/12)));
    const note=notes.get(interval);
    add(note,time,level);
    add(note,time+.148,level*.13);
    add(note,time+.336,level*.065);
  }
  for(const strike of lead) { string(...strike); yield; }
  for(const [time,interval] of bass) {
    string(time,interval,.4); yield;
    string(time+.043,interval+7,.16); yield;
  }
  // Sustained pairs under the plucks, with a slow swell and a breath
  // between phrases. Leave the high register open for guard feedback.
  for(const [time,interval,length,level] of reeds) {
    const root=D*2**(interval/12);
    const part=modes(length*beat,root,[
      [1,.12,.14],[.997,.067,.13],[2.002,.045,.31],[3.001,.012,.43],[1.5,.053,.22]
    ],.22);
    for(let i=0;i<part.length;i++){
      const u=i/part.length;
      part[i]*=Math.min(1,(1-u)*4)*(.76+u*(1-u));
    }
    add(part,time,level);
    yield;
    if (beat>.5) add(yield* reed(root*4,length*beat),time+.17,level*.93);
    yield;
  }
  const kit=[head(63),head(114),head(246),bronze(D)];
  for(const [time,voice,level] of rhythm)add(kit[voice],time,level);
  return out;
}

// The repeated four-beat call comes back an octave higher in the second
// half. Short grace notes brush into the replies on beats 5 and 21.
function air(){
  return score(.625,32,[
    [0,7,.38],[1.5,12,.34],[2,14,.29],[3,16,.37],[4.88,14,.17],[5,12,.4],[6.5,7,.28],
    [8,4,.34],[9,7,.27],[9.75,9,.18],[10,7,.39],[12,2,.33],[13.5,4,.24],[14,0,.37],
    [16,7,.35],[17.5,12,.33],[18,16,.3],[19,19,.33],[20.88,16,.15],[21,14,.31],[22,12,.28],
    [24,9,.34],[25.5,7,.32],[26,4,.29],[27.5,2,.25],[28,0,.42],[31.5,4,.17]
  ],[[0,-12],[4,-5],[8,-8],[12,-10],[16,-5],[20,-3],[24,-5],[28,-12]],
  [[0,3,.26],[15.94,3,.15]],[
    [.3,0,6.6,.37],[7.9,4,3.8,.34],[11.9,2,3.2,.31],[16.1,7,6.6,.42],[23.7,2,4.3,.33],[27.9,0,4.5,.38]
  ]);
}

function training(){
  const beats=[[0,3,.19],[15.97,3,.21]];
  for(let i=0;i<32;i+=4){
    beats.push([i,0,i%8===0?.49:.34]);
    if(i!==12&&i!==28)beats.push([i+2.53,1,.26]);
    if(i%8===4)beats.push([i+3.42,2,.16],[i+3.75,0,.15]);
  }
  return score(.75,32,[
    [0,0,.32],[1.5,7,.36],[2,12,.28],[3.5,14,.19],[4,16,.29],[6,12,.38],[7.54,7,.21],
    [8,0,.31],[9,4,.23],[10,7,.35],[10.75,9,.17],[12,4,.36],[14.5,2,.29],
    [16,-5,.27],[16.5,7,.36],[18,12,.26],[19,9,.25],[20,14,.29],[21.5,12,.21],[22,7,.31],
    [24,0,.33],[25.5,4,.27],[26,2,.31],[27.5,-5,.23],[28,0,.39],[31,7,.17]
  ],[[0,-12],[4,-5],[8,-12],[12,-8],[16,-5],[20,-10],[24,-5],[28,-12]],beats,[
    [1,0,5.9,.29],[7.9,-5,4.6,.29],[12,2,3.5,.27],[16,7,5.8,.28],[22,4,4.9,.3],[27,0,5.8,.35]
  ]);
}

function drums(){
  return score(.5,16,[
    [0,0,.34],[1.5,7,.23],[2,12,.26],[3.5,14,.18],[4,12,.28],[6,7,.21],[7.5,4,.16],
    [8,7,.28],[9.5,4,.23],[10,2,.29],[11,0,.25],[12,-5,.26],[14,0,.28],[15.5,-5,.2]
  ],[[0,-12],[4,-5],[8,-8],[12,-5]],[
    [0,0,.65],[1,1,.34],[1.5,0,.45],[2.5,1,.35],[3.04,0,.4],[3.78,2,.22],
    [4,0,.61],[5.5,1,.38],[6,0,.53],[6.75,2,.24],[7.5,1,.32],[7.82,1,.17],
    [8,0,.64],[8.75,2,.17],[9.5,0,.49],[10.5,1,.39],[11,0,.41],[11.72,2,.18],
    [12,0,.6],[13.48,1,.33],[14,0,.52],[14.5,1,.27],[15,1,.23],[15.5,1,.38],[15.74,1,.21]
  ],[[0,0,7,.35],[7.5,-5,4,.38],[11.5,0,5,.31]]);
}
// The worker consumes the arrangement in one go. An older host can render
// the same notes in slices with room between them for input and one-shots.
export const ARRANGEMENTS = { air, drums, court:training };
function render(make) {
  const notes=make();
  let step;
  do { step=notes.next(); } while (!step.done);
  return step.value;
}
export const court=()=>render(training);
export const TRACKS = { air:()=>render(air), drums:()=>render(drums), court };
