// Everything the game is made of, kept apart from how it behaves: the eight
// racers, the items, the speed classes, the driving numbers and every piece
// of text in both languages.

/** Driving numbers. One unit is one metre; speeds are metres per second. */
export const DRIVE = {
  radius: 1.3, // a kart is a circle this big for walls, other karts and items
  topSpeed: 38,
  reverseSpeed: 11,
  acceleration: 22,
  braking: 46,
  coasting: 8,
  turnRate: 2.15, // radians per second at full lock
  grip: 13, // how fast sideways slip dies away, per second
  driftGrip: 2.6,
  airGrip: 0.4,
  grassFactor: 0.48, // share of the top speed kept on grass
  boostBonus: 15, // extra top speed while boosting
  boostPush: 60, // acceleration while boosting
  gravity: 38,
  driftMinSpeed: 12,
  /** Seconds of drifting needed for a blue, orange and purple mini-turbo. */
  driftLevels: [0.9, 1.9, 3.0],
  /** Length and strength of each mini-turbo. */
  turboSeconds: [0.6, 0.95, 1.4],
  turboStrength: [0.7, 0.85, 1],
  chiliSeconds: 1.3,
  padSeconds: 1.0,
  bellSeconds: 7.5,
  bellBonus: 7,
  spinSeconds: 1.1,
  tumbleSeconds: 1.6,
  shrinkSeconds: 5,
  shrinkSpeed: 0.74,
  countdown: 3,
  // Coins: each one adds a little top speed, up to a full purse.
  coinLimit: 10,
  coinSpeed: 0.006,
  // Slipstream: seconds spent close behind another kart before the tow gives a boost.
  draftSeconds: 1.3,
  // Mud: share of the top speed kept, and how much grip is left.
  mudFactor: 0.58,
  mudGrip: 0.45,
  inkSeconds: 4.5,
  cloudSeconds: 3.2,
  cloudSpeed: 60,
  jadeSeconds: 25,
  gongRadius: 14,
};

/**
 * The racers. Stats run from 1 to 5: `speed` raises the top speed, `accel`
 * the pick-up, `handling` the turning and drift charge, and `weight` decides
 * who is pushed aside in a bump. `body` is the kart's paint, `trim` its
 * second colour and `seal` the character on the racer's badge.
 */
export const RACERS = [
  {
    id: 'lion',
    seal: '狮',
    name: { zh: '醒狮 · 阿福', en: 'Fu the Lion Dancer' },
    blurb: { zh: '锣鼓一响，样样均衡。', en: 'Drums roll and everything is in balance.' },
    body: 0xd8262c,
    trim: 0xf7c531,
    stats: { speed: 3, accel: 3, handling: 3, weight: 3 },
  },
  {
    id: 'panda',
    seal: '熊',
    name: { zh: '熊猫 · 团团', en: 'Tuan the Panda' },
    blurb: { zh: '看着慢吞吞，起步却不含糊。', en: 'Looks sleepy, leaves the line smartly.' },
    body: 0x4f9d3a,
    trim: 0xf4f1e6,
    stats: { speed: 3, accel: 4, handling: 3, weight: 2 },
  },
  {
    id: 'monkey',
    seal: '猴',
    name: { zh: '美猴王 · 小圣', en: 'Sheng the Monkey King' },
    blurb: { zh: '筋斗云般的过弯。', en: 'Corners like a somersault cloud.' },
    body: 0xf2a81d,
    trim: 0xc62828,
    stats: { speed: 2, accel: 4, handling: 5, weight: 2 },
  },
  {
    id: 'rabbit',
    seal: '兔',
    name: { zh: '玉兔 · 月月', en: 'Yue the Jade Rabbit' },
    blurb: { zh: '身轻如燕，一踩就走。', en: 'Light as a feather and gone in a blink.' },
    body: 0xb9a4e8,
    trim: 0xfdfdfd,
    stats: { speed: 2, accel: 5, handling: 4, weight: 1 },
  },
  {
    id: 'dragon',
    seal: '龙',
    name: { zh: '青龙 · 云起', en: 'Yun the Azure Dragon' },
    blurb: { zh: '起步沉稳，放开了谁也追不上。', en: 'Slow to wake, impossible to catch.' },
    body: 0x0f8f8a,
    trim: 0xf2c94c,
    stats: { speed: 5, accel: 1, handling: 2, weight: 5 },
  },
  {
    id: 'warrior',
    seal: '俑',
    name: { zh: '秦俑 · 老秦', en: 'Qin the Terracotta Warrior' },
    blurb: { zh: '千年陶土，撞谁谁让路。', en: 'Two thousand years of clay; others make way.' },
    body: 0x9a6a48,
    trim: 0x3d5a80,
    stats: { speed: 4, accel: 2, handling: 2, weight: 4 },
  },
  {
    id: 'opera',
    seal: '戏',
    name: { zh: '花脸 · 铁面', en: 'Tie the Opera Mask' },
    blurb: { zh: '一亮相，弯道就是舞台。', en: 'Strikes a pose and owns the corner.' },
    body: 0x1f3fa8,
    trim: 0xffffff,
    stats: { speed: 3, accel: 3, handling: 4, weight: 2 },
  },
  {
    id: 'tiger',
    seal: '虎',
    name: { zh: '虎头娃 · 妞妞', en: 'Niu in the Tiger Hat' },
    blurb: { zh: '戴上虎头帽，灵巧又机灵。', en: 'Tiger hat on, quick and nimble.' },
    body: 0xf07a1a,
    trim: 0xffe08a,
    stats: { speed: 2, accel: 4, handling: 4, weight: 1 },
  },
];

/** What a stat of 1 to 5 does to a driving number. */
const scale = (value, low, high) => low + ((high - low) * (value - 1)) / 4;
/** Driving numbers for one racer. */
export function racerTuning(racer) {
  const { speed, accel, handling, weight } = racer.stats;
  return {
    topSpeed: DRIVE.topSpeed * scale(speed, 0.93, 1.07),
    acceleration: DRIVE.acceleration * scale(accel, 0.8, 1.28),
    turnRate: DRIVE.turnRate * scale(handling, 0.88, 1.14),
    driftCharge: scale(handling, 0.92, 1.1),
    mass: scale(weight, 0.75, 1.4),
  };
}

/**
 * Items. `chances` is how likely each one is by race position, first place
 * first: leaders get things to defend with, the back of the field gets the
 * means to catch up.
 */
export const ITEMS = {
  chili: {
    effect: { zh: '立即加速', en: 'Instant boost' },
    icon: '🌶️',
    name: { zh: '辣椒', en: 'Chili' },
    chances: [30, 28, 24, 20, 16, 12, 8, 6],
  },
  chili3: {
    effect: { zh: '分三次加速', en: 'Three separate boosts' },
    icon: '🌶️',
    count: 3,
    name: { zh: '三连辣椒', en: 'Triple Chili' },
    chances: [0, 4, 8, 12, 16, 20, 22, 22],
  },
  firecracker: {
    effect: { zh: '在车后放爆竹', en: 'Drop a trap behind you' },
    icon: '🧨',
    name: { zh: '爆竹', en: 'Firecracker' },
    chances: [38, 26, 18, 12, 8, 4, 2, 0],
  },
  cuju: {
    effect: { zh: '向前踢反弹球', en: 'Kick a bouncing ball' },
    icon: '⚽',
    name: { zh: '蹴鞠', en: 'Cuju Ball' },
    chances: [32, 26, 20, 16, 12, 8, 6, 4],
  },
  kite: {
    effect: { zh: '追击前一名', en: 'Chase the next kart' },
    icon: '🪁',
    name: { zh: '纸鸢', en: 'Swallow Kite' },
    chances: [0, 14, 20, 20, 18, 16, 12, 10],
  },
  bell: {
    effect: { zh: '无敌加速', en: 'Invincible boost' },
    icon: '🔔',
    name: { zh: '金钟罩', en: 'Golden Bell' },
    chances: [0, 0, 4, 8, 12, 16, 20, 22],
  },
  thunder: {
    effect: { zh: '缩小对手', en: 'Shrink rivals' },
    icon: '🥁',
    name: { zh: '雷公鼓', en: 'Thunder Drum' },
    chances: [0, 0, 0, 2, 4, 8, 12, 16],
  },
  rocket: {
    effect: { zh: '轰击第一名', en: 'Strike the leader' },
    icon: '🚀',
    name: { zh: '窜天猴', en: 'Sky Rocket' },
    chances: [0, 2, 6, 10, 14, 16, 18, 20],
  },
  jade: {
    effect: { zh: '抵挡一次攻击', en: 'Block one hit' },
    icon: '💠',
    name: { zh: '护身玉', en: 'Jade Charm' },
    chances: [22, 16, 10, 8, 6, 4, 2, 2],
  },
  gong: {
    effect: { zh: '震开身边对手', en: 'Stun nearby karts' },
    icon: '🛎️',
    name: { zh: '铜锣', en: 'Bronze Gong' },
    chances: [6, 12, 14, 12, 10, 8, 6, 4],
  },
  ink: {
    effect: { zh: '遮挡前车视野', en: 'Blind rivals ahead' },
    icon: '🖌️',
    name: { zh: '墨汁', en: 'Ink Splash' },
    chances: [0, 6, 10, 12, 12, 12, 10, 8],
  },
  cloud: {
    effect: { zh: '腾云自动超车', en: 'Fly on autopilot' },
    icon: '☁️',
    name: { zh: '筋斗云', en: 'Somersault Cloud' },
    chances: [0, 0, 0, 2, 6, 10, 16, 20],
  },
};
export const ITEM_KEYS = Object.keys(ITEMS);

/**
 * Speed classes. `speed` scales every kart's top speed, `rivals` scales the
 * rivals on top of that, `skill` is how hard they corner and how often they
 * drift, and `catchUp` is how much they speed up or ease off to stay near
 * the player.
 */
export const CLASSES = [
  { id: 'stroll', name: { zh: '闲庭信步', en: 'Stroll' }, speed: 0.8, rivals: 0.81, skill: 0.55, catchUp: 0.08 },
  { id: 'gallop', name: { zh: '策马奔腾', en: 'Gallop' }, speed: 0.92, rivals: 0.89, skill: 0.75, catchUp: 0.12 },
  { id: 'gale', name: { zh: '追风逐电', en: 'Gale' }, speed: 1, rivals: 1, skill: 0.95, catchUp: 0.15 },
];
export const LAP_CHOICES = [1, 3, 5];

/** Text in both languages; `{name}` style slots are filled in by the page. */
export const TEXT = {
  zh: {
    title: '锦绣飞车',
    subtitle: '江南烟雨',
    tagline: '雨过长街，醒狮出发。',
    engineCredit: '白鹭引擎 7  /  EGRET ENGINE',
    start: '开始',
    pressStart: '点击或按回车',
    choose: '选择车手',
    klass: '级别',
    laps: '圈数',
    race: '出发！',
    back: '返回',
    speed: '极速',
    accel: '加速',
    handling: '操控',
    weight: '重量',
    lap: '圈',
    place: ['第一', '第二', '第三', '第四', '第五', '第六', '第七', '第八'],
    go: '出发！',
    finalLap: '最后一圈！',
    wrongWay: '方向反了',
    finish: '完赛！',
    results: '比赛结果',
    time: '用时',
    bestLap: '最快圈',
    again: '再来一局',
    menu: '回到标题',
    pause: '暂停',
    paused: '暂停',
    touchControls: { left: '左转', right: '右转', brake: '刹车与倒车', item: '使用道具', drift: '小跳与漂移' },
    resume: '继续',
    restart: '重新开始',
    quit: '退出比赛',
    you: '你',
    sound: '声音',
    on: '开',
    off: '关',
    quality: '画质',
    qualities: { high: '高', medium: '中', low: '低' },
    language: 'English',
    help: 'W/↑ 油门　S/↓ 刹车　A D/← → 转向　空格 小跳与漂移　E / 左 Shift 道具　C 回头看　Esc 暂停',
    tip: '向弯内转向，压过青金路标后回正，触发完美切弯。按住漂移蓄能，松开时喷射。',
    kmh: '公里/时',
    coins: '铜钱',
    driveHints: {
      keyboard: '转向 + 按住空格', touch: '转向 + 按住漂移', gamepad: '转向 + 按住 RB',
      keyboardItem: 'E / 左 Shift 使用', touchItem: '点右下道具', gamepadItem: 'LB / Y 使用',
      armed: '现在转向', speed: '加速到 44 公里/时', boosting: '加速中', remaining: '剩余推力',
    },
    driftBuild: '漂移蓄能',
    driftTiers: ['一档', '二档', '三档'],
    driftRelease: '松开漂移加速',
    popups: {
      apex: '完美切弯！',
      start: '弹射起步！',
      turbo: ['小喷！', '大喷！', '极限喷射！'],
      trick: '腾空特技！',
      draft: '尾流加速！',
      gate: '祥云助力！',
      overtake: '超越！',
      purse: '钱袋满了！',
      blocked: '玉佩挡下！',
      mud: '陷入泥潭',
    },
  },
  en: {
    title: 'Jinxiu Rally',
    subtitle: 'Misty Jiangnan',
    tagline: 'Race across stone bridges and through cloud gates. Charge in the turns, boost out.',
    engineCredit: 'EGRET ENGINE  7',
    start: 'Start',
    pressStart: 'Click or press Enter',
    choose: 'Choose your racer',
    klass: 'Class',
    laps: 'Laps',
    race: 'Race!',
    back: 'Back',
    speed: 'Speed',
    accel: 'Pick-up',
    handling: 'Handling',
    weight: 'Weight',
    lap: 'Lap',
    place: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
    go: 'GO!',
    finalLap: 'Final lap!',
    wrongWay: 'Wrong way',
    finish: 'Finish!',
    results: 'Results',
    time: 'Time',
    bestLap: 'Best lap',
    again: 'Race again',
    menu: 'Back to title',
    pause: 'Pause',
    paused: 'Paused',
    touchControls: { left: 'Steer left', right: 'Steer right', brake: 'Brake and reverse', item: 'Use item', drift: 'Hop and drift' },
    resume: 'Resume',
    restart: 'Restart',
    quit: 'Quit race',
    you: 'You',
    sound: 'Sound',
    on: 'On',
    off: 'Off',
    quality: 'Quality',
    qualities: { high: 'High', medium: 'Medium', low: 'Low' },
    language: '中文',
    help: 'W/↑ accelerate   S/↓ brake   A D/← → steer   Space hop and drift   E / Left Shift item   C look back   Esc pause',
    tip: 'Steer inside the jade markers, then straighten for a perfect exit. Hold drift to charge, release to boost.',
    kmh: 'km/h',
    coins: 'Coins',
    driveHints: {
      keyboard: 'Steer + hold Space', touch: 'Steer + hold drift', gamepad: 'Steer + hold RB',
      keyboardItem: 'E / Left Shift', touchItem: 'Tap item below', gamepadItem: 'LB / Y',
      armed: 'Steer now', speed: 'Reach 44 km/h', boosting: 'Boost', remaining: 'Time left',
    },
    driftBuild: 'Charging drift',
    driftTiers: ['Tier 1', 'Tier 2', 'Tier 3'],
    driftRelease: 'Release drift to boost',
    popups: {
      apex: 'Perfect apex!',
      start: 'Rocket start!',
      turbo: ['Mini-turbo!', 'Super turbo!', 'Ultra turbo!'],
      trick: 'Air trick!',
      draft: 'Slipstream!',
      gate: 'Cloud gate!',
      overtake: 'Overtake!',
      purse: 'Purse full!',
      blocked: 'Jade blocked it!',
      mud: 'Stuck in the mud',
    },
  },
};
