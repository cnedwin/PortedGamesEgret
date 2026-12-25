// The first five real objectives unlock command of the battlefield. Reading a
// lesson never changes the simulation or keeps a second copy of its progress.
import { goalView } from '../core/goals.mjs';
import { beds, residents } from '../core/world.mjs';
import { ECONOMY } from '../data/goods.mjs';

export function handbookOrder(world, placeId, english = false) {
  const goal = goalView(world);
  const place = world.places[placeId];
  if (!place || place.owner !== world.playerSect || !goal || goal.last || goal.step > 5 || world.outcome) return null;
  const text = (zh, en) => english ? en : zh;
  const card = (action, label, detail, data = {}) => ({
    action, data, label: goal.step + '/5 · ' + label, detail,
  });
  if (goal.done) return card('goal-open', text('查看赏赐','Review reward'),
    text('这项要务已完成。领赏后再看下一步，完成五项即可解锁战阵。',
      'Objective complete. Claim your reward to move on. Five objectives unlock Battle.'));
  const progress = goal.now + '/' + goal.wanted;
  switch (goal.id) {
    case 'time':
      return card('guide-run', text('过完首旬','Run ten days'),
        text(`时间进度 ${progress}。点此推进，到期自动暂停。看完江湖消息后点「要务」领银 ${goal.gives.silver} 两。`,
          `Days ${progress}. Run to day 10 and pause. Close the news, then tap Reward to claim ${goal.gives.silver} silver.`));
    case 'recruit': {
      const free = Math.max(0, Math.min(beds(world, placeId), ECONOMY.headcountCap) - residents(world, placeId).length);
      if (!free) return card('guide-go',text('扩建厢房','Expand dorms'),
        text(`门人 ${progress}。本地已无空铺，先给厢房升级，再回招贤榜。`,
          `Pupils ${progress}. No beds left. Upgrade a dorm before recruiting.`), {tab:'build'});
      const waiting=place.applicants.length;
      return card('guide-go',text('招收弟子','Recruit pupils'),
        waiting?text(`门人 ${progress}，有 ${waiting} 人求见。点「会见」查看资质，再决定收徒。满员后点要务领赏。`,
          `Pupils ${progress}, ${waiting} waiting. Meet them, check aptitudes, then admit pupils. Claim your reward at 12.`):
          text(`门人 ${progress}。暂时无人求见，点「快」过几旬再查看招贤榜。`,
            `Pupils ${progress}. No applicants yet. Tap Fast and check the board again in a few weeks.`), {tab:'recruit'});
    }
    case 'build':
      return card('guide-go',text('扩建山门','Improve the seat'),
        text('选择一座建筑，核对银两后点「升至」。也可点「兴建建筑」。完工再点要务领赏。',
          'Choose a building and review the silver cost. Upgrade it or start a new build to earn your reward.'), {tab:'build'});
    case 'master':
      return card('goal-go',text('安排拜师','Choose a teacher'),
        text('选一名弟子，点「拜师」，从掌门或长老中选师父，再行拜师礼。',
          'Choose a pupil, tap Master and select a teacher. Confirm the ceremony.'));
    case 'shop':
      return card('guide-go',text('开设店铺','Open a shop'),
        text(`在「此地」查看收支，留足薪俸再花 ${ECONOMY.shopCost} 两开店。此后每旬都有进项。`,
          `Keep enough for wages. Spend ${ECONOMY.shopCost} silver on a shop for regular income.`),{tab:'here'});
    default: return null;
  }
}
