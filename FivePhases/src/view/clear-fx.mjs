// 棋盘爆点。所有形状开局画一次，之后只选材质、改变换和透明度。
// 颜色用线性光，前五项按火、土、金、水、木排列，最后两项是太极金和白热高光。
import { BOMB, COL, RAINBOW, ROW } from '../core/board.mjs';
import { BOARD } from './layout.mjs';
import { ease } from './sequence.mjs';

const LIGHT = [
  [1, 0.095, 0.025], [1, 0.49, 0.035], [0.66, 0.84, 1],
  [0.035, 0.38, 1], [0.06, 0.86, 0.29], [1, 0.67, 0.2], [1, 0.94, 0.76],
];
const GOLD = 5;
const PEARL = 6;
const WHITE = 0xffffff;
const TURN = Math.PI * 2;

// 整个矩形的径向渐变会递归细分。用十二片共心的线性渐变，每片只有一个三角形。
function halo(g, radius, alpha) {
  const stops = [{ offset: 0, color: WHITE, alpha }, { offset: 1, color: WHITE, alpha: 0 }];
  const h = radius * Math.cos(Math.PI / 12);
  for (let i = 0; i < 12; i++) {
    const a = i * TURN / 12, b = (i + 1) * TURN / 12, m = (a + b) / 2;
    g.beginLinearGradientFill(0, 0, h * Math.cos(m), h * Math.sin(m), stops)
      .moveTo(0, 0).lineTo(radius * Math.cos(a), radius * Math.sin(a))
      .lineTo(radius * Math.cos(b), radius * Math.sin(b)).endFill();
  }
}

function diamond(g, x, y, alpha) {
  g.beginFill(WHITE, alpha).moveTo(-x, 0).lineTo(0, -y).lineTo(x, 0).lineTo(0, y).endFill();
}

function paintFlare(g) {
  halo(g, 68, 0.52);
  halo(g, 33, 0.93);
  diamond(g, 44, 6, 0.74);
  diamond(g, 6, 52, 0.91);
}

function paintBlade(g) {
  for (const edge of [-18, 18]) {
    g.beginLinearGradientFill(0, 0, 0, edge, [
      { offset: 0, color: WHITE, alpha: 0.57 }, { offset: 1, color: WHITE, alpha: 0 },
    ]).moveTo(-50, 0).lineTo(-24, edge).lineTo(24, edge).lineTo(50, 0).endFill();
  }
  diamond(g, 50, 3.5, 1);
}

// 断开的金环，以五枚菱形篆钉为轴。细边用窄面，不给圆弧逐段描边。
function paintSeal(g) {
  const point = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r];
  for (let i = 0; i < 5; i++) {
    const a = i * TURN / 5;
    g.beginFill(WHITE, 0.98).moveTo(...point(a, 42)).lineTo(...point(a - 0.06, 50))
      .lineTo(...point(a, 59)).lineTo(...point(a + 0.06, 50)).endFill();
    for (let j = 0; j < 6; j++) {
      const from = a + 0.08 + j * 0.18, to = from + 0.18;
      g.beginFill(WHITE, 0.9).moveTo(...point(from, 50)).lineTo(...point(to, 50))
        .lineTo(...point(to, 49)).lineTo(...point(from, 49)).endFill();
      g.beginFill(WHITE, 0.38).moveTo(...point(from, 47)).lineTo(...point(to, 47))
        .lineTo(...point(to, 44 + j / 2)).lineTo(...point(from, 43.5 + j / 2)).endFill();
    }
  }
}

function paintShard(g) {
  diamond(g, 17, 6, 0.22);
  diamond(g, 13, 3.2, 0.97);
}

export function createClearFx({ Sprite, createSharedMaterial2D, scope, layer, enabled }) {
  const materials = LIGHT.map(rgb => createSharedMaterial2D({ blend: 'add-accumulate', light: [...rgb, 1] }));
  const slots = [];

  // 每组只覆盖最早发出的余光，即使同色清满 49 格，也不用借另一种颜色的粒子。
  function pool(count, paint, animate) {
    let next = 0;
    const group = Array.from({ length: count }, () => {
      const sprite = scope.use(new Sprite());
      sprite.alpha = 0;
      paint(sprite.graphics);
      layer.addChild(sprite);
      const item = { sprite, animate, life: 0 };
      slots.push(item);
      return item;
    });
    return (at, kind, life) => {
      const item = group[next];
      next = (next + 1) % count;
      item.sprite.sharedMaterial = materials[kind] ?? materials[GOLD];
      item.sprite.x = item.x = at.x;
      item.sprite.y = item.y = at.y;
      item.sprite.alpha = 0;
      item.age = -(at.delay ?? 0) / 1000;
      item.life = life;
      return item;
    };
  }

  const flare = pool(BOARD.size ** 2, paintFlare, ({ sprite, scale, angle }, t) => {
    sprite.scaleX = sprite.scaleY = scale * (0.6 + 0.67 * Math.sin(Math.PI * t ** 0.66));
    sprite.rotation = angle + 29 * t;
    sprite.alpha = (1 - t) ** 1.4;
  });
  const blade = pool(BOARD.size * 2, paintBlade, ({ sprite, scale, width, angle }, t) => {
    sprite.rotation = angle;
    sprite.scaleX = scale * (0.68 + 0.32 * ease.outQuad(Math.min(1, t * 3.6)));
    sprite.scaleY = width * (0.15 + 0.85 * (1 - t) ** 2);
    sprite.alpha = 1 - t * t;
  });
  const seal = pool(6, paintSeal, ({ sprite, scale, spin }, t) => {
    sprite.rotation = -90 + spin * ease.outQuad(t);
    sprite.scaleX = sprite.scaleY = scale * (0.28 + 0.72 * ease.outQuad(t));
    sprite.alpha = (1 - t) ** 1.3;
  });
  const shard = pool(60, paintShard, ({ sprite, x, y, dx, dy, angle, scale }, t) => {
    const k = ease.outQuad(t);
    sprite.x = x + dx * k;
    sprite.y = y + dy * k + 46 * t * t;
    sprite.rotation = angle + 24 * t;
    sprite.scaleX = scale * (1.15 - t);
    sprite.scaleY = scale * (1 - 0.78 * t);
    sprite.alpha = 1 - t * t;
  });

  function spray(at, count, power, speed) {
    if (!enabled.burst) return;
    for (let i = 0; i < count; i++) {
      // 同一格的碎片错开角度和远近，重放不消耗战斗随机数。
      const seed = (at.x * 0.041 + at.y * 0.073 + i * 0.618) % 1;
      const angle = i * TURN / count + at.x + at.y * 0.17 + seed * 0.45;
      const radius = (51 + 59 * seed) * power;
      const spark = shard(at, i % 3 ? at.kind : PEARL, (0.29 + 0.15 * seed) * speed);
      spark.angle = angle * 360 / TURN;
      spark.dx = Math.cos(angle) * radius;
      spark.dy = Math.sin(angle) * radius - 28;
      spark.scale = (0.65 + seed * 0.55) * power;
    }
  }

  function strike(event, marks, { cell, centre, size, durationScale }) {
    if (!marks.length) return;
    const power = event.combo ? 1.52 : 1 + 0.09 * Math.min(5, (event.chain ?? 1) - 1);
    const speed = Math.max(0.25, durationScale);
    const count = Math.min(Math.ceil(7 * power), Math.floor(60 / marks.length));
    const middle = centre(Math.floor(size * size / 2));

    function line(a, b, kind = PEARL, width = 1) {
      if (!enabled.burst) return;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const cut = blade({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, kind, 0.235 * speed);
      cut.angle = Math.atan2(b.y - a.y, b.x - a.x) * 360 / TURN;
      cut.scale = (length + cell * 0.94) / 100;
      cut.width = width * power;
    }

    function pulse(at, radius, spin = 57) {
      if (!enabled.ring) return;
      const ring = seal(at, spin > 0 ? GOLD : PEARL, 0.41 * speed);
      ring.spin = spin;
      ring.scale = radius / 50;
    }

    for (const mark of marks) {
      if (enabled.burst) {
        const star = flare(mark, mark.kind, 0.26 * speed);
        star.angle = (mark.index * 53) % 90;
        star.scale = power;
      }
      spray(mark, count, power, speed);
    }
    if (event.combo) {
      pulse(middle, cell * 3.4);
      pulse(middle, cell * 2.5, -84);
      line(centre(0), centre(size * size - 1), GOLD, 1.8);
      line(centre(size - 1), centre(size * (size - 1)), PEARL, 1.8);
      return;
    }

    const triggered = event.triggered ?? [];
    const spawned = event.spawned ?? [];
    for (const { index, effect } of triggered) {
      const at = centre(index);
      const row = index - index % size, col = index % size;
      if (effect === ROW) line(centre(row), centre(row + size - 1), PEARL, 1.9);
      if (effect === COL) line(centre(col), centre(col + size * (size - 1)), PEARL, 1.9);
      if (effect === BOMB) {
        pulse(at, cell * 1.88);
        pulse(at, cell * 1.28, -95);
      }
      if (effect === RAINBOW) {
        pulse(at, cell * 1.4);
        for (const mark of marks) if (mark.index !== index) line(at, mark, mark.kind, 0.64);
      }
    }

    // 只连实际命中的连续区间。留在原位的特殊块也在光刃的路径上。
    if (!triggered.length) {
      const cells = new Set([...marks, ...spawned].map(item => item.index));
      for (const step of [1, size]) {
        for (const start of cells) {
          if (cells.has(start - step) && (step === size || start % size > 0)) continue;
          let end = start;
          while (cells.has(end + step) && (step === size || end % size < size - 1)) end += step;
          if (end - start >= 2 * step) line(centre(start), centre(end));
        }
      }
    }
    if (event.chain >= 2 && durationScale === 1) {
      const focus = marks[Math.floor(marks.length / 2)];
      pulse(focus, cell * power);
      if (event.chain >= 4) pulse(focus, cell * power * 1.46, -66);
    }
    for (const spawn of spawned) {
      pulse({ ...centre(spawn.index), delay: 110 * durationScale }, cell * 0.84);
    }
  }

  return {
    strike,
    burst(x, y, kind, count = 9) {
      spray({ x, y, kind }, count, 1, 1);
    },
    update(dt) {
      for (const slot of slots) {
        if (slot.life <= 0) continue;
        slot.age += dt;
        if (slot.age < 0) continue;
        if (slot.age >= slot.life) {
          slot.life = 0;
          slot.sprite.alpha = 0;
        } else slot.animate(slot, slot.age / slot.life);
      }
    },
    clear() {
      for (const slot of slots) {
        slot.life = 0;
        slot.sprite.alpha = 0;
      }
    },
  };
}
