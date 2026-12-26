// Advance on play, not a slideshow. Keep the centre clear for combat after
// the opening. Both control schemes use the same Slam action on the ground.
const prompts = {
  leap: [['空中按 Q 砸红灯 · 落地选方向轻点空格','Q on a red lamp · Aim + tap Space on landing'],
    ['下砸红灯 · 落地推摇杆点跳跃','Slam red light · Aim + tap Jump on landing'],
    ['空中按 B 砸红灯 · 落地推摇杆点 A','B on a red lamp · Aim + tap A on landing']],
  launch: [['选方向 · 松开空格','Aim · Release Space'],
    ['推摇杆 · 松开跳跃','Aim · Release Jump'],['推摇杆 · 松开 A','Aim · Release A']],
  move: [['WASD 朝灯笼走 · 玩具自动攻击','WASD to the lights · Toys fire automatically'],
    ['左摇杆追灯 · 玩具自动攻击','Left stick to lights · Toys auto-fire']],
  roll: [['移动时按住 Shift 翻滚点灯','Move + hold Shift to roll into lights'],
    ['移动时按住翻滚点灯','Move + hold Roll to light lamps'],['移动时按住 X 翻滚点灯','Move + hold X to light lamps']],
  bump: [['靠近下一盏按 Q · 肚皮撞加分','Q at the next lamp · Bump bonus'],
    ['靠近下一盏点肚皮撞加分','Tap Bump at the next light'],['下一盏前按 B · 肚皮撞加分','B near a lamp · Bump bonus']],
  jump: [['按住空格再松开 · 试试弹跳','Hold Space and release to bounce'],
    ['按住跳跃再松开 · 试试弹跳','Hold Jump and release to bounce'],['按住 A 再松开 · 试试弹跳','Hold A and release to bounce']],
  release: [['松开起跳！','Release to jump!']],
  slam: [['空中按 Q 下砸 · 范围攻击','Q in midair · Area slam'],
    ['空中点下砸 · 范围攻击','Tap Slam in midair'],['空中按 B 下砸 · 范围攻击','B in midair · Area slam']],
  fight: [['WASD 移动 · 靠近糖果按 Q 肚皮撞','WASD to move · Q to bump candy'],
    ['左摇杆移动 · 靠近糖果点肚皮撞','Left stick · Tap Bump by candy'],
    ['左摇杆移动 · 靠近糖果按 B 撞击','Left stick · B to bump candy']],
  ram: [['移动时按住 Shift 翻滚撞糖果','Move + hold Shift to roll into candy'],
    ['移动时按住翻滚撞糖果','Roll into candy while moving'],['移动时按住 X 翻滚撞糖果','Move + hold X to roll into candy']],
};

// Compact phones have just the gap between the stick and the action buttons.
const compactTouch = {
  leap:['砸灯再跳','Slam + jump'], launch:['选向松手','Aim + let go'],
  move:['摇杆追灯','Find lights'], roll:['按住翻滚','Hold Roll'],
  bump:['肚皮撞灯','Bump lights'], jump:['按住跳跃','Hold Jump'],
  release:['松开起跳','Release!'], slam:['空中下砸','Air slam'],
  fight:['点肚皮撞','Tap Bump'], ram:['翻滚撞糖','Roll to hit'],
};

export function lesson(game, p, touch, pad, zh, compact=false) {
  if (game.state !== 'play' || game.t >= 30 || game.boss || p.down || !p.tricks || p.slamming) return '';
  const run = game.lantern;
  let key;
  if (run && p.lampReady) {
    // The objective panel owns this short window; avoid conflicting advice.
    if (!p.jumpHeld) return '';
    key = 'launch';
  } else if (run && run.chains >= 2) {
    // The first two strings keep their existing onboarding. Use the same
    // single ribbon later, and defer to the gold drum's timing lesson.
    if (run.leaps || run.chains >= 5 || p.combo || p.coach || !run.trail?.length || run.trail[0].gold) return '';
    key = 'leap';
  } else if (run ? run.styles === 7 || p.combo || p.coach
                 : p.tricks.bump && p.tricks.roll && p.tricks.slam) return '';
  else if (p.charge > .15) key = 'release';
  else if (!p.grounded && p.springFlight) key = 'slam';
  else if (run) {
    if (!run.count && !run.chains) key = 'move';
    else if (!run.chains && !(run.styles & 1)) key = 'roll';
    else if (run.count && (run.styles & 1) && !(run.styles & 2)) key = 'bump';
    else if (!(run.styles & 4)) key = 'jump';
  } else if (!p.tricks.bump) key = 'fight';
  else if (!p.tricks.roll) key = 'ram';
  else if (!p.tricks.slam) key = 'jump';
  if (!key) return '';
  if (compact && touch && !pad) return compactTouch[key][zh ? 0 : 1];
  const lines = prompts[key];
  return lines[Math.min(pad ? 2 : touch ? 1 : 0,lines.length-1)][zh ? 0 : 1];
}
