// The two optional choices travel with the actor and with each saved outfit.
// Empty fields preserve the original painting. No item or stat is awarded.
export const tones = {
  bare: [['原色', 'Bare'], '#d0b9aa', '#f9e8d6','#8b4e46'],
  peach: [['杏桃', 'Peach'], '#eb764e','#ffb678','#8d4132'],
  rose: [['薔薇', 'Rose'], '#d53a6c','#ff9eaf','#811d4b'],
  tea: [['焙茶', 'Tea'], '#b96847','#f5c19e','#632e25'],
  berry: [['桑果', 'Berry'], '#933654','#d881ab','#592947'],
};
export const studs = {
  none: ['原樣','Original'], pearl:['珍珠','Pearl'], drop:['海藍','Lagoon'],
  star:['星芒','Star'], onyx:['曜石','Onyx'],
};
export const signature = {
  hero: ['tea','onyx',['今天，想讓她看到不一樣的我。','Something new for when we meet.']],
  qingge: ['rose','pearl',['珍珠就好。開會時，別太搶眼。','Pearls. Quiet enough for a meeting.']],
  linxia: ['peach','onyx',['這副跑起來不礙事，我喜歡！','I can run in these. Perfect!']],
  wanqing: ['tea','pearl',['嗯，像傍晚的奶茶色。','Like milk tea at sunset.']],
  xinglan: ['berry','onyx',['燈光一暗，黑曜石最亮。','Dim the lights. Watch the onyx shine.']],
  zhiwei: ['tea','drop',['海藍跟我的鏡框，剛好一對。','That blue goes with my frames.']],
  tangmi: ['rose','star',['像草莓糖上撒了小星星！','Stars on strawberry candy!']],
  bailu: ['berry','star',['把今晚的星星也帶去吧。','Let’s take the stars with us.']],
};

export function cleanFinish(raw) {
  const tone = typeof raw?.tone === 'string' && Object.hasOwn(tones,raw.tone) ? raw.tone : 'bare';
  const stud = typeof raw?.stud === 'string' && Object.hasOwn(studs,raw.stud) ? raw.stud : 'none';
  return tone === 'bare' && stud === 'none' ? undefined : { tone, stud };
}

export function setFinish(actor, raw) {
  const finish = cleanFinish(raw);
  if (finish) actor.finish = finish;
  else delete actor.finish;
}
