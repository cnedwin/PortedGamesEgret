// The places are drawn from real sea routes. The objects and the sailors'
// accounts in the logbook are original fiction, not historical artefacts.
import { route, locate } from './routes.mjs';
import { nearestOnRoute } from './world.mjs';

const entries = [
  [
    ['台湾海峡', 'Taiwan Strait'],
    ['银潮倒悬', 'Silver tide'],
    ['云隙间的日光照进鱼群，银潮沿船底向天上游去。', 'A shoal in a shaft of sunlight seemed to swim up into the sky.'],
    ['银鳞拓片', 'Scale print'],
  ],
  [
    ['东海', 'East China Sea'],
    ['鲸歌回廊', 'Whale choir'],
    ['鲸群轮流浮出水面，领鲸背上留着月牙形的白斑。', 'One whale after another surfaced. The leader wore a white crescent.'],
    ['鲸歌手谱', 'Songbook'],
  ],
  [
    ['九州西岸', 'Western Kyushu'],
    ['五色海雾', 'Prism mist'],
    ['回港的帆影穿过虹霓，白帆上依次掠过五道颜色。', 'Homebound sails picked up five colours in a bow of mist.'],
    ['虹帆绘卷', 'Iris scroll'],
  ],
  [
    ['南海北部', 'Northern South China Sea'],
    ['风眼双虹', 'Twin bows'],
    ['骤雨将尽，两道虹的尽头都落在同一只白鸟背上。', 'The shower cleared. Two rainbows met on the back of one white bird.'],
    ['双虹绢画', 'Silk miniature'],
  ],
  [
    ['会安外海', 'Off Hội An'],
    ['夜潮星瀑', 'Falling stars'],
    [
      '浪头在暗处碎成蓝光，掌舵人把航迹拓成一幅星图。',
      'Blue light broke in the wake. The pilot drew its trail as a star chart.',
    ],
    ['星潮图', 'Luminous chart'],
  ],
  [
    ['南海南部', 'Southern South China Sea'],
    ['金翼浮岛', 'Golden wings'],
    [
      '海面升起一片金色小岛，直到群鳐转向才露出水道。',
      'A golden island rose. A school of rays turned and the sea opened up.',
    ],
    ['鳐影画册', 'Ray sketches'],
  ],
  [
    ['新加坡海峡', 'Singapore Strait'],
    ['千帆蝶阵', 'Sails of silk'],
    ['一群迁飞的彩蝶在帆索间歇脚，退潮后又向南飞去。', 'Butterflies rested among the stays, then flew south on the ebb.'],
    ['蝶翼样绣', 'Wing embroidery'],
  ],
  [
    ['马六甲海峡', 'Malacca Strait'],
    ['红日浮桥', 'Bridge of fire'],
    ['落日将粼粼水面连成一条赤金的路，直通远处的船灯。', 'The sunset laid a copper path from the bow to a faraway lantern.'],
    ['赤金漆片', 'Lacquer panel'],
  ],
  [
    ['福建外海', 'Off Fujian'],
    ['沉瓷船', 'The porcelain wreck'],
    [
      '一摞青瓷还叠在舱底，碗底的窑印被鱼卵封住。',
      'Celadon bowls still stood in a stack. Fish eggs covered the kiln marks.',
    ],
    ['窑印盖碗', 'Kiln-marked bowl'],
  ],
  [
    ['东海北部', 'Northern East China Sea'],
    ['覆舟丸', 'The broken keel'],
    ['打捞的舵叶里夹着一封没寄出的家书和一枚铜钱。', 'A rudder blade held an unsent letter and a single copper coin.'],
    ['海纹铜钱', 'Wave coin'],
  ],
  [
    ['越南中部外海', 'Central Vietnam'],
    ['靛帆遗舱', 'The indigo hold'],
    ['朽烂的木箱里只剩下一团靛蓝和防潮封蜡。', 'The rotten chest held a lump of indigo and a wax seal.'],
    ['靛商封蜡', 'Indigo seal'],
  ],
  [
    ['马来半岛东岸', 'Eastern Malay Peninsula'],
    ['沉香货舱', 'The scented wreck'],
    [
      '船底压舱的旧香木沾水仍有幽香，切口留着船主的商记。',
      'Sunken timber still carried the fragrance and mark of its trader.',
    ],
    ['沉香木牌', 'Agarwood tally'],
  ],
  [
    ['泉州', 'Quanzhou'],
    ['废灯窑', 'Beacon kiln'],
    ['旧窑壁上有两道试火痕，正好对着海上的两座灯塔。', 'Twin scorch marks in a kiln lined up with the beacons.'],
    ['青釉灯盏', 'Celadon lamp'],
  ],
  [
    ['马六甲', 'Melaka'],
    ['珊瑚旧仓', 'Coral storehouse'],
    ['退潮露出旧仓石阶。石缝里躺着一枚称香料的铜砝码。', 'The ebb uncovered a staircase and a bronze weight for spices.'],
    ['花纹铜衡', 'Spice weight'],
  ],
  [
    ['长崎', 'Nagasaki'],
    ['玄岩旧坞', 'Basalt drydock'],
    ['临海石壁留下修船的槽线，工匠据此描回一副旧船骨。', 'A shipwright traced an old hull from grooves in the rock face.'],
    ['船骨墨样', 'Hull drawing'],
  ],
  [
    ['会安', 'Hội An'],
    ['河口染坊', 'Estuary dyeworks'],
    ['一排废弃的染缸里长出了红树，根须下藏着半块印花版。', 'Mangroves rooted in the vats. Half a printing block lay below.'],
    ['木刻花版', 'Cloth stamp'],
  ],
];
export const freshDiscoveries = () => ({ found: Array(entries.length).fill(false), last: -1 });
export function validDiscoveries(d) {
  return (
    !!d &&
    Array.isArray(d.found) &&
    d.found.length === entries.length &&
    Array.from(d.found).every((k) => typeof k === 'boolean') &&
    Number.isInteger(d.last) &&
    d.last >= -1 &&
    d.last <= 1e9
  );
}
export function describeFind(id, lang = 'zh') {
  const row = entries[id];
  if (!Number.isInteger(id) || !row) return null;
  const i = lang === 'en' ? 1 : 0;
  const type = id < 8 ? 'wonder' : id < 12 ? 'wreck' : 'ruin';
  const kind = { wonder: ['海上奇迹', 'Wonder'], wreck: ['沉船宝藏', 'Shipwreck'], ruin: ['陆上遗址', 'Ruins'] }[type][i];
  return { name: row[1][i], area: row[0][i], story: row[2][i], treasure: row[3][i], kind, type };
}

// Each offshore site has a fixed position on one of the checked lanes.
// Other lanes may reach the same site if they pass through its search area.
const sites = [
  [0, 2, 0.18],
  [0, 2, 0.42],
  [0, 2, 0.825],
  [0, 3, 0.415],
  [0, 3, 0.86],
  [1, 3, 0.525],
  [1, 3, 0.112],
  [1, 3, 0.064],
  [0, 3, 0.184],
  [0, 2, 0.667],
  [1, 3, 0.84],
  [1, 3, 0.271],
].map(([a, b, t]) => locate(route(a, b), t));
const lanes = new Map();
function sitesOn(path) {
  if (lanes.has(path)) return lanes.get(path);
  const candidates = [];
  for (const [id, point] of sites.entries()) {
    const hit = nearestOnRoute(path, point, 48);
    if (hit) candidates.push({ id, at: hit.fraction });
  }
  lanes.set(path, candidates);
  return candidates;
}
// Salted independent rolls prevent retrying a voyage, saving or using a
// different rate of simulation from changing the result.
function roll(seed, salt) {
  let n = seed ^ Math.imul(salt + 1, 0x9e3779b9);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function planFinds(c, dest, mode, companion) {
  const path = route(c.port, dest);
  if (!path.nm || ![0, 1, 2].includes(mode)) throw new RangeError('Unknown passage');
  const seed = (Math.imul(c.day + 1, 2654435761) ^ Math.imul(c.port + 1, 1597334677) ^ Math.imul(dest + 1, 109647)) >>> 0;
  const lookout = c.line.some((i) => c.fleet[i].deck === 2);
  if (!Number.isInteger(companion) || !(c.xp[companion] >= 0) || c.training.away === companion) companion = -1;
  const aid = companion === 1 ? 0.14 : companion === 0 || companion === 5 ? 0.07 : companion >= 0 ? 0.035 : 0;
  const bonus = (lookout ? 0.14 : 0) + aid;
  const chance = Math.min(0.94, 0.33 + (mode === 1 ? 0.29 : 0) + bonus);
  const sites = sitesOn(path);
  const fresh = sites.filter((s) => !c.discoveries.found[s.id]);
  const pool = fresh.length ? fresh : sites;
  const pick = pool[Math.floor(roll(seed, 2) * pool.length)];
  const sea = pick && roll(seed, 3) < chance ? pick.id : -1;
  const land = mode === 1 && roll(seed, 4) < 0.52 + bonus ? 12 + dest : -1;
  return {
    day: c.day,
    from: c.port,
    dest,
    mode,
    companion,
    seed,
    sea,
    land,
    seaAt: sea < 0 ? 0 : pick.at,
    ready: -1,
    landed: false,
    claimed: [],
    paid: false,
  };
}
export function updateFinds(f, fraction, landed = false) {
  if (!f || f.paid) return -1;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return (f.ready = -1);
  if (landed) f.landed = true;
  const sea = f.sea >= 0 && !f.claimed.includes(f.sea) && Math.abs(fraction - f.seaAt) <= 0.083;
  const land = f.landed && f.land >= 0 && !f.claimed.includes(f.land);
  return (f.ready = land ? f.land : sea ? f.sea : -1);
}
export function claimFind(f) {
  if (!f || f.paid || !Number.isInteger(f.ready) || f.ready < 0 || f.ready >= entries.length || f.claimed.includes(f.ready))
    return -1;
  if (f.ready !== f.sea && (!f.landed || f.ready !== f.land)) return -1;
  const id = f.ready;
  f.claimed.push(id);
  f.ready = -1;
  return id;
}
export function settleFinds(c, f) {
  const result = { silver: 0, ids: [], blueprints: [] };
  if (!f || f.paid || f.day !== c.day || f.from !== c.port || c.discoveries.last >= f.day) return result;
  // A receipt belongs to this departure. Resolve the rolls again before
  // writing the log, even if the temporary offer was copied or restored.
  if (
    !Number.isInteger(f.dest) ||
    f.dest < 0 ||
    f.dest > 3 ||
    f.dest === f.from ||
    ![0, 1, 2].includes(f.mode) ||
    !Array.isArray(f.claimed) ||
    f.claimed.length > 2 ||
    new Set(f.claimed).size !== f.claimed.length
  )
    return result;
  const expected = planFinds(c, f.dest, f.mode, f.companion);
  if (f.seed !== expected.seed || f.sea !== expected.sea || f.land !== expected.land) return result;
  if (!Array.from(f.claimed).every((id) => id >= 0 && (id === f.sea || (f.landed === true && id === f.land)))) return result;
  f.paid = true;
  c.discoveries.last = f.day;
  for (const id of f.claimed) {
    const first = !c.discoveries.found[id];
    c.discoveries.found[id] = true;
    result.ids.push(id);
    if (id < 8) {
      result.silver += first ? 26 : 8;
      continue;
    }
    const money = 25 + Math.floor(roll(f.seed, id + 12) * 51);
    if (roll(f.seed, id + 96) < 0.82) result.silver += first ? money : Math.floor(money * 0.4);
    if (roll(f.seed, id + 40) < (first ? 0.58 : 0.22)) {
      const options = [1, 2, 3, 5, 6, 7].filter((i) => !c.learned[i]);
      if (options.length) {
        const plan = options[Math.floor(roll(f.seed, id + 67) * options.length)];
        c.learned[plan] = true;
        result.blueprints.push(plan);
      }
    }
  }
  return result;
}
