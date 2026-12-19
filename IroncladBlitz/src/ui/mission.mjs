import { Sprite } from '@egret/engine';
import { t } from '../i18n.mjs';
import { CLEAR, GUARD, LONG_SHOT, SALVO_SECONDS, TACTIC } from '../sim/campaign.mjs';
import { AMBER, INK, PAPER } from './kit.mjs';
import { cut } from './emblems.mjs';

export function taskName(order) {
  return t('task_' + order.task, { range: LONG_SHOT, sec: SALVO_SECONDS });
}
export function brief(order) {
  return t('orderBrief', { guard: t('guard_' + order.guard), task: taskName(order), goal: order.goal });
}
function progress(m) {
  return t('taskProgress', { task: taskName(m), n: m.progress, goal: m.goal });
}

// A shield, two chevrons, or a sight distinguish the three ribbons even without colour.
export function insignia(g, x, y, scale, bit, earned) {
  const gold = earned ? AMBER : 0x546c82;
  const fill = earned ? 0xb2580a : 0x1e3145;
  const ink = earned ? 0xfff1b0 : 0x9bb3c6;
  const path = (points) => {
    g.moveTo(x + points[0]*scale, y + points[1]*scale);
    for (let i = 2; i < points.length; i += 2) g.lineTo(x + points[i]*scale, y + points[i+1]*scale);
  };
  g.lineStyle(0).beginFill(earned ? 0x39d1ea : 0x4d6d86);
  path([-7,-5,-8,12,0,8,8,12,7,-5,-7,-5]);
  g.endFill().lineStyle(1.4*scale, gold).beginFill(fill);
  path([0,-11,9,-6,9,4,0,9,-9,4,-9,-6,0,-11]);
  g.endFill().lineStyle(1.8*scale, ink);
  if (bit === CLEAR) {
    path([-5,-3,0,-6,5,-3]);
    path([-5,1,0,-2,5,1]);
  } else if (bit === GUARD) {
    path([-4,-5,4,-5,4,0,0,4,-4,0,-4,-5]);
  } else {
    g.drawCircle(x,y-scale,4.4*scale);
    path([0,-4,0,2]);
    path([-3,-1,3,-1]);
  }
  g.lineStyle(0);
}

export function hangarMedals(root, scope, x, y) {
  const g = root.addChild(scope.use(new Sprite())).graphics;
  return mask => {
    g.clear();
    for (const [i, bit] of [CLEAR, GUARD, TACTIC].entries()) insignia(g, x + i*18, y, 0.73, bit, mask & bit);
  };
}

export async function missionHud(root, scope, kit, m, x, y, width, tall) {
  const surface = root.addChild(scope.use(new Sprite()));
  const size = tall ? 21 : 14, height = tall ? 46 : 31;
  const split = Math.round(width * 0.41);
  const guard = await kit.label(surface, t('guard_' + m.guard), {
    x: size*1.9, y: size*0.42, size, maxWidth: split - size*2.2, color: PAPER
  });
  const task = await kit.label(surface, progress(m), {
    x: split + size*1.9, y: size*0.42, size, maxWidth: width - split - size*2.4, color: 0xffe396
  });
  surface.x = x;
  surface.y = y;
  let intact, value;
  return () => {
    if (intact === m.intact && value === m.progress) return;
    intact = m.intact;
    value = m.progress;
    const complete = value >= m.goal;
    const g = surface.graphics;
    g.clear();
    g.beginFill(INK, 0.91);
    cut(g, 0, 0, width, height, 5).endFill();
    g.beginFill(0x516174).drawRect(split, 5, 1, height - 10).endFill();
    const sx = size, sy = height / 2;
    insignia(g, sx, sy, size/20, GUARD, intact);
    insignia(g, split + sx, sy, size/20, TACTIC, complete);
    guard.display.alpha = intact ? 1 : 0.68;
    if (!intact) g.lineStyle(2, 0xff7259).moveTo(7, sy+8).lineTo(split-6, sy-8).lineStyle(0);
    const length = width - split - 14;
    g.beginFill(0x3f4f62).drawRect(split+4,height-3,length,2).endFill();
    if (value) g.beginFill(complete ? 0x4deaca : AMBER).drawRect(split+4,height-3,length*value/m.goal,2).endFill();
    void task.set(progress(m));
  };
}

export async function missionReport(root, scope, kit, m, x, y, width, earned, previous) {
  const g = root.addChild(scope.use(new Sprite())).graphics;
  const labels = [t('sectorClear'), t('guard_' + m.guard), progress(m)];
  const cell = width / 3;
  for (const [i, bit] of [CLEAR, GUARD, TACTIC].entries()) {
    const a = x + i*cell;
    const gained = (earned & bit) && !(previous & bit);
    g.beginFill(gained ? 0x69431b : 0x071321, 0.82);
    cut(g,a+2,y,cell-4,63,6).endFill();
    insignia(g, a + cell/2, y + 20, 1.23, bit, (previous | earned) & bit);
    if (gained) g.beginFill(AMBER).drawRect(a+10,y+61,cell-20,2).endFill();
    await kit.label(root, labels[i], {
      x: a+6, y: y+38, width: cell-12, align: 'center', size: 15,
      color: earned & bit ? 0xffdc83 : 0xbed2e1
    });
  }
}
