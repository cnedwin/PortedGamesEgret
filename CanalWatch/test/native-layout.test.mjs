import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planCanalLayout, stageToField } from '../src/native-layout.mjs';
import { FIELD, PLOTS } from '../src/sim/data.mjs';

for (const [width, height, mode] of [[1120, 700, 'desktop'], [540, 1060, 'portrait'], [1760, 680, 'wide']]) {
  test(`native ${mode} fits the original map and all plot positions`, () => {
    const safe = { x: 12, y: 8, width: width - 24, height: height - 16 };
    const layout = planCanalLayout({ width, height, safe });
    const f = layout.field;
    assert.equal(layout.mode, mode);
    const r = layout.river;
    assert.ok(Math.abs(f.x*2 + f.width - (r.x*2+r.width)) < 1e-7);
    assert.ok(Math.abs(f.y*2 + f.height - (r.y*2+r.height)) < 1e-7);
    assert.ok(f.width <= r.width && f.height <= r.height);
    assert.equal(stageToField(layout, f.x - 1, f.y), null);
    assert.ok(Math.abs(f.scale - f.width / FIELD.width) < 1e-8);
    assert.ok(Math.abs(f.height / f.width - FIELD.height / FIELD.width) < 1e-8);
    assert.ok(f.x >= safe.x && f.y >= safe.y);
    assert.ok(f.x + f.width <= safe.x + safe.width + 1e-8);
    assert.ok(f.y + f.height <= safe.y + safe.height + 1e-8);
    for (const [x, y] of PLOTS) {
      const projected = stageToField(layout,f.x + x*f.scale,f.y + y*f.scale);
      assert.ok(Math.hypot(projected.x-x,projected.y-y)<1e-7);
      assert.ok(f.x + x * f.scale >= f.x && f.x + x * f.scale <= f.x + f.width);
      assert.ok(f.y + y * f.scale >= f.y && f.y + y * f.scale <= f.y + f.height);
    }
    if (mode === 'portrait') assert.ok(safe.y + safe.height - f.y - f.height >= 340);
    if (mode === 'wide') assert.ok(f.x - safe.x >= 230);
  });
}

test('short landscape HUD reserves 44 CSS pixels above and below the playable river', () => {
  for (const [cssWidth,cssHeight] of [[568,320],[667,375],[932,320],[844,390],[736,414]]) {
    const height = 680, width = Math.round(cssWidth * height / cssHeight);
    const { target, river } = planCanalLayout({width,height,cssHeight});
    assert.ok(target * cssHeight / height >= 44);
    assert.ok(river.y >= target + 11);
    assert.ok(height - river.height - river.y >= target + 12 + 39 + 6);
  }
  for (const [width,height,cssHeight] of [[1120,700,800],[540,1060,844]])
    assert.deepEqual(planCanalLayout({width,height,cssHeight}),planCanalLayout({width,height}));
});
