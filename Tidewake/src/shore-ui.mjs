import { gold, ivory, jade, mist } from './ink.mjs';
import { words } from './i18n.mjs';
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
  const width = Math.min(372, w - 126),
    data = clues[v.port],
    last = v.stage === 2;
  const dx = v.target.x - v.player.x,
    dz = v.target.z - v.player.z;
  const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((Math.atan2(dx, -dz) * 4) / Math.PI) + 8) % 8];
  const range = Math.ceil(Math.hypot(dx, dz));
  const hint = v.near ? L('已抵达', 'In reach') : arrow + '  ' + range + ' m';
  const label = words(a.c.lang).wonders[v.port];
  B(left, top, width, 67);
  T(label + '   ·   ' + Math.min(3, v.stage + 1) + ' / 3', left + 12, top + 4, width - 24, 28, 17, gold, 0, true);
  T(L(...data[Math.min(v.stage, 2)]) + '   ' + hint, left + 12, top + 33, width - 24, 27, 15, ivory);
  K('shoreReturn', L('返回船上', 'To ship'), right - 96, top, 96, 45, a.leaveShore);
  const line = (label, color) => {
    B(left, top + 73, width, 34);
    T(label, left + 10, top + 74, width - 20, 32, 14, color);
  };
  if (last && v.near)
    line(
      v.low
        ? L('退潮 · 可开启宝箱', 'Low tide · Open the chest')
        : (v.hooked
            ? L('钩住宝箱，请留在附近  ', 'Hook set · Stay here  ')
            : L('涨潮 · 可先抛钩  ', 'High tide · Hook now  ')) +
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
  const k = wide ? 58 : 49,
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
  const size = wide ? 146 : 118;
  hold('interact', action + (wide ? '  F' : ''), right - size, low, size, v.near ? 1 : 0);
  if (wide)
    T(
      L('WASD 移动      F 调查      Esc 返船', 'WASD move      F inspect      Esc to ship'),
      x + w / 2 - 170,
      bottom - 36,
      340,
      30,
      14,
      ivory,
      0.5,
      true,
    );
}
