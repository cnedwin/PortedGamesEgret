import { Sprite } from '@egret/engine';
import { VEHICLES, VEHICLE_ORDER, weightOf } from '../sim/vehicles.mjs';
import { C, hitBox, panel, landscapeTouchSize } from './kit.mjs';
import { paintPart } from './paint.mjs';

// Three ordered positions. A slot cycles through all six vehicles and (except the first) an empty position.
export function convoyCard(app, layer, close, accept, draft) {
  const { game, kit, say } = app,
    W = game.width,
    H = game.height;
  const w = Math.min(890, W - 36),
    h = Math.min(610, H - 32),
    tall = H > W;
  const mask = new Sprite();
  mask.graphics
    .beginFill(0x081f24, 0.65)
    .drawRect(-600, -600, W + 1200, H + 1200)
    .endFill();
  mask.touchEnabled = true;
  layer.addChild(mask);
  const p = panel(layer, (W - w) / 2, (H - h) / 2, w, h);
  hitBox(p, 0, 0, w, h);
  game.onTap(p, () => {});
  const slots = draft ?? [...app.sandboxVehicles(), null, null].slice(0, 3);
  const step = (w - 54) / 3;
  const buttons = [];
  kit.spoken(p, say('convoy'), { x: w / 2, y: 39, align: 'center', bold: true, size: 32 }, 'heading');
  kit.text(p, say('chooseLoad'), { x: w / 2, y: 92, align: 'center', size: 21, color: C.inkSoft });
  const total = kit.spoken(p, '', { x: w / 2, y: 410, align: 'center', bold: true, size: 25, color: C.cinnabar }, 'status');
  const refresh = () => total.say(say('totalLoad', { kg: slots.reduce((n, v) => n + (v ? weightOf(v) : 0), 0) }));
  for (let i = 0; i < 3; i++) {
    const x = 27 + (i + 0.5) * step,
      choices = i ? [...VEHICLE_ORDER, null] : VEHICLE_ORDER;
    kit.text(p, '0' + (i + 1), { x, y: 147, size: 20, bold: true, align: 'center', color: C.inkSoft });
    const drawing = new Sprite();
    drawing.x = x;
    drawing.y = 268;
    p.addChild(drawing);
    const button = kit.button(
      p,
      '',
      { x, y: 342, w: step - 12, h: Math.max(80, landscapeTouchSize(game)), size: tall ? 20 : 23, kind: 'dark' },
      () => {
        slots[i] = choices[(choices.indexOf(slots[i]) + 1) % choices.length];
        render();
        refresh();
        game.invalidate?.();
      }
    );
    buttons.push(button);
    function render() {
      while (drawing.numChildren) game.remove(drawing.getChildAt(0));
      const v = slots[i];
      const caption = v ? say('v_' + v) + '  ·  ' + weightOf(v) + ' kg' : say('vacant');
      button.setText(caption, i + 1 + ' · ' + caption);
      if (!v) return;
      const parts = VEHICLES[v].parts;
      const size = Math.min(42, (step - 38) / (parts.length > 1 ? 5.6 : 3.7));
      let rear = parts.length > 1 ? 2.25 : parts[0].base / 2;
      for (const part of parts) {
        rear -= part.hitch ?? 0;
        const s = paintPart(part);
        s.x = (rear - part.base / 2) * size;
        s.y = -part.radius * size;
        s.scaleX = s.scaleY = size;
        drawing.addChild(s);
        rear -= part.base;
      }
    }
    render();
  }
  refresh();
  buttons.push(kit.button(p, say('back'), { x: w / 2 - 132, y: h - 90, w: 246, h: 74 }, close));
  buttons.push(
    kit.button(p, say('dispatch'), { x: w / 2 + 132, y: h - 90, w: 246, h: 74, kind: 'primary' }, () => {
      const convoy = slots.filter(Boolean);
      app.update((data) => {
        data.convoy = convoy;
      });
      close();
      accept();
    })
  );
  return { draft: slots, focus: buttons.map((b) => b.focusRecord) };
}
