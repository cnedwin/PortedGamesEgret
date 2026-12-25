// 中英双语词表：界面上所有文字统一通过 t(key, vars) 读取，零硬编码单语字符串。
// Bilingual word table (Simplified Chinese & English) for every screen, hero, tactical mod, boss alert, and HUD label.

export const WORDS = {
  title: { zh: '天穹轰炸：奥术铁砧', en: 'Skyforge Blitz' },
  logo: { zh: '天穹轰炸', en: 'SKYFORGE BLITZ' },
  edition: { zh: '奥 术 铁 砧', en: 'ARCANE ANVIL' },
  docTitle: { zh: '天穹轰炸：奥术铁砧 · Skyforge Blitz', en: 'Skyforge Blitz' },
  subtitle: { zh: '欧美潮玩 2.5D 立体破坏弹道对战 · 白鹭 7.5.0', en: '2.5D Stylized Destructible Artillery · Egret 7.5.0' },
  stage: { zh: '天穹轰炸：奥术铁砧', en: 'Skyforge Blitz' },

  // 主菜单与导航
  modeCampaign: { zh: '浮空远征战役', en: 'Sky Campaign' },
  modeCampaignSub: { zh: '穿越六座浮岛，迎战机械巨龙', en: '6 Stages · Boss Finale' },
  modeBoss: { zh: '巨兽首领突袭', en: 'Colossal Boss Raid' },
  modeBossSub: { zh: '讨伐熔炉机械巨龙', en: 'Slay the Mecha-Drake' },
  modeSkirmish: { zh: '战术对决', en: 'Tactical AI Duel' },
  modeSkirmishSub: { zh: '1v1 / 2v2 · 三档 AI', en: '1v1 / 2v2 · 3 AI Tiers' },
  modeHotseat: { zh: '双人同屏', en: '2P Pass & Play' },
  modeHotseatSub: { zh: '好友同机轮流轰炸', en: 'Local Same-Screen Duel' },
  modeRange: { zh: '神射靶场', en: 'Trick-Shot Range' },
  modeRangeSub: { zh: '高抛算风精准试炼', en: 'High-Arc Wind Trials' },
  settings: { zh: '设置', en: 'Settings' },
  language: { zh: 'English', en: '中文' },
  languageName: { zh: '切换到英文', en: 'Switch to Chinese' },
  back: { zh: '返回', en: 'Back' },
  close: { zh: '完成', en: 'Done' },
  deploy: { zh: '立即出击', en: 'Launch Battle' },
  again: { zh: '再战一局', en: 'Battle Again' },
  nextStage: { zh: '下一关', en: 'Next Stage' },
  toTitle: { zh: '返回主城', en: 'Main Menu' },

  // 生涯统计与存档提示
  careerStats: {
    zh: '★ {stars}/18    讨龙 {boss}    胜场 {wins}    坠渊击杀 {pitfalls}',
    en: '★ {stars}/18    Boss {boss}    Wins {wins}    Pitfalls {pitfalls}'
  },
  saveRefused: {
    zh: '浏览器未允许写入本地存储（如隐私模式），本次进度仅在当前页面有效。',
    en: 'Browser storage was refused (e.g. private window); progress lasts for this session only.'
  },
  saveReset: {
    zh: '检测到损坏的旧存档，已安全备份并重置为初始军械库。',
    en: 'Unreadable save detected; set aside safely and reset to a fresh profile.'
  },

  // 设置项
  sound: { zh: '战斗音效', en: 'Sound Effects' },
  music: { zh: '背景战歌', en: 'Battle Music' },
  reducedMotion: { zh: '减弱震屏与扭曲特效', en: 'Reduce Motion & Distortion' },
  aimHint: {
    zh: '按住蓄力，松开发射。也可以在战场上反向拖拽瞄准。',
    en: 'Hold to charge, release to fire, or drag back to aim.'
  },

  // 战前整备
  pickSecondHero: { zh: '2P 出战英雄', en: '2P Hero' },
  pickCaptain: { zh: '主炮手', en: 'Captain' },
  pickPartner: { zh: '搭档', en: 'Wingmate' },
  pickHero: { zh: '出战英雄', en: 'Select Hero' },
  pickArena: { zh: '立体战场', en: 'Battle Arena' },
  pickAi: { zh: 'AI 战术智商', en: 'AI Intelligence' },
  pickTeamSize: { zh: '编队规模', en: 'Squad Size' },
  pickStage: { zh: '战役章节', en: 'Campaign Stage' },
  pickTrial: { zh: '特训科目', en: 'Training Trial' },
  ai_rookie: { zh: '新兵', en: 'Rookie' },
  ai_veteran: { zh: '精英', en: 'Veteran' },
  ai_grandmaster: { zh: '宗师', en: 'Grandmaster' },
  team_1v1: { zh: '1v1 单挑', en: '1v1 Duel' },
  team_2v2: { zh: '2v2 团战', en: '2v2 Squad' },

  // 四大潮玩英雄
  hero_buck_short: { zh: '巴克', en: 'Buck' },
  hero_vex_short: { zh: '薇拉', en: 'Vex' },
  hero_fizz_short: { zh: '菲兹', en: 'Fizz' },
  hero_rex_short: { zh: '雷克斯', en: 'Rex' },
  hero_buck: { zh: '巴克 · 爆破矮人', en: 'Boomer Buck' },
  hero_buck_desc: { zh: '大半径挖坑蒸汽重炮 · 必杀：五弹集束核爆', en: 'Wide Crater Mortar · POW: 5-Way Cluster Nuke' },
  hero_vex: { zh: '薇拉 · 电浆狙击', en: 'Volt Vex' },
  hero_vex_desc: { zh: '低风阻高速磁轨炮 · 必杀：天基轨道雷击', en: 'Low-Wind Railgun · POW: Orbital Plasma Lance' },
  hero_fizz: { zh: '菲兹 · 冰霜怪杰', en: 'Frost Fizz' },
  hero_fizz_desc: { zh: '冰封减速化学榴弹 · 必杀：极寒零度风暴', en: 'Cryo-Chill Launcher · POW: Absolute Zero Storm' },
  hero_rex: { zh: '雷克斯 · 链锯狂猎', en: 'Sawbones Rex' },
  hero_rex_desc: { zh: '高抛滞空增伤飞轮 · 必杀：奇点引力黑洞', en: 'High-Arc Bonus Saw · POW: Gravity Singularity' },

  // 战场与关卡
  arena_skyship_dock: { zh: '齿轮飞艇船坞', en: 'Skyship Gear Dock' },
  arena_tempest_crystals: { zh: '雷暴水晶石拱岛', en: 'Tempest Crystal Arch' },
  arena_molten_anvil: { zh: '熔火铁砧黑曜台', en: 'Molten Anvil Forge' },
  arena_drake_citadel: { zh: '终焉巨龙熔炉塔', en: 'Mecha-Drake Citadel' },

  stage_1: { zh: '第1关：飞艇船坞遭遇', en: 'S1: Dockside Clash' },
  stage_2: { zh: '第2关：双塔火药交叉', en: 'S2: Twin-Deck Kegs' },
  stage_3: { zh: '第3关：水晶石拱高抛', en: 'S3: Crystal Arch Toss' },
  stage_4: { zh: '第4关：狂风悬崖埋人', en: 'S4: Gale Cliff Pitfall' },
  stage_5: { zh: '第5关：黑曜铁砧前卫', en: 'S5: Obsidian Vanguard' },
  stage_6: { zh: '终章：熔炉机械巨龙', en: 'S6: Mecha-Drake Boss' },

  trial_1: { zh: '试炼一：逆风高抛绕柱', en: 'T1: Headwind High-Arc' },
  trial_2: { zh: '试炼二：三叉火药连爆', en: 'T2: Trident Keg Chain' },
  trial_3: { zh: '试炼三：跃迁飞梭夺高', en: 'T3: Blink-Jet Sky Snipe' },

  tactic_precisionHits: { zh: '神射手 · 单发直击敌人', en: 'Sharpshooter · Land a direct single shot' },
  tactic_kegHits: { zh: '借火 · 引爆火药桶炸伤敌人', en: 'Fuse · Hurt an enemy with a keg blast' },
  tactic_highArcHits: { zh: '穿云 · 仰角 60° 以上单发直击', en: 'Skyfall · Land a direct single shot at 60°+' },
  tactic_pitfallKos: { zh: '断崖 · 让敌人坠入深渊', en: 'Landslide · Send a foe over the edge' },
  tactic_relayHits: { zh: '接力 · 单发直击后搭档必杀命中', en: 'Relay · Direct single, then land the ally POW' },
  tactic_turretsBroken: { zh: '拆龙 · 击毁巨龙背部重炮', en: 'Disarm · Shatter the dorsal turrets' },
  badgeProgress: { zh: '主炮勋章 {won}/24', en: 'Captain badges {won}/24' },
  badgeRule: { zh: '每名主炮手达成战术并取胜，各得一枚勋章', en: 'Each captain earns a badge for this feat and a win' },
  badgeNew: { zh: '新勋章', en: 'New badge' },
  badgeWon: { zh: '已达成', en: 'Achieved' },
  badgeTry: { zh: '再挑战', en: 'Try for' },
  bestRun: { zh: '最佳 {shots} 轮 · {team}', en: 'Best · {shots} salvos · {team}' },
  bestNew: { zh: '新纪录', en: 'New best' },
  noBest: { zh: '首次获胜将记录出击轮数', en: 'Win to set a salvo record' },
  partnerHint: { zh: '单发直击，让搭档立即满怒。过载也能触发', en: 'A direct single shot fills ally POW. Overcharge counts too' },
  selectCrew: { zh: '换阵容', en: 'Crew' },
  aimSingle: { zh: '单发直击 → 搭档满怒', en: 'Direct hit → ally POW' },
  aimSolo: { zh: '单发直击 → 满怒', en: 'Direct hit → POW' },
  aimSweep: { zh: '扇形扫射 · 分波掘地', en: 'Fan sweep · dig wide' },
  aimBurst: { zh: '连发 · 集中破甲', en: 'Burst · focus fire' },
  aimFan: { zh: '三叉戟 · 横向破地', en: 'Trident · fan out' },
  aimBlink: { zh: '跃迁 · 落地瞬移', en: 'Blink · warp on impact' },
  aimPow: { zh: '必杀已装填', en: 'POW armed' },
  powReady: { zh: '怒气已满 · 点击必杀', en: 'POW ready · tap to arm' },
  aimRelay: { zh: '精准直击！{hero} 已满怒', en: 'Direct hit! {hero} POW ready' },
  aimLocked: { zh: '轻触开火', en: 'TAP TO FIRE' },
  aimSlide: { zh: '滑动力度条定力', en: 'Slide to set power' },
  aimKeys: { zh: '[ / ] 调力度 · Enter 发射', en: '[ / ] Power · Enter fires' },
  aimHold: { zh: '长按重新蓄力', en: 'Hold to recharge' },
  aimWait: { zh: '等待回合', en: 'WAIT' },
  aimFiring: { zh: '弹道追踪', en: 'IN FLIGHT' },
  aimCooldown: { zh: '冷却 {n}', en: 'CD {n}' },
  aimGoal: { zh: '达成 · {name}', en: 'Done · {name}' },
  aimInfo: { zh: '体力 {sta}   怒气 {rage}%', en: 'STA {sta}   POW {rage}%' },
  directSummary: { zh: '精准直击 {hits} 次 · 接力必杀命中 {relay} 次', en: 'Direct singles {hits} · Relay POW hits {relay}' },
  turretStatus: { zh: '背炮 {hp}  ·  击碎可削减弹幕', en: 'Turrets {hp} · Shatter to cut barrage' },
  breathStatus: { zh: '炉心暴露 · 再打 {hp} 伤害打断吐息', en: 'Core exposed · {hp} more to interrupt breath' },

  // 战斗 HUD
  windCalm: { zh: '无风 0.0', en: 'CALM 0.0' },
  windLeft: { zh: '◀ 逆风 {val}', en: '◀ WIND {val}' },
  windRight: { zh: '顺风 {val} ▶', en: 'WIND {val} ▶' },
  windTailLeft: { zh: '◀ 顺风 {val}', en: '◀ WIND {val}' },
  windHeadRight: { zh: '逆风 {val} ▶', en: 'WIND {val} ▶' },
  turnOrder: { zh: '行动序', en: 'CT Queue' },
  yourTurn: { zh: '你的回合 · {hero}', en: 'YOUR TURN · {hero}' },
  p1Turn: { zh: '1P 回合 · {hero}', en: 'P1 TURN · {hero}' },
  p2Turn: { zh: '2P 回合 · {hero}', en: 'P2 TURN · {hero}' },
  aiTurn: { zh: '敌方推演弹道中…', en: 'Enemy Calculating Trajectory…' },
  bossTurn: { zh: '机械熔岩龙轰击中！', en: 'Mecha-Drake Barrage!' },
  angleReadout: { zh: '仰角 {deg}°', en: 'ANGLE {deg}°' },
  powerReadout: { zh: '力度 {pow}%', en: 'POWER {pow}%' },
  lastPowerHint: { zh: '上次 {pow}%', en: 'LAST {pow}%' },
  staminaReadout: { zh: '体力 {cur}/{max}', en: 'STA {cur}/{max}' },
  rageReadout: { zh: '怒气 {cur}%', en: 'POW {cur}%' },
  shotsLeft: { zh: '剩余弹药 {left}/{max}', en: 'SHOTS {left}/{max}' },
  touchFire: { zh: '按住蓄力', en: 'HOLD TO FIRE' },
  holdFire: { zh: '按住蓄力开火 (Space)', en: 'HOLD TO FIRE (Space)' },
  powerRise: { zh: '蓄满后保持', en: 'Stops at full power' },
  powerFull: { zh: '满力已稳住', en: 'Full power held' },
  releaseFire: { zh: '松手发射！', en: 'RELEASE TO FIRE!' },
  trackFire: { zh: '发射', en: 'Fire' },
  trackPass: { zh: '跳过', en: 'Pass' },
  skipTurn: { zh: '跳过回合', en: 'Pass Turn' },
  pauseExit: { zh: '撤退', en: 'Retreat' },
  zoomReset: { zh: '复位镜头', en: 'Reset View' },
  controlsHint: {
    zh: 'A/D 爬坡走位 · W/S 调仰角 · 按住 Space 蓄力发射 · 或直接拖拽英雄反向拉弓瞄准 · 滚轮缩放',
    en: 'A/D Move · W/S Angle · Hold Space Power & Fire · Or Drag Slingshot on Screen · Wheel Zoom'
  },

  // 战术道具名
  mod_plus1: { zh: '连发+1', en: 'Volley +1' },
  mod_plus2: { zh: '连发+2', en: 'Volley +2' },
  mod_trident: { zh: '三叉戟', en: 'Trident ×3' },
  mod_overcharge: { zh: '过载+50%', en: 'Overcharge' },
  mod_blink: { zh: '跃迁飞梭', en: 'Blink-Jet' },
  mod_shield: { zh: '相位盾', en: 'Shield' },
  mod_heal: { zh: '急救包', en: 'Medkit' },
  mod_pow: { zh: '怒气必杀', en: 'POW ULT' },

  // Boss 血条与机制预警
  bossName: { zh: '熔炉机械巨龙 · 伊格尼斯-09', en: 'Ignis-09 · Colossal Mecha-Drake' },
  bossTurretsIntact: { zh: '背部四联火炮：运转中（可击毁削弱）', en: 'Dorsal Turrets: Active (Breakable)' },
  bossTurretsBroken: { zh: '背部四联火炮：已击碎瘫痪！', en: 'Dorsal Turrets: SHATTERED!' },
  bossAlertBreath: {
    zh: '⚠ 巨龙胸腔熔炉敞开蓄力！高抛轰击胸口弱点可破招打断吐息！',
    en: '⚠ Furnace Core Exposed! Hit the chest weak point to stagger breath!'
  },
  bossStaggeredMsg: { zh: '★ 弱点破招！机械巨龙熔炉过载眩晕！', en: '★ WEAK-POINT STAGGER! Dragon Stunned!' },
  bossPartBrokenMsg: { zh: '★ 背部重炮阵列粉碎！附加 460 破甲重创！', en: '★ DORSAL TURRETS SHATTERED! +460 Bonus DMG!' },

  // 战斗飘字与热座提示
  critTag: { zh: '暴击!', en: 'CRIT!' },
  weakTag: { zh: '熔炉弱点!', en: 'WEAK POINT!' },
  highArcTag: { zh: '高抛增幅 +{pct}%', en: 'HIGH-ARC +{pct}%' },
  pitfallTag: { zh: '挖坑坠渊秒杀!', en: 'PITFALL K.O.!' },
  hotseatReady: { zh: '请交给 {player} 操作（点击任意处继续）', en: 'Hand controls to {player} (Tap to Ready)' },

  // 结算面板
  victoryTitle: { zh: '凯旋大捷！', en: 'VICTORY!' },
  defeatTitle: { zh: '防线失守', en: 'DEFEAT' },
  drawTitle: { zh: '同归于尽', en: 'DRAW' },
  resultSummary: {
    zh: '伤害 {dmg} · 发射 {shots} 轮 · 命中 {hits} 次 · 坠渊 {pitfalls} · 回合 {turns}',
    en: 'Damage {dmg} · Salvos {shots} · Hits {hits} · Ring-outs {pitfalls} · Turns {turns}'
  },
  starsEarned: { zh: '战术评级：{stars}', en: 'Tactical Rating: {stars}' }
};

let language = 'zh';
export const setLanguage = (next) => (language = /^en\b/i.test(next) ? 'en' : 'zh');
export const getLanguage = () => language;

export function t(key, values = {}) {
  const entry = WORDS[key];
  if (!entry) throw new Error(`Missing word key: ${key}`);
  return entry[language].replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}
