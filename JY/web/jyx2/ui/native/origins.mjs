// Character creation rules for this edition. Historical roll ranges are
// documented in JY/ASSETS.md. Keep the complete roll together, including hidden traits.
export const originStats = Object.freeze([
  'maxHp','maxMp','attack','defence','speed','iq',
  'fist','sword','knife','unusual','hiddenWeapon',
  'medicine','usePoison','detoxification'
]);

export function heroName(text) {
  const name = String(text ?? '').normalize('NFC').trim().replace(/ +/g, ' ');
  if (Array.from(name).length > 12 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ·\u30fb'’-]*$/u.test(name)) return '';
  return name;
}

export function createOrigins(hero, sample = Math.random) {
  if (hero?.id !== 0) throw new TypeError('Missing protagonist');
  let rolled;
  let previous;
  let name = heroName(hero.name) || '小蝦米';
  function roll() {
    function between(lo,hi) {
      const u=sample();
      if (!Number.isFinite(u) || u<0 || u>=1) throw new RangeError('Expected a sample in [0,1)');
      return lo + Math.floor((hi-lo+1)*u);
    }
    const next = originStats.map((key,i)=>i<2 ? between(25,50) : key==='iq' ? between(1,100) : between(25,30));
    next.push(between(0,1),between(1,10));
    previous=rolled;
    rolled=next;
  }
  roll();
  return {
    roll,
    get name(){return name;},
    set name(value){name=heroName(value);},
    get canUndo(){return !!previous;},
    undo(){
      if(!previous)return;
      rolled=previous;
      previous=undefined;
    },
    get mpType(){return rolled.at(-2);},
    get growth(){return rolled.at(-1);},
    value(i){return rolled[i];},
    change(i){return previous ? rolled[i] - previous[i] : 0;},
    finish(){
      if(!name)return undefined;
      const stats=Object.fromEntries(originStats.map((key,i)=>[key,rolled[i]]));
      return {id:0,name,...stats,hp:stats.maxHp,mp:stats.maxMp,lifeGrowth:rolled.at(-1),mpType:rolled.at(-2)};
    }
  };
}
