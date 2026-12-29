const zh = {
  ports: ['泉州', '马六甲', '长崎', '会安'],
  goods: ['青瓷', '香料', '铜锭', '靛布'],
  wonders: ['双影灯塔', '玳瑁浅台', '回声石拱', '夜光水道'],
  names: ['沈砚', '阿玛妮', '伊内丝', '拉维', '韩素允', '娜蕾', '萨米尔', '凛'],
  bio: [
    '闽南刻版师 · 我爹刻的潮表，绝不会把灯线画反。',
    '斯瓦希里领港人 · 昨夜救人的渔船，账上为何没有名字？',
    '伊比利亚炮手 · 留下敌船，我要核对炮模上的缺口。',
    '古吉拉特行商 · 失踪的救生粮，竟写在这张瓷器提单里。',
    '朝鲜半岛船匠 · 船底连一道礁痕都没有，去看水线以上。',
    '大洋洲航海学徒 · 祖母准我教给你们这两颗归航星。',
    '阿拉伯海医师 · 我需要一间干燥的舱，好安置伤员。',
    '濑户内帆匠 · 这道暗缝，是我师妹的手艺。',
  ],
  jobs: [
    '瞭望 · 射程 +4',
    '领航 · 舵效 +20%',
    '炮术 · 装填耗时 −22%',
    '议价 · 售价 +3',
    '抢修 · 每秒修复 0.52',
    '瞭望 · 射程 +4',
    '救治 · 耐久 +12',
    '领航 · 舵效 +20%',
  ],
  ships: ['单桅快艇', '双桅帆船', '福禄特货船', '加里恩帆船', '西班牙重帆舰', '龟船', '远洋宝船'],
  mods: ['裁风帆', '重炮位', '瞭望台', '护甲带', '货舱', '海图室', '泵舱', '医务室'],
  effects: ['航速 +12%', '解锁重炮', '射程 +6', '耐久 +34', '货位 +2', '炮角 +8°', '每秒修复 0.42', '耐久 +16'],
  bonuses: ['航速', '齐射', '射程', '耐久', '货位', '炮角', '秒修', '耐久'],
  paths: ['通商', '探险', '护航'],
  ammo: ['火炮弹', '链弹', '霰弹', '重炮'],
  events: [
    '苏醒的木匠说，岩壁下还困着一条小艇。',
    '潮水退去，滩地上露出一只挂着红布的药箱。',
    '一座私铸炮坊，竟在赶制救援船的信号炮。',
    '星图只剩半张。背面写着受托人的名字。',
    '风里飘来两长一短的哨声。是帆匠的暗号。',
    '有人把印版藏在一只破木桶的夹层里。',
    '航标下系着一条绳，另一头在倒扣的船下。',
    '港务官要烧掉一册多收了两成税的账。',
  ],
  actions: ['放艇救人', '护送医师', '留下炮模', '交还星图', '吹哨应答', '拓下刻痕', '潜水救援', '护送证人'],
  story: [
    '泉州湾外两灯同白，爹的潮表画错了吗？',
    '救船灯本该是红的，灯罩去了哪里？',
    '铜锁完好。是谁领走了钥匙？',
    '拖船费又进了谁的口袋？回泉州对账。',
    '双灯重新点亮。去把没走过的海路画完。',
  ],
};
const en = {
  ports: ['Quanzhou', 'Melaka', 'Nagasaki', 'Hội An'],
  goods: ['Celadon', 'Spices', 'Copper bars', 'Indigo cloth'],
  wonders: ['Twin Lights', 'Turtle Shelf', 'Echo Arch', 'Glow Channel'],
  names: ['Shen Yan', 'Amani', 'Inés', 'Ravi', 'Han Soyun', 'Nale', 'Samir', 'Rin'],
  bio: [
    'A Fujian engraver. My father never reversed the beacons.',
    'A Swahili pilot. Where are the rescuers’ names?',
    'An Iberian gunner. Spare the ship. I need its mould.',
    'A Gujarati broker. Rations on a porcelain invoice?',
    'A Korean shipwright. Look above the waterline.',
    'An Oceanian apprentice. I can share two stars.',
    'An Arabian Sea physician. Keep the wounded dry.',
    'A Seto sailmaker. I know this stitch. We trained together.',
  ],
  jobs: [
    'Spotter · range +4',
    'Pilot · helm +20%',
    'Gunner · reload −22%',
    'Broker · sales +3',
    'Shipwright · repair 0.52/s',
    'Spotter · range +4',
    'Doctor · hull +12',
    'Pilot · helm +20%',
  ],
  ships: ['Sloop', 'Brig', 'Fluyt', 'Galleon', 'Spanish galleon', 'Turtle ship', 'Treasure ship'],
  mods: ['Racing sail', 'Heavy guns', 'Crow’s nest', 'Plating', 'Hold', 'Chartroom', 'Bilge pump', 'Infirmary'],
  effects: ['Speed +12%', 'Heavy round', 'Range +6', 'Hull +34', 'Cargo +2', 'Arc +8°', 'Repair 0.42/s', 'Hull +16'],
  bonuses: ['Speed', 'Volley', 'Range', 'Hull', 'Cargo', 'Arc', 'Repair/s', 'Hull'],
  paths: ['Trade', 'Explore', 'Escort'],
  ammo: ['Solid', 'Chain', 'Grape', 'Heavy'],
  events: [
    'A carpenter spots a boat trapped under the cliff.',
    'The tide exposes the doctor’s missing medicine chest.',
    'The foundry casts signal guns for a rescue vessel.',
    'A name is written behind the torn star chart.',
    'Two long whistles and a short one. A sailmaker’s call.',
    'A printing block was hidden in a broken barrel.',
    'A line runs from the buoy to a capsized tender.',
    'A clerk wants to burn the ledger of illegal taxes.',
  ],
  actions: [
    'Send a boat',
    'Escort him',
    'Save the mould',
    'Return it',
    'Whistle back',
    'Take a rubbing',
    'Dive in',
    'Help the witness',
  ],
  story: [
    'Two white lamps off Quanzhou. Was Father wrong?',
    'The rescue light was red. Where is the hood?',
    'The lock is intact. Who had the key?',
    'Who pocketed the towing fees? Ask in Quanzhou.',
    'Both lights are burning. Chart the remaining coasts.',
  ],
};
import { culture } from './sim/cultures.mjs';
for (const [w, lang] of [
  [zh, 'zh'],
  [en, 'en'],
])
  for (let i = 4; i < 28; i++) {
    const t = culture(i, lang);
    w.ports.push(t.port);
    w.goods.push(t.goods);
    w.wonders.push(t.wonder);
    w.names.push(t.name);
  }
export function words(lang) {
  return lang === 'zh' ? zh : en;
}
