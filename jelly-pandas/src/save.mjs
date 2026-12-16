// The original flat settings record remains compatible. Reject invalid fields independently.
export const STORAGE_KEY='jelly-pandas';
export const DEFAULT_SETTINGS=Object.freeze({skin:0,party:1,muted:false,quality:'high'});
export function validateSettings(value) {
  const defaults={...DEFAULT_SETTINGS};
  if(!value||typeof value!=='object'||Array.isArray(value))return defaults;
  return {
    skin:Number.isInteger(value.skin)&&value.skin>=0&&value.skin<8?value.skin:defaults.skin,
    party:Number.isInteger(value.party)&&value.party>=1&&value.party<=4?value.party:defaults.party,
    muted:typeof value.muted==='boolean'?value.muted:defaults.muted,
    quality:['high','medium','low'].includes(value.quality)?value.quality:defaults.quality,
  };
}
export function loadSettings(storage) {
  try{return validateSettings(JSON.parse(storage?.getItem(STORAGE_KEY)??'{}'));}
  catch{return {...DEFAULT_SETTINGS};}
}
export function saveSettings(storage,settings) {
  try{storage?.setItem(STORAGE_KEY,JSON.stringify(validateSettings(settings)));return !!storage;}
  catch{return false;}
}

// Local records have a separate namespace. Adding a bot changes the difficulty.
const recordKey = size => STORAGE_KEY+'-lantern-v1-'+size;
export function bestScore(storage, size) {
  try {
    const value = Number(storage?.getItem(recordKey(size)));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {return 0;}
}
export function submitScore(storage, size, score) {
  const best = bestScore(storage,size);
  if(!Number.isSafeInteger(score) || score <= best)return {best,record:false};
  try {
    storage?.setItem(recordKey(size),String(score));
    if(storage)return {best:score,record:true};
  } catch { /* Keep the round playable in private mode. */ }
  return {best,record:false};
}
