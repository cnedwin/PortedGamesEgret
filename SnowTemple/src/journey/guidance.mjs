const tasks = { escort: '靠近驿灯同行', intercept: '击退截兵', signal: '守灯或先斩弓手',
  beacons: '点亮两岸灯', ferry: '避火登船', seals: '击破盾阵', arrows: '击破箭阵' };

// Directions use the same fixed world axes as the combat movement stick.
// Never point into a locked formation or towards a hidden letter.
export function journeyGoal({ journey: j, hero, foes }, t) {
  const label = tasks[j.objective];
  if (!label) return ['', ''];
  if (j.objective === 'intercept') {
    let alive = 0;
    for (const foe of foes) if (foe.state !== 'dead') alive++;
    return [label, t('余敌') + ' ' + alive];
  }
  let d = Infinity, target;
  for (const point of j.markers) {
    if (point.kind === 'letter' || point.complete || !point.active) continue;
    const range = Math.hypot(point.x - hero.x, point.z - hero.z);
    if (range < d) { d = range; target = point; }
  }
  if (!target) return [label, ''];
  const dx = target.x - hero.x, dz = target.z - hero.z;
  const arrow = Math.abs(dx) > Math.abs(dz) ? dx > 0 ? '→' : '←' : dz > 0 ? '↓' : '↑';
  const range = d > target.r ? arrow + ' ' + Math.ceil(d) + 'm · ' : '';
  let info = Math.floor(100 * target.progress) + '%';
  if (j.objective === 'signal') info = t('灯危') + ' ' + Math.floor(100 * j.exposure) + '%';
  if (j.objective === 'beacons') info = t('岸灯') + ' ' + j.order.length + '/2 ' + info;
  return [label, range + info];
}
