import { Sprite } from '@egret/engine';
import { HEROES } from '../sim/heroes.mjs';
import { predictTurnOrder, turnDelay } from '../sim/match.mjs';
import { t } from '../i18n.mjs';
import { CYAN, GOLD, INK, PAPER } from './kit.mjs';

// Different frame shapes keep a mirror match legible in monochrome.
function pilot(g, u, x, active) {
  const p = HEROES[u.heroId]?.palette;
  const rim = active ? GOLD : u.team ? 0xff9a80 : CYAN;
  g.lineStyle(2, rim).beginFill(active ? GOLD : INK);
  if (u.team) g.moveTo(x-15,-14).lineTo(x+15,-14).lineTo(x+15,8).lineTo(x,17).lineTo(x-15,8).lineTo(x-15,-14);
  else g.drawCircle(x,0,16);
  g.endFill().lineStyle(0);
  const rect = (color, dx, dy, w, h, r = 2) =>
    g.beginFill(color).drawRoundRect(x+dx,dy,w,h,r,r).endFill();
  const dot = (color, dx, dy, r) => g.beginFill(color).drawCircle(x+dx,dy,r).endFill();
  rect(p?.armor ?? 0x863640,-10,6,20,6);
  rect(p?.skin ?? 0xda5745,-10,-8,20,17,6);
  if (u.isBoss || u.heroId === 'fizz') {
    for (const d of [-1,1]) {
      g.beginFill(p?.skin ?? GOLD).moveTo(x+d*5,-6).lineTo(x+d*14,-13).lineTo(x+d*9,1).endFill();
    }
  }
  if (u.heroId === 'vex') {
    g.beginFill(p.hair).moveTo(x-12,-8).lineTo(x+10,-13).lineTo(x+7,-6).lineTo(x-9,0).endFill();
    rect(p.scarf,-9,6,18,5);
  } else {
    rect(p?.hair ?? INK,-11,-11,22,8);
    if (u.heroId === 'buck') {
      rect(p.armor,-12,-7,24,5);
      for (const d of [-5,5]) { dot(p.trim,d,-6,5); dot(INK,d,-6,3); dot(PAPER,d-1,-7,1.5); }
    } else if (u.heroId === 'rex') {
      rect(p.armor,-12,-9,24,6);
      rect(p.hair,-9,5,18,6);
      dot(INK,-5,0,5);
    } else rect(p?.trim ?? GOLD,-3,-13,6,10);
  }
  for (const d of [-4,4]) dot(u.isBoss ? GOLD : INK,d,1,2);
}

export async function turnTrack(game, kit, scope, cx, y, width, wide) {
  const strip = game.stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => strip.parent?.removeChild(strip) });
  strip.x = cx - width * 0.156;
  strip.y = y + (wide ? 37 : 31);
  strip.scaleX = strip.scaleY = width / 520;
  const labels = await Promise.all(['trackFire', 'trackPass'].map((_, i) =>
    kit.label(game.stage, '', { x: cx + width * 0.248, width: width * 0.226, align:'center',
      y: y + (wide ? 8 + 28*i : 7 + 23*i), size: wide ? 21 : 17, weight:800, color: i ? CYAN : GOLD })));
  let last;
  return (match, held, pass) => {
    const { phase, turnIndex, commandSeq, activeUnitId } = match;
    const alive = match.actors.reduce((mask,a,i) => a.alive ? mask | 1 << i : mask,0);
    const key = [phase, turnIndex, commandSeq, activeUnitId, alive, match.boss?.alive, held, pass].join('/');
    if (key === last) return;
    last = key;
    const aiming = phase === 'aim';
    const g = strip.graphics;
    g.clear();
    const ranks = ['FIRE','SKIP'].map((type,i) => {
      const row = predictTurnOrder(match, 24, type, held);
      const slot = row.findIndex(u => !u.active && u.id === activeUnitId);
      void labels[i].set(aiming ? ((!!pass === !!i ? '▸ ' : '') + t(i ? 'trackPass':'trackFire') +
        ' ' + turnDelay(match, type, held) + '  #' + slot) : '');
      return { row, slot };
    });
    const {row,slot} = ranks[pass ? 1 : 0];
    if (!row.length) return;
    // Keep the other units fixed while inspecting a gap. Only stamp our
    // returning pilot into the sequence once the turn is committed.
    const others = row.slice(1).filter(u => !aiming || u.id !== activeUnitId).slice(0, aiming ? 3 : 5);
    const stride = aiming ? 56 : 39;
    g.lineStyle(3,0x8994b7).moveTo(0,0).lineTo(aiming ? (others.length+0.5)*stride : others.length*stride,0).lineStyle(0);
    pilot(g,row[0],0,true);
    others.forEach((u,i) => pilot(g,u,(i+1)*stride,false));
    if (aiming) {
      const at = (Math.min(slot,4)-0.5)*stride;
      const c = pass ? CYAN : GOLD;
      g.lineStyle(2,c).beginFill(INK).drawRoundRect(at-9,-12,18,24,4,4).endFill().lineStyle(0);
      g.beginFill(PAPER).moveTo(at-6,-21).lineTo(at+6,-21).lineTo(at,-15).endFill();
      if (slot>4) g.lineStyle(2,PAPER).moveTo(at-3,-5).lineTo(at+3,0).lineTo(at-3,5).lineStyle(0);
    }
  };
}
