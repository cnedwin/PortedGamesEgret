// Beacon Orders. Briefings are also used by the opening placard.
export const FRONTIER_WORDS = {
  frontierRuiQing: { zh: '拦道将 · 芮青', en: 'Rui Qing' },
  frontierHanLie: { zh: '夺粮将 · 韩烈', en: 'Han Lie' },
  frontierWeiHeng: { zh: '镇夜将 · 卫衡', en: 'Wei Heng' },
  frontierRelay: { zh: '石门传烽', en: 'Light the beacons' },
  frontierHold: { zh: '赤旗护粮', en: 'Hold the depot' },
  frontierHunt: { zh: '夜袭擒将', en: 'Break the night watch' },
  frontierRelayBrief: {
    zh: '避开芮青的罗网，依次踏入三处光圈，{limit} 秒内出关。',
    en: 'Dodge Rui Qing’s nets. Cross 3 rings in order and exit in {limit} s.'
  },
  frontierHoldBrief: {
    zh: '圈内累计守满 {duration} 秒，受击会暂停计时。{limit} 秒内出关。',
    en: 'Hold the ring for {duration} s in total. Hits pause the hold. Exit within {limit} s.'
  },
  frontierHuntBrief: {
    zh: '击败卫衡，{limit} 秒内出关。他换阵时会召来亲卫。',
    en: 'Defeat Wei Heng and exit in {limit} s. A guard joins when he changes stance.'
  },
  frontierRelayGoal: { zh: '传烽 {n}/{total} · {m} 米 · 剩 {s} 秒', en: 'Beacons {n}/{total} · {m} m · {s} s left' },
  frontierInterrupted: { zh: '受击暂缓 {n}/{total} 秒 · 剩 {s} 秒', en: 'Interrupted {n}/{total} s · {s} s left' },
  frontierHoldGoal: { zh: '守粮中 {n}/{total} 秒 · 剩 {s} 秒', en: 'Holding {n}/{total} s · {s} s left' },
  frontierReturn: { zh: '入圈守粮 {n}/{total} 秒 · {m} 米 · 剩 {s} 秒', en: 'Enter ring {n}/{total} s · {m} m · {s} s left' },
  frontierHuntGoal: { zh: '击败卫衡 · {m} 米 · 剩 {s} 秒', en: 'Defeat Wei Heng · {m} m · {s} s left' },
  frontierExit: { zh: '直奔关门 · {m} 米 · 剩 {s} 秒', en: 'Reach the gate · {m} m · {s} s left' },
  frontierExpired: { zh: '逾期', en: 'Time up' },
  frontierTimeout: { zh: '军令逾期，未能及时出关', en: 'Time ran out before you reached the gate' },
  missionProgress: { zh: '烽火已燃，赶往下一处', en: 'Beacon lit. Head to the next ring.' },
  missionWave: { zh: '敌军来援', en: 'Enemy reinforcements' },
  missionComplete: { zh: '体力回满，直奔关门！', en: 'Stamina restored. Run for the gate!' }
};
