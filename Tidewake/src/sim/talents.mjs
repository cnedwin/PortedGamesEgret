import { mendHull } from './damage.mjs';

// One companion per passage. Only the eventual receipt can pay silver or trust.
// Capture the rank at departure so a later promotion cannot change this voyage.
const validId = (id) => Number.isInteger(id) && id >= 0 && id < 8;
const tier = (n) => (Number.isInteger(n) ? Math.max(0, Math.min(3, n)) : 0);
const levels = Array.from({ length: 4 }, (_, rank) => ({
  speed: 8 + 2 * rank,
  chart: 18 + 4 * rank,
  radius: 26 + 2 * rank,
  opening: 2.5 + 0.5 * rank,
  sample: 22 + 4 * rank,
  meal: 2 * rank,
  hull: 18 + 4 * rank,
  picture: 6 * rank,
  trust: rank === 3 ? 2 : 1,
  medicine: 27 + 4 * rank,
  sail: 30 + 10 * rank,
}));

export function focus(c, id) {
  const who = validId(id) && c.xp[id] >= 0 && c.training?.away !== id ? id : 0;
  return { id: who, rank: tier(c.training?.rank?.[who]), used: false, silver: 0, trust: 0 };
}

// Upper bounds for validating a receipt, even when an alternate effect paid nothing.
export function rewardCaps(t) {
  const m = levels[tier(t?.rank)];
  if (t?.id === 0) return { silver: m.chart, trust: 0 };
  if (t?.id === 3) return { silver: m.sample, trust: 0 };
  if (t?.id === 5) return { silver: m.picture, trust: m.trust };
  return { silver: 0, trust: 0 };
}

const guided = (t) => t?.id === 1 && !t.used;
export const surveyRadius = (t) => (guided(t) ? levels[tier(t.rank)].radius : 16);
export const surveySail = (t) => (guided(t) ? 0.76 : 0.51);

export function trigger(t, event, obj) {
  if (!t || t.used) return false;
  const bonus = levels[tier(t.rank)];
  switch (t.id) {
    case 0: {
      if (event === 'survey') t.silver = bonus.chart;
      else if (event === 'depart' && obj?.charted) {
        const fleet = obj.voyage?.ships?.filter((ship) => !ship.enemy);
        if (!fleet?.length) return false;
        for (const ship of fleet) ship.topSpeed *= 1 + bonus.speed / 100;
      } else return false;
      break;
    }
    case 1:
      if (event !== 'survey') return false;
      break;
    case 2:
      if (event !== 'duel' || !obj || obj.hp <= 0) return false;
      obj.riposte = bonus.opening;
      break;
    case 3:
      if (event === 'depart' && obj?.spice) t.silver = bonus.sample;
      else if (event === 'duel' && obj) {
        // Finishing the opening bout without dodging forfeits the meal's effect.
        t.firstDuel ??= obj;
        return false;
      } else if (event === 'hurt' && (!t.firstDuel || t.firstDuel === obj) && obj?.hp > 0 && obj.dodgeCd > 0) {
        delete t.firstDuel;
        obj.dodgeCd = 0;
        obj.hp = Math.min(100, obj.hp + bonus.meal);
      } else return false;
      break;
    case 4:
      if (event !== 'damage' || obj?.enemy || !(obj?.hp > 0 && obj.maxHp > 0 && obj.hp / obj.maxHp <= 0.7)) return false;
      mendHull(obj, bonus.hull);
      break;
    case 5:
      if (event !== 'survey') return false;
      t.trust = bonus.trust;
      t.silver = bonus.picture;
      break;
    case 6:
      if (event !== 'hurt' || !(obj?.hp > 0 && obj.hp <= 35)) return false;
      obj.hp = Math.min(100, obj.hp + bonus.medicine);
      break;
    case 7:
      if (event !== 'damage' || obj?.enemy || !(obj?.hp > 0 && obj.sailHp >= 0 && obj.sailHp < 1)) return false;
      obj.sailHp = Math.min(1, obj.sailHp + bonus.sail / 100);
      break;
    default:
      return false;
  }
  t.used = true;
  return true;
}

// The voyage HUD reads this every time it paints.
function descriptions(lang, m) {
  return (
    lang === 'en'
      ? [
          ['Cartography', 'Charted +' + m.speed + '% speed · First survey +' + m.chart + ' S', 'Chart complete'],
          ['Exploration', 'Survey within ' + m.radius + ' m at up to 75% sail', 'Survey complete'],
          ['Fencing', 'Open with a heavy slash within ' + m.opening + ' s', 'Heavy slash ready'],
          [
            'Cooking',
            'Spices +' + m.sample + ' S or reset first dodge' + (m.meal ? ' & heal ' + m.meal : ''),
            'Spiced rice served',
          ],
          ['Shipwright', 'At 70% hull or below, repair ' + m.hull + ' HP', 'Hull patched'],
          [
            'Painting',
            'Survey for +' + m.trust + ' trust' + (m.picture ? ' and +' + m.picture + ' S' : ''),
            'Harbour painted',
          ],
          ['Medicine', 'At 35 HP or below in a duel, heal ' + m.medicine, 'Wound treated'],
          ['Sewing', 'Mend ' + m.sail + '% of the sail on first damage', 'Sail mended'],
        ]
      : [
          ['绘图', '已勘察全舰提速' + m.speed + '%，首次勘察+' + m.chart + '银', '海图已绘成'],
          ['探索', '距青标' + m.radius + '米内，收帆至75%即可勘察', '领港人完成勘察'],
          ['格斗', '接舷开场' + m.opening + '秒内可起手重斩', '重斩已就绪'],
          ['烹饪', '带香料+' + m.sample + '银，否则首场闪避重置' + (m.meal ? '并回' + m.meal + '血' : ''), '香料抓饭已上桌'],
          ['船匠', '当前船耐久≤70%时修复' + m.hull + '点', '船体已修补'],
          ['艺术', '勘察绘港景，信任+' + m.trust + (m.picture ? '、+' + m.picture + '银' : ''), '港景画已完成'],
          ['医术', '接舷生命≤35时回复' + m.medicine + '点', '伤口已包扎'],
          ['缝纫', '船帆首次受损时修补' + m.sail + '%帆面', '船帆已缝好'],
        ]
  ).map(([name, detail, done]) => Object.freeze({ name, detail, done }));
}
const english = levels.map((m) => descriptions('en', m));
const chinese = levels.map((m) => descriptions('zh', m));
export function talentText(id, lang, rank = 0) {
  return (lang === 'en' ? english : chinese)[tier(rank)][validId(id) ? id : 0];
}
