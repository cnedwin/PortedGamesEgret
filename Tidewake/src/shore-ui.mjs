import { gold, ivory, jade, mist } from './ink.mjs';
import { words } from './i18n.mjs';
import { culture } from './sim/cultures.mjs';
import { seals } from './sim/legacy.mjs';

const clues = [
  [
    ['拓下灯座年款', 'Trace the lamp seal'],
    ['比对瓷片', 'Match the shards'],
    seals[0],
    ['灯座缺了一角，像一弯月牙。', 'The seal is missing a crescent.'],
    ['瓷釉下刻着退潮时的水线。', 'A low-tide line under the glaze.'],
  ],
  [
    ['查看龟迹', 'Examine turtle tracks'],
    ['寻找浮标', 'Read the buoy'],
    seals[1],
    ['小龟绕开了沙洲上的绳圈。', 'Hatchlings avoided a loop of rope.'],
    ['浮标系着半沉的铜箱。', 'The buoy marks a submerged chest.'],
  ],
  [
    ['敲响岩柱', 'Sound the basalt'],
    ['循回声找锚', 'Find the anchor'],
    seals[2],
    ['石拱的另一端传来金属声。', 'Metal rings beyond the arch.'],
    ['锚链没入了潮沟。', 'The chain leads into a tidal pool.'],
  ],
  [
    ['辨认星纹', 'Read the star marks'],
    ['查看药箱', 'Examine the medicine'],
    seals[3],
    ['木牌的刻痕拼出一颗南天星。', 'The notches form a southern star.'],
    ['药箱里有一张退潮时画的图。', 'A low-tide chart lies under the vials.'],
  ],
];
// Small observations made on foot, distinct from the full story told at the quay.
// The second clue points to the northern tidal channel on every route.
const traces = [
  ['割口里有三股湿麻。', 'Three wet strands at the cut.', '闸缝里有根线，牵向潮沟。', 'A line runs out through the gate.'],
  [
    '船板上全是成对的小孔。',
    'Pairs of holes run down the plank.',
    '湿木销刻着潮沟的形状。',
    'A channel is carved on the peg.',
  ],
  ['秤盘下夹着破帆。', 'Sailcloth flaps under the pan.', '砣底系着一根湿线。', 'A wet thread trails off the weight.'],
  [
    '箱底一层焦黑的肉桂皮。',
    'Charred cinnamon lines the crate.',
    '灯光扫过潮沟，铜锁一闪。',
    'A lock glints in the lamplight.',
  ],
  ['香灰里有枚小小的圆印。', 'A tiny round seal in the ash.', '铜牌翻面，是一张潮沟图。', 'A chart on the back of the tag.'],
  ['一串咖啡豆滚下石阶。', 'Beans roll down the steps.', '水槽尽头露出半截箱盖。', 'A lid peeks out below the chute.'],
  ['灰里嵌着半颗蓝珠。', 'Half a blue bead in the lime.', '另一半卷进了退潮的水里。', 'The ebb carries the other half.'],
  ['礁标下有两道绳痕。', 'Two rope marks on the beacon.', '两道航线在潮沟交汇。', 'Both routes meet at low tide.'],
  ['筐里夹着一小片旗布。', 'A flag scrap among the grapes.', '旗尖指向背风的潮沟。', 'The pennant points to the inlet.'],
  [
    '破网眼刚好容下一枚木浮。',
    'One float is missing from the net.',
    '浮子轻轻叩着水下的箱盖。',
    'A float taps a submerged lid.',
  ],
  ['塔影和日晷差了一格。', 'The shadow is one notch off.', '顺着新方位角，向北找。', 'Take the new bearing north.'],
  ['桥尺上有新墨迹。', 'Fresh ink on the gauge.', '桩脚的墨线标着退潮水位。', 'Ink on the pile marks low tide.'],
  [
    '模子里的手印指向油瓮。',
    'A thumbprint points to an oil jar.',
    '瓮边一行油滴落进了潮沟。',
    'Oil beads drift into the channel.',
  ],
  ['锚孔里有新绳的毛边。', 'Fresh fibres catch in the eye.', '绳结越往水边越密。', 'The knots bunch near the water.'],
  [
    '船肋的钉孔里泛着铜绿。',
    'Verdigris stains the nail holes.',
    '铜钉的绿痕一直延伸到海边。',
    'Green streaks lead to the sea.',
  ],
  ['两块墙石都刻着浪花。', 'Two stones share a wave mark.', '浪花印的缺口朝向潮沟。', 'The broken seal faces the inlet.'],
  [
    '鼓面有两圈深浅不同的印。',
    'Two rings mark the drum skin.',
    '鼓槌轻敲，水边传来回声。',
    'An echo answers from the shallows.',
  ],
  [
    '皮卷里掉出一块焦木。',
    'Charred wood falls from the roll.',
    '烙印下有一条细细的潮线。',
    'A tide line runs under the brand.',
  ],
  [
    '钢缆上缠着一根铃绳。',
    'A bell cord snags on the cable.',
    '风铃响时，水里也有金属声。',
    'Metal rings beneath the waves.',
  ],
  [
    '海鸟的脚印停在潮尺下。',
    'Bird tracks stop by the gauge.',
    '鸟爪刮破了最低一格的漆。',
    'Claws nicked the low-water mark.',
  ],
  [
    '缸沿上还缠着一绺红丝。',
    'Red thread clings to the rim.',
    '顺红线望去，水里有个铜环。',
    'It leads to a ring in the pool.',
  ],
  ['石孔里卡着一块漂木。', 'Driftwood is wedged in the rock.', '回浪的尽头露出一个箱角。', 'The backwash reveals a corner.'],
  ['缆桩上留着一道斜痕。', 'A slanting scar on the bollard.', '从绳轮往下望，浅水里有光。', 'A glint below the pulley.'],
  ['星位圈空着一格。', 'One gap in the star circle.', '贝尖所指，正是北面的潮沟。', 'The shell points to the inlet.'],
];
function trail(port) {
  if (clues[port]) return clues[port];
  const zh = culture(port),
    en = culture(port, 'en');
  const [first, one, second, two] = traces[port - 4];
  return (clues[port] = [
    [zh.label1, en.label1],
    [zh.label2, en.label2],
    ['潮沟宝箱', 'Tide chest'],
    [first, one],
    [second, two],
  ]);
}
export function paintShore(ui, a, screen) {
  const v = a.shore,
    safe = screen.safe ?? screen,
    x = safe.x || 0,
    y = safe.y || 0,
    w = safe.width,
    h = safe.height;
  const wide = w >= 660 && w >= h * 1.12,
    en = a.c.lang === 'en',
    L = (zh, eng) => (en ? eng : zh);
  const { button: K, text: T, block: B } = ui;
  const left = x + 12,
    right = x + w - 12,
    top = y + 10,
    bottom = y + h - 12;
  const width = Math.min(372, w - 116),
    data = trail(v.port),
    last = v.stage === 2;
  const dx = v.target.x - v.player.x,
    dz = v.target.z - v.player.z;
  const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((Math.atan2(dx, -dz) * 4) / Math.PI) + 8) % 8];
  const range = Math.ceil(Math.hypot(dx, dz));
  const hint = v.near ? L('已抵达', 'In reach') : arrow + '  ' + range + ' m';
  const label = culture(v.port, a.c.lang)?.wonder ?? words(a.c.lang).wonders[v.port];
  B(left, top, width, 70);
  T(label, left + 11, top + 3, width - 65, 26, 17, gold, 0, true);
  T(L(...data[Math.min(v.stage, 2)]), left + 11, top + 31, width - 89, 25, 16, ivory, 0, true);
  T(Math.min(3, v.stage + 1) + ' / 3', left + width - 55, top + 3, 44, 26, 14, mist, 1);
  T(hint, left + width - 75, top + 31, 64, 25, 15, v.near ? jade : gold, 1, true);
  const segment = (width - 30) / 3;
  for (let i = 0; i < 3; i++)
    B(left + 11 + i * (segment + 4), top + 60, segment, 3, i < v.stage ? jade : i === v.stage ? gold : 0x365563, 1);
  K('shoreReturn', L('返回船上', 'To ship'), right - 84, top, 84, 46, a.leaveShore);
  const line = (label, color) => {
    const noteWidth = Math.min(372, w - 24);
    B(left, top + 77, noteWidth, 34);
    T(label, left + 10, top + 78, noteWidth - 20, 32, 14, color);
  };
  if (last && v.near)
    line(
      v.low
        ? L('退潮 · 可开启宝箱', 'Low tide · Open the chest')
        : (v.hooked
            ? L('留在箱边，自动开启还需 ', 'Stay here · Opens in ')
            : L('可先抛钩 · 距退潮 ', 'Hook now · Low tide in ')) +
            Math.ceil(v.wait) +
            ' s',
      jade,
    );
  else if (v.message === 'found' && v.stage <= 2) line(L(...data[v.stage + 2]), jade);
  else if (v.message === 'follow') line(L('跟随金色路标，靠近后调查', 'Follow gold markers to investigate'), ivory);
  else if (last)
    line(
      v.low
        ? L('退潮 · 水线下藏着宝箱', 'Low tide · Chest exposed')
        : L('距退潮  ', 'Low tide in  ') + Math.ceil(v.wait) + ' s',
      mist,
    );
  else if (v.near) line(L('已靠近线索，按调查查看', 'Choose Inspect to read the clue'), jade);
  const k = wide ? 58 : Math.min(54, Math.floor((w - 134) / 3)),
    mid = left + k + 6,
    low = bottom - k;
  function hold(id, label, x, y, width = k, style = 0) {
    K(id, label, x, y, width, k, null, style, id, 17);
  }
  hold('up', '↑', mid, low - k - 6);
  hold('down', '↓', mid, low);
  hold('left', '◀', left, low - k * 0.5);
  hold('right', '▶', mid + k + 6, low - k * 0.5);
  const action = !last
    ? L('调查', 'Inspect')
    : v.hooked
      ? L('已抛钩', 'Hook set')
      : v.low
        ? L('开箱', 'Open')
        : L('抛钩', 'Hook');
  const size = wide ? 146 : Math.min(128, w - 3 * k - 46);
  hold('interact', action + (wide ? '  F' : ''), right - size, low, size, v.hooked ? 2 : v.near ? 1 : 0);
  if (wide) {
    const start = mid + 2 * k + 16,
      space = right - size - 10 - start;
    T(
      L('WASD 移动    F 互动    Esc 返船', 'WASD move    F action    Esc return'),
      start,
      bottom - 36,
      space,
      30,
      14,
      ivory,
      0.5,
      true,
    );
  }
}
