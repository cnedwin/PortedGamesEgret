// Paired campaign strings belong to the simulation data. Renderers pick a
// language at draw time, so switching languages never rerolls a decision.
const pair = (title, en, desc, descEn) => ({ title, en, desc, descEn });
export const CHAPTERS = [
  { ...pair('虹桥晓渡','Rainbow Bridge','守住城门，运抵 3 船粮','Hold the wall and deliver 3 barges'), quota: 3 },
  { ...pair('汴河雨汛','Bian River Flood','运抵 4 船粮，决堤不超过 1 次','Deliver 4 barges with at most 1 breach'), quota: 4 },
  { ...pair('东水门夜守','East Water Gate','运抵 5 船粮，拦下旗舰','Deliver 5 barges and sink the flagship'), quota: 5 }
];
export const OFFICERS = {
  marshal: { ...pair('殿前都虞候','Marshal','擂鼓加快全军攻速','Drums hasten all towers'), skill: '擂鼓', skillEn: 'Drums' },
  steward: { ...pair('转运使','Steward','催漕增银，粮船加速','Hasten barges and collect silver'), skill: '催漕', skillEn: 'Convoy' }
};
export const INCIDENTS = [
  { title: '虹桥夜市开张', en: 'Night market', options: [
    { id: 'levy', ...pair('征商税','Market tax','立得 95 银','Gain 95 silver now') },
    { id: 'pilot', ...pair('雇船工','Boatmen','此后粮船快 25%','Barges move 25% faster') },
    { id: 'guild', ...pair('联商号','Guild','每船多得 22 银','Earn 22 more per barge') }
  ] },
  { title: '巡堤急报', en: 'Dike patrol', options: [
    { id: 'mend', ...pair('补城门','Masons','城防恢复 5 点','Restore 5 wall health') },
    { id: 'dredge', ...pair('疏河床','Dredge','降水 25，侧渠立即可用','Water −25 and reset spillway') },
    { id: 'rope', ...pair('换绞索','Windlass','两闸冷却缩短 5 秒','Gate cooldowns −5s') }
  ] },
  { title: '禁军驰援', en: 'Relief column', options: [
    { id: 'watch', ...pair('添夜哨','Lookouts','全军免受夜色减速','No night penalty') },
    { id: 'guard', ...pair('添守军','Guards','城防上限与现值各加 3','Raise wall health and cap by 3') },
    { id: 'drill', ...pair('演阵法','Drill','全军攻速提升 12%','All towers fire 12% faster') }
  ] },
  { title: '漕司调拨', en: 'Canal treasury', options: [
    { id: 'silver', ...pair('支库银','Treasury','立得 80 银','Gain 80 silver now') },
    { id: 'wrap', ...pair('裹油布','Oilcloth','粮船耐堵多 4 秒','Barges can wait 4s longer') },
    { id: 'lock', ...pair('修侧渠','Drainage','每次分洪多降水 15','Spillway drains 15 more') }
  ] }
];

const weatherNames = { clear: ['晴','Clear'], rain: ['雨','Rain'], storm: ['暴雨','Storm'] };
const lights = { day: ['昼','Day'], dusk: ['暮','Dusk'], night: ['夜','Night'] };
export const labels = {
  weather(c, rate) {
    const [sky, enSky] = weatherNames[c.weather], [light, enLight] = lights[c.light];
    const delta = (rate > 0 ? '+' : '') + Number(rate.toFixed(1));
    const dark = c.light === 'night' && !c.watch;
    return pair(sky + ' · ' + light, enSky + ' · ' + enLight,
      '水位 ' + delta + '/秒' + (dark ? ' · 夜间攻速−15%' : ''), 'Water ' + delta + '/s' + (dark ? ' · Fire rate −15%' : ''));
  },
  gate(i, open, boats, grain, water) {
    const gate = i ? '下闸' : '上闸', name = i ? 'lower' : 'upper';
    return pair((open ? '抬' : '落') + gate, (open ? 'Open ' : 'Shut ') + name,
      (open ? '放' : '拦') + '敌' + boats + ' 粮' + grain + ' · 水位→' + water,
      (open ? 'Free ' : 'Hold ') + boats + ' foes, ' + grain + ' grain · ' + water);
  },
  canal: (water, secs) => pair('开侧渠','Spillway','水位→' + water + ' · 淹纤道' + secs + '秒','Water →' + water + ' · Flood ' + secs + 's'),
  dispatch: (value, wait) => pair('派粮船','Dispatch','到港+' + value + '银 · 耐堵' + wait + '秒','Earn ' + value + ' · Wait ' + wait + 's'),
  dock: (cost, value) => pair('扩码头','Expand', cost ? cost + '银 · 每船得' + value + '银' : '码头已满级', cost ? cost + ' silver · Earn ' + value : 'Fully built'),
  skill: (marshal, boost) => marshal ? pair('擂鼓','Drums','全军攻速+' + boost + '% · 10秒','Fire rate +' + boost + '% · 10s') :
    pair('催漕','Convoy','银+' + boost + ' · 粮船快50% 10秒','+' + boost + ' silver · Speed +50% 10s')
};
