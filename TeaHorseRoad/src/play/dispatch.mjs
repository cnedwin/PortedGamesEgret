// Transport contracts are settled once, on entering a post. Only the checkpoint
// is persisted; retrying a stage can neither clone vouchers nor stack seals.
import { receipt as haulReceipt } from './haul.mjs';
import { relayReward } from './relay.mjs';
import { clamp } from '../world/noise.mjs';
import { spurOffset } from '../world/geography.mjs';

export const CONTRACTS = {
  tea: { tag: '护送', label: '普洱茶砖', bonus: 18, rule: '运到至少 68 捆茶' },
  rush: { tag: '快运', label: '加急药材', bonus: 38, rule: '限时送达，药箱随车搭运' },
  silk: { tag: '精运', label: '驿站瓷器', bonus: 44, rule: '搭运瓷箱，完好度不低于 94%' }
};
export const TYRES = { trail: '全路', mud: '泥地', snow: '雪地' };
const LIMIT = [144, 153, 162];
export const SECTIONS = [
  { title: '初行', from: 110, to: 260, min: 26, max: 48, note: '茶山稳行' },
  { title: '寻茶', from: 495, to: 665, min: 12, max: 48, note: '右侧茶径', spur: true },
  { title: '听溪', from: 846, to: 902, min: 6, max: 32, note: '缓渡浅滩' },
  { title: '穿峡', from: 1860, to: 2060, min: 28, max: 52, note: '峡谷弯道' },
  { title: '飞索', from: 2495, to: 2618, min: 12, max: 38, note: '吊桥稳行' },
  { title: '踏雪', from: 3390, to: 3570, min: 19, max: 43, note: '雪岭爬坡' },
  { title: '云巅', from: 4040, to: 4220, min: 15, max: 40, note: '垭口控速' }
];

export const trail = SECTIONS.find(s=>s.spur);
const required=.72;
// Seventeen 10 m cells. Only forward progress can write into the strip.
function sampleTrail(stage, previous, s, pace, lateral, offset, metres) {
  const a=Math.max(previous,trail.from), b=Math.min(s,trail.to);
  if(b<=a)return;
  const r=stage.trace??={entered:false, cells:Array.from({length:17},()=>[0,0,0,0])};
  const on=lateral<=3.1;
  if(on&&offset>4.5)r.entered=true;
  const kind=!on?1:pace>trail.max?2:pace<trail.min?3:0;
  for(let i=Math.floor((a-trail.from)/10);i<17&&trail.from+i*10<b;i++){
    const left=trail.from+i*10;
    r.cells[i][kind]+=Math.min(metres/(b-a),1)*(Math.min(left+10,b)-Math.max(a,left));
  }
}

function receipt(stage,won){
  const strip=stage.trace.cells.map(c=>c.indexOf(Math.max(...c)));
  // Locate the longest single fault, retaining the earliest on ties.
  let start=0,length=0;
  for(let a=0,b;a<strip.length;a=b){
    b=a+1;
    while(b<strip.length&&strip[b]===strip[a])b++;
    if(strip[a]&&b-a>length){start=a;length=b-a;}
  }
  return {won,strip,metres:Math.floor(stage.metres),reason:length?strip[start]:0,at:trail.from+start*10};
}
export function trailText(r,en=false){
  const tip=en?['Steady','Stay right','Slow down','Speed up']:['稳速','靠右回茶径','超速，减速','过慢，提速'];
  const goal=Math.ceil((trail.to-trail.from)*required);
  return (en?(r.won?'Seal earned':'Tea trail'):(r.won?'寻茶得印':'寻茶未得印'))+
    '  '+r.metres+' / '+goal+' m  ·  '+(!r.reason||r.won?(en?'12–48 km/h':'稳行 12–48 km/h'):r.at+' m '+tip[r.reason]);
}
export function newStage(station, s, previous) {
  return {
    contract: 'tea', tyres: previous?.tyres ?? 'trail',
    condition: previous?.condition ?? 100, seals: [...(previous?.seals ?? [])],
    earned: previous?.earned ?? 0, spent: previous?.spent ?? 0,
    seconds: 0, station, start: s, peak: s, shock: 0,
    metres: 0, index: SECTIONS.findIndex(section => section.to > s)
  };
}

export function loadStageData(save, station, s) {
  const stage = save?.station === station ? save : null;
  if (!stage || !Object.hasOwn(CONTRACTS,stage.contract) || !Object.hasOwn(TYRES,stage.tyres) ||
    !Array.isArray(stage.seals) || !Number.isFinite(stage.condition)) return newStage(station,s);
  return { ...stage, seals: [...stage.seals] };
}

export const canChange = stage => stage.peak < stage.start + 80;
// Price and payout follow the same whole-percent readout as the HUD.
export const canRepair = (stage, tickets) => Math.ceil(stage.condition) < 100 && tickets >= 16;
export const timeLimit = stage => LIMIT[stage.station] ?? LIMIT[2];
export function statusFor(stage) {
  const section = SECTIONS[stage.index];
  const near = section && stage.peak >= section.from - 65 && (!section.spur || stage.onTrail);
  const ratio = near ? stage.metres / (section.to-section.from) : 0;
  return {
    tag: CONTRACTS[stage.contract].tag,
    timeLeft: stage.contract === 'rush' ? Math.max(0,Math.ceil(timeLimit(stage)-stage.seconds)) : null,
    condition: Math.ceil(stage.condition), onTrail: Boolean(section?.spur && stage.onTrail), streak: clamp(ratio / required),
    goal: near ? section.note + ' ' + section.min + '–' + section.max : ''
  };
}

// A distance-weighted score means a player can't idle, back up and repeatedly
// collect the same section. A short correction is allowed in each window.
export function driveLeg(stage, seconds, { s, kmh, offset, slip, depth, hit = 0 }) {
  stage.seconds += seconds;
  const previous = stage.peak;
  stage.peak = Math.max(stage.peak, s);
  const section = SECTIONS[stage.index];
  const detour = spurOffset(s);
  stage.onTrail = !!section?.spur && s>=section.from && s<section.to && offset>4.5 && Math.abs(offset-detour)<=3.1;
  const gap = Math.min(Math.abs(offset), detour ? Math.abs(offset-detour) : Infinity);
  const abuse = clamp((gap-4)/5) * clamp((kmh-25)/24) +
    clamp(depth * 3) * clamp((kmh-34)/23) + clamp(slip-0.44) * 0.46;
  stage.shock = Math.max(0,stage.shock-seconds);
  const impact = hit > 5 && stage.shock === 0 ? Math.min(6,(hit-5) * 0.84) : 0;
  if (impact) stage.shock = 1.5;
  stage.condition = Math.max(0,stage.condition - abuse * seconds * 2.2 - impact);
  if (!section || s <= previous || s < section.from) return;
  const lateral = Math.abs(offset - (section.spur ? detour : 0));
  const metres = Math.max(0,Math.min(kmh / 3.6 * seconds + 0.15, Math.min(s,section.to) - Math.max(previous,section.from)));
  if (lateral <= (section.spur ? 3.1 : 3.6) && kmh >= section.min && kmh <= section.max) stage.metres += metres;
  if (section.spur) sampleTrail(stage,previous,s,kmh,lateral,offset,metres);
  if (s < section.to) return;
  const won = stage.metres >= (section.to-section.from) * required;
  if(section.spur){
    if(stage.trace?.entered)stage.receipt=receipt(stage,won);
    delete stage.trace;
  }
  if (won && !stage.seals.includes(section.title)) stage.seals.push(section.title);
  stage.metres = 0;
  stage.index = stage.index + 1 < SECTIONS.length ? stage.index + 1 : -1;
  if (!won && section.spur) return;
  return { won, title: section.title };
}

export function settle(stage, cargo, priorSeals = 0, consignment) {
  const delivered = clamp(cargo / 72);
  const eligible = cargo > 0 && (stage.contract === 'tea' ? cargo >= 68 :
    stage.contract === 'rush' ? stage.seconds <= timeLimit(stage) : Math.ceil(stage.condition) >= 94);
  const bonus = eligible ? CONTRACTS[stage.contract].bonus : 0;
  const seals = Math.max(0,stage.seals.length-priorSeals);
  const relay = relayReward(stage);
  const haul = haulReceipt(consignment, cargo);
  const reward = Math.floor(50 * delivered * (0.55 + 0.45 * stage.condition/100)) + bonus + seals*12 + relay + (haul?.reward ?? 0);
  return { ...(haul ? { haul } : {}), ...(relay ? { relay } : {}), ...(stage.receipt?{trail:stage.receipt}:{}), reward, bonus, seals, earned: stage.earned + reward };
}
