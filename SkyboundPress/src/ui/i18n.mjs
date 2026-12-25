import {BOOKS} from '../i18n.mjs';

export const words={
  pauseAction:['暂停','Pause'],
  restoreSigns:['题签未载入 · 重试','Artwork missing · Retry'], restoring:['重载题签中…','Loading artwork…'],
  title:['云上活字局','Skybound Press'], mark:['S K Y B O U N D    P R E S S','S K Y B O U N D    P R E S S'],
  start:['开　版','Begin'], continue:['续　印','Continue'], book:['选卷','Chapters'], settings:['设置','Settings'],
  pause:['歇一歇','Paused'], back:['返回','Back'], home:['回卷首','Title'], resume:['继续','Resume'],
  retry:['重新开版','Retry'], replay:['重玩','Replay'], next:['下一关','Next'], restart:['再印一卷','Play again'],
  language:['语言','Language'], zh:['简体中文','简体中文'], en:['English','English'],
  sound:['音效','Sound effects'], music:['音乐','Music'], auto:['自动前进','Auto-run'],
  comfort:['舒适镜头','Comfort camera'], ghost:['最佳残影','Best run ghost'], reducedMotion:['减弱动效','Reduce motion'],
  on:['开','On'], off:['关','Off'], warning:['无法保存进度','Progress could not be saved'],
  move:['移动','Move'], jump:['跳跃','Jump'], precision:['慢行','Walk'], chain:['连印','Chain'], path:['行迹','Route'],
  mountain:['山','Hill'], wind:['风','Wind'], checkpoint:['印台已记','Checkpoint'], seal:['收得字印','Seal found'],
  fall:['回到印台','Returning'], result:['落脚成章','Page complete'], best:['最佳用时','Best time'], clock:['本次用时','Time'],
  peak:['最高连印','Best chain'], falls:['落空','Falls'], clear:['一气呵成','Flawless'], select:['选卷','Chapters'],
  control:['方向键选择    Enter 确认','Arrows to select     Enter to confirm'],
  hold:['按住空格跳远','Hold Space to jump farther'], space:['空格','Space'],
  win:['三卷印毕','All volumes complete'], note:['云上短笺','A letter from the clouds'],
  beads:['墨珠','Ink beads'], speed:['速度','Speed'], snag:['撞砚减速','Inkstone · Slowed'],
  trail:['跟着墨珠绕砚，集六颗加速','Dodge inkstones. Collect 6 beads to boost.'],
  hillPath:['山路稳行','Hill path'],windPath:['乘风滑翔','Wind glide'],
  draft:['聚墨疾行','Ink boost'], fork:['← 山路    风道 →','← Hill    Wind →'],
  letters:['跃过砚台拾金字，三字成句得墨翼','Jump for gold type. A line earns a wing.'],
  verse:['墨翼到手','Wing earned'], soar:['展翼凌空','Soaring'], lines:['集句','Lines'],
  again:['有墨翼时，空中再按跳跃','Use a wing to jump again in midair.'],
  wing:['墨翼','Wings'],
  locked:['未解锁','Locked'], found:['字印','Seals'],
};
export const volumes=[['雨后印坊','Rainlit Press'],['夜市灯河','Lantern River'],['天河铜漏','Sky Clock']];
export function textFor(language) {
  const en=Number(language==='en');
  return {
    t:id=>words[id]?.[en]??id,
    name:n=>BOOKS[n][en],
    phrase:n=>BOOKS[n][2+en],
    volume:n=>volumes[n][en],
  };
}
export const ordinal=i=>String(i+1).padStart(2,'0');
export function clock(seconds) {
  const n=Math.max(0,Math.round(seconds*100));
  return String(Math.floor(n/6000)).padStart(2,'0')+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
