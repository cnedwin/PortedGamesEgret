// 双语文字表（简体中文 / English）：全游戏唯一存放界面文案的文件，确保中英文随时无缝切换。
// Bilingual word table (Simplified Chinese / English): every screen string, tank name, stage title and HUD callout lives here.

export const WORDS = {
  title: { zh: '钢铁狂潮：重装战区', en: 'Ironclad Blitz' },
  logo: { zh: '钢铁狂潮', en: 'IRONCLAD BLITZ' },
  edition: { zh: '重 装 战 区', en: 'HEAVY DIVISION' },
  switchLanguage: { zh: 'English', en: '中文' },
  subtitle: { zh: '3D 几何跳弹 · 微体素破坏 · 重装首领突袭', en: '3D Ricochet · Sub-Block Shatter · Boss Raid' },
  stage: { zh: '钢铁狂潮：重装战区 · 3D 坦克战场', en: 'Ironclad Blitz · 3D Tank Arena' },
  start: { zh: '出击战役', en: 'Deploy Campaign' },
  modeCampaign: { zh: '钢铁战役', en: 'Campaign' },
  modeBoss: { zh: '巨兽讨伐', en: 'Boss Raid' },
  modeCoop: { zh: '双人守家', en: '2P Co-op' },
  modeVersus: { zh: '双人对决', en: '2P Duel' },
  modeEndless: { zh: '无尽防线', en: 'Endless' },
  modeTrial: { zh: '跳弹靶场', en: 'Trials' },
  settings: { zh: '战术设置', en: 'Settings' },
  done: { zh: '完成', en: 'Done' },
  retry: { zh: '再次出击', en: 'Deploy Again' },
  nextStage: { zh: '下一战区', en: 'Next Sector' },
  backTitle: { zh: '返回机库', en: 'Hangar' },
  resume: { zh: '继续战斗', en: 'Resume' },
  paused: { zh: '战术暂停', en: 'Tactical Pause' },
  sound: { zh: '战场音效', en: 'Battle SFX' },
  music: { zh: '重装战歌', en: 'Combat Music' },
  quality: { zh: '渲染画质', en: 'Graphics Quality' },
  qAuto: { zh: '自动', en: 'Auto' },
  qLow: { zh: '流畅', en: 'Low' },
  qMid: { zh: '高清', en: 'High' },
  qHigh: { zh: '极致', en: 'Ultra' },
  reducedMotion: { zh: '减弱震屏与频闪', en: 'Reduced Motion' },
  language: { zh: '界面语言', en: 'Language' },
  saveReset: { zh: '旧存档无法识别，已另存备份并启用新档案。', en: 'Unreadable save backed up; started a fresh profile.' },
  saveRefused: { zh: '当前浏览器限制本地存储，进度仅在本次会话保留。', en: 'Storage unavailable; progress lasts for this session.' },
  bestRecord: { zh: '最高战绩 {score} · 解锁战区 {stage}/12 · 首领击破 {boss}', en: 'High Score {score} · Sector {stage}/12 · Boss Kills {boss}' },
  noRecord: { zh: '选定战车，守住基地，击退装甲军团。', en: 'Choose a tank and defend your HQ.' },
  chassisLabel: { zh: '出击战车', en: 'Chassis' },
  stageSelect: { zh: '作战战区 {stage}/12', en: 'Sector {stage}/12' },
  prevSector: { zh: '◀ 上一关', en: '◀ Prev' },
  nextSector: { zh: '下一关 ▶', en: 'Next ▶' },
  hero_bulldog_short: { zh: '斗牛犬', en: 'M4' },
  hero_mammoth_short: { zh: '猛犸', en: 'T90' },
  hero_phantom_short: { zh: '幻影', en: 'X7' },
  hero_badger_short: { zh: '地狱獾', en: 'Pyro' },
  hero_bulldog: { zh: '斗牛犬 M4', en: 'M4-Bulldog' },
  hero_bulldog_desc: { zh: '均衡跳弹主战 · 墙壁几何反弹 + 战术感应雷 + 超频风暴', en: 'Ricochet MBT · Wall Bank-Shots + Proximity Mine + Overclock' },
  hero_mammoth: { zh: '猛犸 T90', en: 'T90-Mammoth' },
  hero_mammoth_desc: { zh: '重甲破城巨兽 · 双联高爆破钢臼炮 + 推土冲锋 + 集束重炮', en: 'Siege Heavy · Steel-Breaker Mortar + Dozer Ram + Cluster Bomb' },
  hero_phantom: { zh: '幻影 X7', en: 'X7-Phantom' },
  hero_phantom_desc: { zh: '霓虹磁轨游侠 · 高速贯穿电浆炮 + 相位闪避 + 全屏电磁雷击', en: 'Rail Hunter · Piercing Plasma + Phase Dash + EMP Orbital Strike' },
  hero_badger: { zh: '地狱獾', en: 'Pyro-Badger' },
  hero_badger_desc: { zh: '烈焰爆破工程 · 熔岩火海榴弹 + 殉爆燃料桶 + 饱和火箭雨', en: 'Flame Engi · Napalm Pools + Volatile Barrel + Hellfire Salvo' },
  hudHp: { zh: '装甲 {hp}/{max}', en: 'ARMOR {hp}/{max}' },
  hudHq: { zh: '基地 {hp}', en: 'HQ {hp}' },
  hudEnemies: { zh: '敌军 {left}', en: 'HOSTILES {left}' },
  hudWave: { zh: '波次 {wave}', en: 'WAVE {wave}' },
  hudAmmo: { zh: '弹药 {ammo}', en: 'AMMO {ammo}' },
  hudScore: { zh: '战功 {score}', en: 'SCORE {score}' },
  hudStar: { zh: '火力 {stars}★', en: 'TIER {stars}★' },
  hudUltReady: { zh: '过载就绪 [Q]', en: 'OVERDRIVE [Q]' },
  hudUltCharge: { zh: '过载 {pct}%', en: 'ULT {pct}%' },
  hudSubReady: { zh: '副武就绪 [E/右击]', en: 'SUB READY [E/RMB]' },
  hudSubWait: { zh: '副武 {sec}s', en: 'SUB {sec}s' },
  hudBoss: { zh: '铁砧号陆地巡洋舰 · 左炮 {l} · 右炮 {r}', en: 'LANDCRUISER ANVIL · L-GUN {l} · R-GUN {r}' },
  hudBossVent: { zh: '【首领散热核心敞开 · 2.3× 暴击窗口！】', en: '[BOSS FURNACE CORE EXPOSED · 2.3x CRIT!]' },
  touchHint: { zh: '左杆移动 · 自动瞄准 · 按住开火', en: 'Move with left stick · Auto-aim · Hold FIRE' },
  aimTip: { zh: '自动瞄准最近的敌车或油桶', en: 'Auto-aim tracks the nearest enemy or barrel' },
  controlsHint: {
    zh: 'WASD 驾驶 · 鼠标瞄准开火 · E 副武 · Q 大招',
    en: 'WASD Drive · Mouse Fire · E Sub · Q Ult'
  },
  touchSubReady: { zh: '副武就绪', en: 'SUB READY' },
  touchUltReady: { zh: '过载就绪', en: 'ULT READY' },
  touchFire: { zh: '开火', en: 'FIRE' },
  touchSub: { zh: '副武', en: 'SUB' },
  touchUlt: { zh: '大招', en: 'ULT' },
  pauseBtn: { zh: '暂停', en: 'Pause' },
  victoryTitle: { zh: '战区肃清 · 大获全胜', en: 'SECTOR CLEARED · VICTORY' },
  defeatTitle: { zh: '防线失守 · 作战失败', en: 'DEFENSE BREACHED · DEFEAT' },
  p1Wins: { zh: '1号指挥官获胜！', en: 'COMMANDER 1 WINS!' },
  p2Wins: { zh: '2号指挥官获胜！', en: 'COMMANDER 2 WINS!' },
  summaryScore: { zh: '战功 {score}    击毁 {kills}', en: 'Score {score}    Kills {kills}' },
  summaryDamage: { zh: '跳弹命中 {bank}    粉碎掩体 {bricks}', en: 'Bank hits {bank}    Blocks destroyed {bricks}' },
  summaryTime: { zh: '作战用时 {time} 秒', en: 'Time {time}s' },
  summaryStats: {
    zh: '战功 {score} · 击毁敌坦 {kills} · 几何跳弹命中 {bank} · 粉碎掩体 {bricks} · 用时 {time}s',
    en: 'Score {score} · Kills {kills} · Bank Hits {bank} · Blocks Shattered {bricks} · Time {time}s'
  },
  newBestBanner: { zh: '★ 刷新最高战绩纪录！ ★', en: '★ NEW PERSONAL RECORD! ★' },
  pow_fortify: { zh: '筑城力场铲：基地钛钢装甲强化！', en: 'FORTIFY SHOVEL: HQ Titanium Armor!' },
  pow_nuke: { zh: '战术清场核弹：全屏冲击波引爆！', en: 'TACTICAL NUKE: Arena Shockwave!' },
  pow_chrono: { zh: '时空凝滞怀表：敌军全面冻结！', en: 'CHRONO STASIS: Hostiles Frozen!' },
  pow_aegis: { zh: '偏导能量护盾：车体无敌开启！', en: 'AEGIS SHIELD: Invulnerability!' },
  pow_star: { zh: '火力升星勋章：主炮阶级提升！', en: 'WEAPON STAR: Cannon Upgraded!' },
  pow_repair: { zh: '纳米装甲维修：车体与基地修复！', en: 'NANO REPAIR: Hull & HQ Restored!' },
  calloutBank: { zh: '几何跳弹暴击！', en: 'RICOCHET CRIT!' },
  calloutBossPart: { zh: '首领副炮塔击毁！', en: 'BOSS TURRET SHATTERED!' },
  calloutHqAlert: { zh: '警报：基地核心遭受攻击！', en: 'WARNING: HQ CORE UNDER ATTACK!' },
  count: { zh: '战功 {taken}/{total}', en: 'Score {taken}/{total}' },
  stage01: { zh: '01 · 峡谷前哨站', en: '01 · Canyon Outpost' },
  stage02: { zh: '02 · 双塔输油管', en: '02 · Twin Pipeline' },
  stage03: { zh: '03 · 折射回廊', en: '03 · Ricochet Alley' },
  stage04: { zh: '04 · 炼油厂火海', en: '04 · Refinery Inferno' },
  stage05: { zh: '05 · 霓虹船坞桥', en: '05 · Neon Canal Bridge' },
  stage06: { zh: '06 · 巨无霸重装编队', en: '06 · Juggernaut Vanguard' },
  stage07: { zh: '07 · 暗影潜行港', en: '07 · Stealth Dockyard' },
  stage08: { zh: '08 · 电磁熔炉走廊', en: '08 · Arc Furnace Locks' },
  stage09: { zh: '09 · 极寒漂移冰原', en: '09 · Cryo Drift Ring' },
  stage10: { zh: '10 · 黑曜石镜面阵', en: '10 · Obsidian Mirror Maze' },
  stage11: { zh: '11 · 铁血总攻防线', en: '11 · Ironclad Onslaught' },
  stage12: { zh: '12 · 终章：铁砧号陆地巡洋舰', en: '12 · Finale: Landcruiser Anvil' },
  trial01: { zh: '靶场 01 · 墙角单次折跃', en: 'Trial 01 · Corner Bank Shot' },
  trial02: { zh: '靶场 02 · Z字双跳链爆', en: 'Trial 02 · Zig-Zag Chain Blast' },
  trial03: { zh: '靶场 03 · 破砖开窗狙杀', en: 'Trial 03 · Breach & Ricochet' },
  versusArena: { zh: '钢铁角斗场 · 2P 对决', en: 'Iron Arena · 2P Duel' }
};

let current = 'zh';

export const getLanguage = () => current;

export function setLanguage(lang) {
  current = lang === 'en' ? 'en' : 'zh';
  return current;
}

export function t(key, values = {}) {
  const entry = WORDS[key];
  if (!entry) return key;
  const raw = entry[current] ?? entry.zh ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
