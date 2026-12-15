// Everything that can be owned: clothes and accessories (painted by
// src/art/garments.mjs under the same ids), hairstyles, gifts and consumables.
// Text is written as [中文, English].

/** Style tags an outfit can score in. */
export const STYLES = {
  fresh: ['清爽', 'Fresh'],
  preppy: ['學院', 'Preppy'],
  sporty: ['運動', 'Sporty'],
  street: ['街頭', 'Street'],
  artsy: ['文藝', 'Artsy'],
  elegant: ['優雅', 'Elegant'],
  cute: ['可愛', 'Cute'],
  cool: ['酷感', 'Cool'],
};

export const SLOTS = {
  hair: ['髮型', 'Hair'],
  top: ['上衣', 'Top'],
  bottom: ['下身', 'Bottom'],
  dress: ['洋裝', 'Dress'],
  outer: ['外套', 'Outerwear'],
  shoes: ['鞋子', 'Shoes'],
  legs: ['襪子', 'Legwear'],
  acc: ['飾品', 'Accessories'],
};

/**
 * Clothes. `only: 'f'` pieces cannot be worn by the hero; he buys them as
 * presents, and the heroine who receives one can then be dressed in it.
 * Accessories have a `zone`; only one accessory is worn per zone.
 */
// Each collection pairs a chest print and short cape with matching metalwork.
// Catalogue order is stable so an older save keeps the same item identities.
export const CAPSULES = {
  sakura: ['花見', 'Sakura', 'cute', 'fresh', '#933d63', '#ffd0b8', 'tee'],
  moon: ['月航', 'Luna', 'elegant', 'artsy', '#223462', '#eed396', 'shirt'],
  fox: ['稻荷', 'Fox', 'street', 'cool', '#bd3f2a', '#ffe8bd', 'hoodie'],
  whale: ['鯨落', 'Whale', 'fresh', 'sporty', '#136582', '#acebec', 'jersey'],
  keys: ['夜曲', 'Nocturne', 'artsy', 'elegant', '#462b59', '#ebb7cd', 'shirt'],
  iris: ['鳶尾', 'Iris', 'preppy', 'elegant', '#55499d', '#ffe18e', 'tee'],
  cat: ['貓街', 'Tabby', 'cute', 'street', '#342c44', '#efadd3', 'hoodie'],
  wings: ['逐風', 'Wings', 'sporty', 'preppy', '#21564d', '#f3e4a6', 'jersey'],
};
const collection = {};
for (const [motif, [zh, en, lead, accent, , , shirt]] of Object.entries(CAPSULES)) {
  const add = (cut, title, english, zone, price, charm, only, base) => {
    collection[motif + '-' + cut] = {
      series: [zh, en], motif, cut, name: [zh + title, en + ' ' + english],
      ...(zone ? { slot: 'acc', zone } : { slot: cut, base }),
      price, charm, styles: { [lead]: charm > 1 ? 2 : 1, [accent]: 1 }, ...(only && { only }),
    };
  };
  add('top', { tee: '印花短袖', shirt: '刺繡襯衫', hoodie: '連帽衫', jersey: '球衣' }[shirt],
    { tee: 'Print Tee', shirt: 'Club Shirt', hoodie: 'Hoodie', jersey: 'Jersey' }[shirt], null, 180, 3, null, shirt);
  add('outer', '緞邊短披肩', 'Capelet', null, 260, 4, 'f', 'cardigan');
  add('clip', '流蘇髮簪', 'Tassel Pin', 'hair', 85, 1, 'f');
  add('frames', '光學鏡框', 'Frames', 'face', 125, 2);
  add('ribbon', '緞帶髮飾', 'Hair Bow', 'head', 110, 2, 'f');
  add('chain', '雙層項鍊', 'Pendant', 'neck', 160, 2, 'f');
  add('tie', '提花領帶', 'Necktie', 'neck', 120, 2);
  add('wrap', '斜紋領巾', 'Kerchief', 'wrap', 150, 2);
  add('pouch', '斜背小包', 'Satchel', 'bag', 205, 2);
  add('rosette', '授章胸針', 'Corsage', 'neck', 95, 1, 'f');
}

export const CLOTHES = {
  shirt: { name: ['白襯衫', 'White Shirt'], slot: 'top', price: 0, charm: 2, styles: { preppy: 2, fresh: 1, elegant: 1 } },
  tee: { name: ['印花 T 恤', 'Graphic Tee'], slot: 'top', price: 0, charm: 1, styles: { fresh: 2, street: 1, sporty: 1 } },
  hoodie: { name: ['連帽上衣', 'Hoodie'], slot: 'top', price: 160, charm: 2, styles: { street: 2, fresh: 1, cute: 1 } },
  sweater: { name: ['針織毛衣', 'Knit Sweater'], slot: 'top', price: 180, charm: 3, styles: { artsy: 2, preppy: 1, elegant: 1 } },
  turtleneck: { name: ['高領衫', 'Turtleneck'], slot: 'top', price: 220, charm: 3, styles: { cool: 2, elegant: 2 } },
  jersey: { name: ['運動球衣', 'Sports Jersey'], slot: 'top', price: 120, charm: 2, styles: { sporty: 3, fresh: 1 } },
  sailor: { name: ['水手服上衣', 'Sailor Top'], slot: 'top', price: 240, charm: 3, styles: { preppy: 2, cute: 2 }, only: 'f' },
  blouse: { name: ['蝴蝶結襯衫', 'Ribbon Blouse'], slot: 'top', price: 220, charm: 3, styles: { cute: 2, elegant: 2 }, only: 'f' },
  'swim-rashguard': { name: ['拼色防曬泳衣', 'Swim Rash Guard'], slot: 'top', price: 0, charm: 2, styles: { sporty: 3, fresh: 1 } },
  'pajama-top': { name: ['緞面睡衣', 'Satin Pajama Shirt'], slot: 'top', price: 0, charm: 2, styles: { elegant: 2, cute: 2 } },

  slacks: { name: ['合身西裝褲', 'Slim Slacks'], slot: 'bottom', singleDye: true, price: 0, charm: 2, styles: { preppy: 2, elegant: 1 } },
  jeans: { name: ['水洗牛仔褲', 'Washed Jeans'], slot: 'bottom', price: 0, charm: 1, styles: { fresh: 2, street: 1 } },
  cargo: { name: ['工裝褲', 'Cargo Trousers'], slot: 'bottom', price: 190, charm: 2, styles: { street: 3, cool: 1 } },
  shorts: { name: ['運動短褲', 'Track Shorts'], slot: 'bottom', price: 90, charm: 1, styles: { sporty: 3, fresh: 1 } },
  pleated: { name: ['百褶裙', 'Pleated Skirt'], slot: 'bottom', price: 200, charm: 3, styles: { preppy: 2, cute: 2 }, only: 'f' },
  longskirt: { name: ['及踝長裙', 'Long Skirt'], slot: 'bottom', price: 230, charm: 3, styles: { artsy: 3, elegant: 1 }, only: 'f' },
  'swim-trunks': { name: ['抽繩泳褲', 'Drawstring Swim Shorts'], slot: 'bottom', price: 0, charm: 1, styles: { sporty: 2, fresh: 1 } },
  'pajama-bottom': { name: ['緞面睡褲', 'Satin Pajama Trousers'], slot: 'bottom', price: 0, charm: 2, styles: { elegant: 2, fresh: 1 } },

  sundress: { name: ['夏日洋裝', 'Sundress'], slot: 'dress', price: 320, charm: 5, styles: { cute: 3, fresh: 2 }, only: 'f' },
  gown: { name: ['星夜禮服', 'Starlit Gown'], slot: 'dress', price: 680, charm: 8, styles: { elegant: 5, cool: 1 }, only: 'f' },
  'swim-onepiece': { name: ['競速連身泳裝', 'Racing Swimsuit'], slot: 'dress', price: 0, charm: 4, styles: { sporty: 4, fresh: 2 }, only: 'f' },

  blazer: { name: ['學院風西裝', 'Academy Blazer'], slot: 'outer', price: 320, charm: 4, styles: { preppy: 3, elegant: 1 } },
  cardigan: { name: ['柔軟針織外套', 'Soft Cardigan'], slot: 'outer', price: 210, charm: 3, styles: { cute: 2, artsy: 2 } },
  varsity: { name: ['棒球外套', 'Varsity Jacket'], slot: 'outer', price: 280, charm: 4, styles: { street: 2, sporty: 2 } },
  trench: { name: ['長版風衣', 'Trench Coat'], slot: 'outer', price: 460, charm: 6, styles: { elegant: 3, cool: 2 } },
  denim: { name: ['牛仔外套', 'Denim Jacket'], slot: 'outer', price: 240, charm: 3, styles: { street: 2, fresh: 2 } },
  'lounge-robe': { name: ['細紋棉質浴衣', 'Cotton Lounge Robe'], slot: 'outer', price: 0, charm: 2, styles: { elegant: 2, artsy: 2 } },

  sneakers: { name: ['小白鞋', 'White Sneakers'], slot: 'shoes', price: 0, charm: 1, styles: { fresh: 1, sporty: 1, street: 1 } },
  loafers: { name: ['樂福鞋', 'Loafers'], slot: 'shoes', price: 180, charm: 2, styles: { preppy: 2, elegant: 1 } },
  boots: { name: ['馬丁靴', 'Lace-up Boots'], slot: 'shoes', price: 260, charm: 3, styles: { cool: 2, street: 2 } },
  heels: { name: ['細跟鞋', 'Heels'], slot: 'shoes', price: 260, charm: 3, styles: { elegant: 3 }, only: 'f' },
  'spa-slippers': { name: ['棉質室內鞋', 'Cotton Lounge Slippers'], slot: 'shoes', price: 0, charm: 1, styles: { fresh: 1, artsy: 1 } },

  socks: { name: ['短襪', 'Ankle Socks'], slot: 'legs', price: 20, charm: 0, styles: { fresh: 1 } },
  kneesocks: { name: ['及膝襪', 'Knee Socks'], slot: 'legs', price: 60, charm: 1, styles: { preppy: 1, cute: 1 }, only: 'f' },
  thighhighs: { name: ['過膝襪', 'Thigh-highs'], slot: 'legs', price: 80, charm: 2, styles: { cute: 2 }, only: 'f' },
  'overknee-stockings': { name: ['珍珠滾邊過膝襪', 'Pearl-trim Over-knee Socks'], slot: 'legs', price: 0, charm: 2, styles: { cute: 2, elegant: 1 }, only: 'f' },
  tights: { name: ['褲襪', 'Tights'], slot: 'legs', singleDye: true, price: 70, charm: 2, styles: { elegant: 2 }, only: 'f' },

  glasses: { zone: 'face', name: ['圓框眼鏡', 'Round Glasses'], slot: 'acc', price: 120, charm: 2, styles: { preppy: 1, artsy: 2 } },
  shades: { zone: 'face', name: ['漸層墨鏡', 'Gradient Shades'], slot: 'acc', price: 180, charm: 2, styles: { cool: 3 } },
  beret: { zone: 'head', name: ['貝雷帽', 'Beret'], slot: 'acc', price: 140, charm: 2, styles: { artsy: 3 } },
  cap: { zone: 'head', name: ['棒球帽', 'Baseball Cap'], slot: 'acc', price: 110, charm: 1, styles: { street: 2, sporty: 1 } },
  bow: { zone: 'head', name: ['大蝴蝶結', 'Big Bow'], slot: 'acc', price: 90, charm: 2, styles: { cute: 3 }, only: 'f' },
  headphones: { zone: 'head', name: ['耳罩式耳機', 'Headphones'], slot: 'acc', price: 260, charm: 2, styles: { street: 2, cool: 2 } },
  hairpin: { zone: 'hair', name: ['星星髮夾', 'Star Hairpin'], slot: 'acc', price: 70, charm: 1, styles: { cute: 2 } },
  necklace: { zone: 'neck', name: ['星芒項鍊', 'Starlight Necklace'], slot: 'acc', price: 240, charm: 3, styles: { elegant: 3 } },
  tie: { zone: 'neck', name: ['斜紋領帶', 'Striped Tie'], slot: 'acc', price: 90, charm: 2, styles: { preppy: 3 } },
  scarf: { zone: 'wrap', name: ['針織圍巾', 'Knit Scarf'], slot: 'acc', price: 130, charm: 2, styles: { artsy: 2, cute: 1 } },
  bag: { zone: 'bag', name: ['郵差包', 'Messenger Bag'], slot: 'acc', price: 200, charm: 2, styles: { artsy: 1, preppy: 1, fresh: 1 } },
  ...collection,
};

/** Hero hairstyles (fringe shapes of the character painter). */
export const HAIRSTYLES = {
  swept: { name: ['清爽側分', 'Side Sweep'], price: 0 },
  crop: { name: ['俐落短髮', 'Clean Crop'], price: 80 },
  curtain: { name: ['中分微捲', 'Curtain Fringe'], price: 120 },
  spiky: { name: ['活力刺蝟頭', 'Spiky'], price: 120 },
  messy: { name: ['慵懶層次短髮', 'Tousled'], price: 150 },
};

/** Presents. `tags` are matched against each heroine's tastes. */
export const GIFTS = {
  tea: { name: ['伯爵紅茶', 'Earl Grey Tea'], price: 60, icon: ['cup', '#c9703a'] },
  pen: { name: ['鋼筆', 'Fountain Pen'], price: 150, icon: ['pen', '#2f3a63'] },
  sportsdrink: { name: ['運動飲料', 'Sports Drink'], price: 25, icon: ['bottle', '#5ad0ff'] },
  taiyaki: { name: ['鯛魚燒', 'Taiyaki'], price: 30, icon: ['fish', '#e8a04a'] },
  paints: { name: ['水彩顏料', 'Watercolours'], price: 120, icon: ['palette', '#f4a3bd'] },
  bouquet: { name: ['花束', 'Bouquet'], price: 90, icon: ['flowers', '#ff8fb0'] },
  vinyl: { name: ['黑膠唱片', 'Vinyl Record'], price: 160, icon: ['disc', '#e04a8a'] },
  picks: { name: ['吉他撥片組', 'Guitar Picks'], price: 50, icon: ['picks', '#b08cff'] },
  keycaps: { name: ['透光鍵帽', 'Glow Keycaps'], price: 130, icon: ['keys', '#7df0d0'] },
  bubbletea: { name: ['珍珠奶茶', 'Bubble Tea'], price: 28, icon: ['boba', '#d9a36a'] },
  macaron: { name: ['馬卡龍禮盒', 'Macaron Box'], price: 70, icon: ['macaron', '#f4a3bd'] },
  perfume: { name: ['香水', 'Perfume'], price: 220, icon: ['perfume', '#ffb3cf'] },
  starmap: { name: ['手繪星圖', 'Star Chart'], price: 140, icon: ['chart', '#3a3f8a'] },
  cocoa: { name: ['熱可可', 'Hot Cocoa'], price: 26, icon: ['cup', '#7a4d24'] },
  plush: { name: ['小熊玩偶', 'Teddy Bear'], price: 110, icon: ['bear', '#d9a36a'] },
  novel: { name: ['精裝小說', 'Hardcover Novel'], price: 80, icon: ['book', '#8a5fb0'] },
  console: { name: ['掌上遊戲機', 'Handheld Console'], price: 380, icon: ['console', '#ff6b7a'] },
  musicbox: { name: ['星空音樂盒', 'Starry Music Box'], price: 300, icon: ['musicbox', '#8fa6ff'] },
};

/** Things the hero uses himself. `use` is applied by the rules in src/sim.mjs. */
export const SUPPLIES = {
  energydrink: { name: ['能量飲料', 'Energy Drink'], price: 30, icon: ['bottle', '#ffd76a'], use: { energy: 35 }, desc: ['體力 +35', 'Energy +35'] },
  logicbook: {
    name: ['《邏輯學入門》', 'Intro to Logic'],
    price: 90,
    icon: ['book', '#3f6fb5'],
    use: { intellect: 3 },
    desc: ['學識 +3', 'Intellect +3'],
  },
  proteinbar: { name: ['蛋白棒', 'Protein Bar'], price: 60, icon: ['bar', '#c9703a'], use: { fitness: 3 }, desc: ['體能 +3', 'Fitness +3'] },
  sketchbook: { name: ['速寫本', 'Sketchbook'], price: 80, icon: ['book', '#e3b04b'], use: { art: 3 }, desc: ['才藝 +3', 'Art +3'] },
  talkbook: { name: ['《溝通的藝術》', 'The Art of Talking'], price: 90, icon: ['book', '#4f9d7a'], use: { eq: 3 }, desc: ['同理心 +3', 'Empathy +3'] },
  magazine: { name: ['穿搭雜誌', 'Style Magazine'], price: 70, icon: ['book', '#e04a8a'], use: { charm: 3 }, desc: ['魅力 +3', 'Charm +3'] },
};

/** Which shop sells what. */
export const SHOPS = {
  boutique: { name: ['花漾衣櫥', 'Bloom Boutique'], kind: 'clothes', stock: Object.keys(CLOTHES).filter(id => CLOTHES[id].price > 0) },
  giftshop: { name: ['禮物小舖', 'The Gift Nook'], kind: 'gifts', stock: Object.keys(GIFTS).filter(id => id !== 'musicbox') },
  mart: { name: ['便利商店', 'Corner Mart'], kind: 'supplies', stock: Object.keys(SUPPLIES) },
  salon: { name: ['髮廊', 'Hair Studio'], kind: 'hair', stock: Object.keys(HAIRSTYLES) },
};

/** Dye swatches offered in the wardrobe; any colour can also be mixed with the sliders. */
export const DYES = [
  '#ffffff',
  '#f4f6fb',
  '#2b2f48',
  '#3a3340',
  '#b23a4a',
  '#e8455f',
  '#ff8a5c',
  '#ffd76a',
  '#f5e1c4',
  '#7cc47a',
  '#4f9d7a',
  '#7df0d0',
  '#8fd3ff',
  '#5b7fb8',
  '#2f3a63',
  '#b08cff',
  '#8a5fb0',
  '#f4a3bd',
  '#ffb3cf',
  '#c98a4b',
  '#7a4d24',
  '#8d8f9a',
];

export const HAIR_DYES = [
  '#2a2a36',
  '#3a3440',
  '#5a4638',
  '#8a5a3a',
  '#c9703a',
  '#e3b04b',
  '#e6e6f2',
  '#8f8fb4',
  '#7fa3c7',
  '#3f6fb5',
  '#4f9d7a',
  '#f4a3bd',
  '#b23a4a',
  '#8a5fb0',
];
