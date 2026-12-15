// Legacy dialogue strings are lookup keys only. Never display these values.
// Keep the exact script branch, step and English counterpart. A rewrite with
// a different meaning must still stop fast-forward as a new line.
const budget = new Map([
  ['星空祭預算會議上，好幾位社團代表輪番質疑清歌的提案。散會後，教室裡只剩你們兩個。', '星空祭的预算会上，清歌的方案被几个社团代表围着质疑。散会后，教室里只剩你们两个。'],
  ['「你全程都在。說實話，我的方案有問題嗎？」', '“你全程都在。说实话，我的方案有问题吗？”'],
  ['「……」', '“……”'],
  ['「很少有人敢當面這麼說。」', '“很少有人敢当面这么说。”'],
  ['「明天讓我看看你怎麼算的。我可沒說一定會採用。」', '“明天把你的算法给我看。我不保证采纳。”'],
  ['「……是嗎。謝謝你的安慰。」', '“……是吗。谢谢你的安慰。”'],
  ['她笑了一下，但沒有看你的眼睛。', '她笑了一下，但没有看你的眼睛。'],
  ['好。我會先聽妳說完。', '好。我會先聽你說完。'],
]);
const preparation = new Map([
  ['深夜的圖書館只亮著一盞檯燈。清歌摘下了臂章，放在桌角。', '深夜的图书馆只亮着一盏台灯。清歌摘下了臂章，放在桌角。'],
  ['「從小到大，我都是『不會出錯的那個人』。有時候我分不清，大家需要的是沈清歌，還是會長。」', '“从小到大，我都是‘不会出错的那个人’。有时候我分不清，大家需要的是沈清歌，还是会长。”'],
  ['「……這算什麼評價。」', '“……这算什么评价。”'],
  ['「不過，我不討厭。」', '“不过，我不讨厌。”'],
  ['「……」', '“……”'],
  ['「這種話，不許對別人說。」', '“这种话，不许对别人说。”'],
  ['「星空祭那天，學生會的工作九點結束。之後的時間……我還沒有安排。」', '“星空祭那天，学生会的工作九点结束。之后的时间……我还没有安排。”'],
]);

export function previousReadLine(scope, text) {
  const aliases = scope === 'qingge-budget' ? budget
    : /^qingge-preparation-(review|rehearsal)$/.test(scope) ? preparation : null;
  if (!aliases) return;
  let pair;
  try { pair = JSON.parse(text); } catch { return; }
  if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[1] !== 'string') return;
  const old = aliases.get(pair[0]);
  if (old) return JSON.stringify([old, pair[1]]);
}
