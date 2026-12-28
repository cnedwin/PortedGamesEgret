export function createOpeningReading(edition, storage) {
  const key = 'jy:opening-691-read:' + edition;
  function read() {
    try {
      const value = JSON.parse((storage ?? globalThis.localStorage).getItem(key));
      if (Array.isArray(value)) return new Set(value.filter(Number.isSafeInteger));
    } catch {
      // Storage may be unavailable in a private session.
    }
    return new Set();
  }
  const earlier = read();
  const acknowledged = new Set(earlier);
  let fastForward = false;
  return {
    known(index) { return earlier.has(index); },
    start(index) { return fastForward = earlier.has(index); },
    shouldSkip(index) {
      if (!earlier.has(index)) fastForward = false;
      return fastForward;
    },
    acknowledge(index) {
      if (acknowledged.has(index)) return;
      acknowledged.add(index);
      try {
        const combined = new Set([...read(), ...acknowledged]);
        (storage ?? globalThis.localStorage).setItem(key, JSON.stringify([...combined]));
      } catch {
        // Reading the dialogue never depends on browser storage.
      }
    },
  };
}

// Remember only completely read commands for this journey. The exact line,
// speaker and source slot all matter. Some inns replace their script after a
// first visit, so a slot number alone cannot tell us whether a line is new.
const historyByJourney=new WeakMap();
export function createEventReading(game,scene,slot,event){
  let history=historyByJourney.get(game);
  if(!history)historyByJourney.set(game,history=new Set());
  let active,position=0,skipping=false;
  const known=()=>active!==undefined&&history.has(active);
  return {
    known,
    skip(){
      if(!known())return false;
      skipping=true;
      return true;
    },
    boundary(){skipping=false;},
    async read({text,head,style,voice},present){
      const key=JSON.stringify([scene,slot,event,position++,head,style,voice,text]);
      if(skipping&&history.has(key))return;
      skipping=false;
      active=key;
      try {
        if(await present()){
          if(history.size>=512)history.delete(history.values().next().value);
          history.add(key);
        }
      } finally {active=undefined;}
    }
  };
}
