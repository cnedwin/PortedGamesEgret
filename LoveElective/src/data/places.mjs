// Campus locations: where they sit on the map (and how far above that point
// their label floats), which painted scene they use,
// when they are open and what can be done there. Text is [中文, English].

/** The four parts of a day and the light each one uses. */
export const SLOTS_OF_DAY = [
  { name: ['上午', 'Morning'], light: 'day' },
  { name: ['下午', 'Afternoon'], light: 'day' },
  { name: ['傍晚', 'Evening'], light: 'dusk' },
  { name: ['夜晚', 'Night'], light: 'night' },
];

export const DAYS_IN_TERM = 30;
export const WEEKDAYS = [
  ['週一', 'Mon'],
  ['週二', 'Tue'],
  ['週三', 'Wed'],
  ['週四', 'Thu'],
  ['週五', 'Fri'],
  ['週六', 'Sat'],
  ['週日', 'Sun'],
];

/**
 * Activities. `gain` raises stats, `energy` is spent (negative) or restored,
 * `pay` earns money scaled by a stat, `cost` is paid up front.
 * `special` opens a screen instead of spending the time slot.
 */
export const PLACES = {
  gate: {
    name: ['校門 · 櫻花道', 'Main Gate'],
    scene: 'gate',
    map: [640, 668],
    pin: 96,
    night: true,
    acts: [
      { id: 'board', name: ['看看公布欄', 'Read the notice board'], special: 'quests' },
      { id: 'flyers', name: ['打工發傳單', 'Hand out flyers'], energy: -18, pay: [50, 'fitness', 0.5], gain: { fitness: 1 }, work: true },
    ],
  },
  classroom: {
    name: ['教學大樓', 'Lecture Hall'],
    scene: 'classroom',
    map: [330, 440],
    pin: 150,
    night: false,
    acts: [{ id:'electives', name:['選修課 · 我的課表','Electives'], special:'electives' },
      { id: 'lecture', name: ['專心上課', 'Attend a lecture'], energy: -15, gain: { intellect: 2, eq: 1 } }],
  },
  library: {
    name: ['圖書館', 'Library'],
    scene: 'library',
    map: [520, 300],
    pin: 126,
    night: false,
    acts: [{ id: 'study', name: ['自習', 'Study'], energy: -18, gain: { intellect: 3 } }],
  },
  field: {
    name: ['操場', 'Sports Field'],
    scene: 'field',
    map: [960, 440],
    pin: 96,
    night: false,
    acts: [{ id: 'train', name: ['跑步練體能', 'Run laps'], energy: -22, gain: { fitness: 3 } }],
  },
  artroom: {
    name: ['美術教室', 'Art Room'],
    scene: 'artroom',
    map: [180, 590],
    pin: 118,
    night: false,
    acts: [{ id: 'sketch', name: ['練習素描', 'Practise sketching'], energy: -15, gain: { art: 3 } }],
  },
  musicroom: {
    name: ['音樂教室', 'Music Room'],
    scene: 'musicroom',
    map: [430, 600],
    pin: 110,
    night: false,
    acts: [{ id: 'sing', name: ['練唱', 'Vocal practice'], energy: -15, gain: { art: 2, charm: 2 } }],
  },
  lab: {
    name: ['電腦教室', 'Computer Lab'],
    scene: 'lab',
    map: [840, 600],
    pin: 128,
    night: true,
    acts: [
      { id: 'code', name: ['接案寫程式', 'Take a small coding job'], energy: -20, pay: [40, 'intellect', 1.2], gain: { intellect: 2 }, work: true },
    ],
  },
  cafe: {
    name: ['咖啡店', 'Café'],
    scene: 'cafe',
    map: [1090, 590],
    pin: 108,
    night: true,
    acts: [
      { id: 'barista', name: ['咖啡店打工', 'Work a café shift'], energy: -20, pay: [60, 'charm', 1], gain: { eq: 1, charm: 1 }, work: true },
      { id: 'coffee', name: ['點杯咖啡', 'Order a coffee'], cost: 18, energy: 20, free: true },
    ],
  },
  rooftop: {
    name: ['頂樓天文台', 'Rooftop Observatory'],
    scene: 'rooftop',
    map: [790, 310],
    pin: 214,
    night: true,
    acts: [{ id: 'gaze', name: ['吹風放空', 'Watch the sky'], energy: 6, gain: { eq: 3 } }],
  },
  street: {
    name: ['商店街', 'Shopping Street'],
    scene: 'street',
    map: [1090, 300],
    pin: 104,
    night: true,
    acts: [
      { id: 'boutique', name: ['花漾衣櫥 · 服飾', 'Bloom Boutique: clothes'], special: 'shop:boutique' },
      { id: 'giftshop', name: ['禮物小舖 · 送禮', 'The Gift Nook: presents'], special: 'shop:giftshop' },
      { id: 'mart', name: ['便利商店 · 補給', 'Corner Mart: supplies'], special: 'shop:mart' },
      { id: 'salon', name: ['髮廊 · 換髮型', 'Hair Studio: hairstyles'], special: 'shop:salon' },
    ],
  },
  dorm: {
    name: ['宿舍', 'Dormitory'],
    scene: 'dorm',
    map: [170, 310],
    pin: 148,
    night: true,
    acts: [
      { id: 'wardrobe', name: ['打開衣櫥', 'Open the wardrobe'], special: 'wardrobe' },
      { id: 'nap', name: ['補個眠', 'Take a nap'], energy: 40 },
      { id: 'sleep', name: ['睡到明天', 'Sleep until morning'], special: 'sleep' },
    ],
  },
};

export const PLACE_IDS = Object.keys(PLACES);

/** Places a couple can go on a date, with what the outing costs. */
export const DATE_SPOTS = [
  { id: 'cafe', name: ['一起喝咖啡', 'Coffee together'], cost: 50 },
  { id: 'street', name: ['逛商店街', 'Stroll the shops'], cost: 80 },
  { id: 'gate', name: ['櫻花道散步', 'Walk under the cherry trees'], cost: 0 },
  { id: 'rooftop', name: ['頂樓看風景', 'Rooftop view'], cost: 0 },
];
