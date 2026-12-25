// The save keeps the original contract keys, tyre IDs and seal names in either language.
export const tyreNames = { trail: 'All-terrain', mud: 'Mud', snow: 'Snow' };
export const cargoNames = { tea: 'Tea bricks', rush: 'Medicine', silk: 'Porcelain' };
export const sealNames = { 初行: 'Dawn', 寻茶: 'Tea', 听溪: 'Ford', 穿峡: 'Gorge', 飞索: 'Rope', 踏雪: 'Snow', 云巅: 'Pass' };
export const routeNames = ["Pu'er Hills", "Jinsha Gorge", "Mt Meili"];
export const goals = { 茶山稳行: 'Hills', 右侧茶径: 'Tea trail', 缓渡浅滩: 'Ford', 峡谷弯道: 'Bends', 吊桥稳行: 'Bridge', 雪岭爬坡: 'Climb', 垭口控速: 'Pass' };

export function englishContract(id, limit, bonus) {
  const requirement = { tea: 'Deliver at least 68 bundles', rush: 'Finish within ' + limit + ' s', silk: 'Keep condition at 94% or higher' };
  return cargoNames[id] + '  ·  ' + requirement[id] + '  ·  +' + bonus + ' vouchers';
}

// Use the same text on the panel and its semantic controls. The player can
// switch from the title without changing either the cargo or the saved camp.
const names = {
  '车队货单': 'Manifest', '暂停': 'Pause', '歇一歇': 'Paused', '继续': 'Resume',
  '货单': 'Manifest', '摄影': 'Photo', '设置': 'Settings', '回到上一驿站': 'Return to last post',
  '回到标题': 'Back to title', '好': 'Done', '音量 · Volume': 'Volume', '音乐 · Music': 'Music',
  '画质 · Picture': 'Graphics', '流畅 Low': 'Low', '均衡 Medium': 'Medium', '精细 High': 'High',
  '触屏按键 · Touch controls': 'Touch', '自动 Auto': 'Auto', '显示 On': 'On', '隐藏 Off': 'Off',
  '画质在下次打开时生效 · Applies the next time the page opens': 'Graphics apply the next time you open the game.',
  '驿站整备': 'Workshop', '扎营布置': 'Make camp', '整备与接单': 'Tyres & jobs', '继续上路': 'Drive on',
  '返回驿站': 'Back to post', '加固货箱  ·  16 茶票': 'Repair crate  ·  16 vouchers', '扎营': 'Camp',
  '全路胎适合干路，泥地胎利涉水，雪地胎在冰雪中抓地更稳。': 'All-terrain tyres for dry roads, mud for water, snow for ice.',
  '出驿 80 米内可换单换胎。过弯控速，车轮尽量留在路面。': 'Change jobs or tyres within 80 m of a post. Slow for turns.',
  '货单已封签。到下一驿站后可以换单换胎。': 'Manifest sealed. Change jobs and tyres at the next post.',
  '物件 · Piece': 'Piece', '放下': 'Place', '放下一件': 'Place piece', '下一件': 'Next',
  '选下一件': 'Next piece', '拿走': 'Remove', '拿走选中的': 'Remove selected piece',
  '手柄 · Handles': 'Handles', '移动 Move': 'Move', '旋转 Turn': 'Turn', '保存营地': 'Save camp'
};
const englishName = key => Object.hasOwn(names, key) ? names[key] : key;

function englishRow(row) {
  const result = { ...row };
  if (row.name) result.name = englishName(row.name);
  if (row.text) result.text = englishName(row.text);
  if (row.zh) result.zh = englishName(row.zh);
  if (row.en && row.kind === 'title' && row.zh !== '扎营') delete result.en;
  if (row.sub && row.text !== '加固货箱  ·  16 茶票') delete result.sub;
  if (row.items) result.items = row.items.map(englishRow);
  if (row.options) result.options = row.options.map(([id, name]) => [id, englishName(name)]);
  return result;
}

export function englishCard(card) {
  return { ...card, name: englishName(card.name), rows: card.rows.map(englishRow) };
}

// Preserve word boundaries on long speeches. Keep short sentences centred.
export function speechLines(text, limit = 54) {
  if (text.length <= limit) return [text, ''];
  const mid = text.length / 2;
  const split = text.split(' ').slice(0, -1).reduce(({ offset, cut }, word) => ({
    offset: offset + word.length + 1,
    cut: Math.abs(offset + word.length - mid) < Math.abs(cut - mid) ? offset + word.length : cut
  }), { offset: 0, cut: 0 }).cut;
  return split ? [text.slice(0, split), text.slice(split + 1)] : [text, ''];
}
