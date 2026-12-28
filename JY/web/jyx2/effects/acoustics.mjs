// Original close-miked performance layers. Keep the score and KYS cues on
// their existing channels. A late download must not sound in the next room.
const beds = new Set(['tea','wake','droplet','strings']);
const clash = new Set(['sword','saber','staff','claw','wheel','rain']);
const caves = new Set([4,13,14,18,41,42,46,65,66,67,79,80,81,82]);
const inns = new Set([1,40,60,61]);
export function createAcoustics({ output, enabled, read = async (name, signal) => {
  const response = await fetch(new URL('../sound/' + name + '.wav', import.meta.url), { signal });
  if (!response.ok) throw Error(name + ' ' + response.status);
  return response.arrayBuffer();
}, now = () => performance.now() }) {
  const life = new AbortController();
  const cache = new Map();
  let audio, generation = 0, lastStep = -Infinity, lastHit = -Infinity;
  let phase, ambient, foot, index = 0;
  function load(name) {
    if (!enabled() || life.signal.aborted) return;
    if (cache.has(name)) return cache.get(name);
    const request = Promise.resolve().then(async () => {
      if (life.signal.aborted || !enabled()) { cache.delete(name); return; }
      audio ??= output({ buses:[{name:'foley',volume:.74},{name:'setting',volume:.58}], limiter:true });
      const bytes = await read(name, life.signal);
      if (!life.signal.aborted) return audio.mixer.decode(bytes);
    }).catch(error => {
      cache.delete(name);
      if (!life.signal.aborted) console.warn('JY sound layer unavailable',name,error.message);
    });
    cache.set(name,request);
    return request;
  }
  async function cue(name, volume, rate=1, pan=0) {
    const token=generation, at=now(), bed=beds.has(name);
    const sound=await load(name);
    if (!sound || token!==generation || !enabled() || life.signal.aborted || audio.mixer.state!=='running') return;
    if (!bed && now()-at>105) return;
    try {
      const voice=audio.mixer.play(sound,{bus:bed?'setting':'foley',volume,rate,pan,
        loop:name==='wake',maxInstances:bed?1:2,fadeIn:bed ? .075 : .002});
      if (bed) ambient=voice;
    } catch (error) { if (!life.signal.aborted) console.warn('JY voice',error.message); }
  }
  function enter(next, sailing=false) {
    const key=sailing?'sailing':next;
    if (life.signal.aborted || key===phase) return;
    phase=key;
    generation++;
    ambient?.stop({fade:.22});
    ambient=undefined;
    if (key==='battle') {
      for (const name of ['arc','swirl','body','hilt','steel']) load(name);
      return;
    }
    if (key==='title') { void cue('strings',.38); return; }
    if (key===undefined) return;
    foot=inns.has(next)||next===70?'sole':'stone';
    if (key==='sailing') { void cue('wake',.29); return; }
    load(foot);
    if (inns.has(next)) void cue('tea',.29);
    else if (caves.has(next)) void cue('droplet',.26);
  }
  function step(id, sailing, direction) {
    enter(id,sailing);
    const at=now();
    if (sailing || at-lastStep<226) return;
    lastStep=at;
    index++;
    void cue(foot,foot==='sole' ? .22 : .12, .9+(index%5)*.046, direction === 1 ? .12 : direction === 2 ? -.12 : 0);
  }
  function stroke(form) {
    const edge=clash.has(form);
    void cue(edge?'swirl':'arc', edge ? .35 : .29, form === 'saber' ? .96 : edge ? 1.18 : 1.34);
  }
  function contact(event) {
    if (!['hit','parry','guard','defeat'].includes(event.type)) return;
    const at=now();
    if (at-lastHit<65) return;
    lastHit=at;
    const steel=event.type==='parry'||event.type==='guard'||event.itemId!==undefined;
    void cue(steel?'steel':event.hurt>30?'hilt':'body',steel ? .37 : .32,1-(index++%3)*.067);
  }
  function dispose() {
    if (life.signal.aborted) return;
    life.abort();
    generation++;
    cache.clear();
    audio?.dispose();
  }
  return { enter, step, stroke, contact, dispose };
}
