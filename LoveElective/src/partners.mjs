import { HEROINE_IDS } from './data/cast.mjs';
import { DAYS_IN_TERM } from './data/places.mjs';
import { hasProject } from './electives.mjs';

export const plans=[
  [['共用行事曆','Shared calendar'],['手寫邀請卡','Written invitations']],
  [['公開的合照','A public photo'],['夾在書裡的相片','A private print']],
  [['兩杯熱茶','Tea for two'],['晚安便條','A goodnight note']],
  [['兩人份蛋糕','Cake for two'],['生日願望瓶','A birthday wish']],
  [['視訊約會','Video dates'],['編號的信封','Numbered letters']],
  [['同一串鑰匙','Keys on the table'],['窗邊的書桌','A desk by the window']],
];
export const diary=(s,id)=>s.partner===id?s.girls[id]?.heart?.diary??[]:[];
export function restoreDiary(s){
  for(const id of HEROINE_IDS){
    const h=s.girls[id].heart;
    if (!h?.diary)continue;
    if(s.partner!==id||!Array.isArray(h.diary)){delete h.diary;continue;}
    const log=[];
    for(const item of h.diary.slice(0,plans.length)){
      if(!Number.isInteger(item?.day)||![0,1].includes(item?.answer)||
        item.day<(log.length?log.at(-1).day+1:h.day)||item.day>s.day)break;
      log.push({day:item.day,answer:item.answer});
    }
    h.diary=log;
  }
}
// The first date is immediate. A class project and the first two outings
// bring later pages forward, while the final six days never add a delay.
export function pageDay(s,id){
  if(!id || s.partner!==id)return;
  const g=s.girls[id],log=diary(s,id),n=log.length;
  if(n===plans.length)return;
  const shared=Math.min(2,Object.keys(g.trips??{}).length)+(hasProject(s,id)?2:0);
  const day=g.heart.day+[0,2,5,9,14,19][n]-shared;
  return Math.max((log.at(-1)?.day??0)+1,Math.min(day,DAYS_IN_TERM-plans.length+1+n));
}
export function pageHint(s,id) {
  const day=pageDay(s,id);
  if(day>DAYS_IN_TERM)return ['畢業後可到光影集體驗完整番外。','Play the full encore in Films after graduation.'];
  if(day>s.day)return ['第 '+day+' 天再約。出遊或完成作品可以提早。','Next date on day '+day+'. Trips or a project can bring it closer.'];
}
export function nextDate(s,id){
  if(s.finale||!HEROINE_IDS.includes(id)||s.partner!==id)return 'locked';
  const log=diary(s,id);
  if(log.length===plans.length)return 'complete';
  if(pageDay(s,id)>s.day)return 'waiting';
  return log.length;
}
export function celebrate(s,id,no,answer,advance){
  if(!Number.isInteger(no)||nextDate(s,id)!==no||![0,1].includes(answer))return false;
  (s.girls[id].heart.diary??=[]).push({day:s.day,answer});
  s.girls[id].lastDay=s.day;
  advance(s);
  return true;
}

export function direction(log){
  const together=log.filter(d=>d.answer===0).length;
  return together>=4?1:together<=2?2:3;
}
export const homes=[
  ['待寫的明信片','A blank postcard'],['早餐有兩份','Breakfast for two'],
  ['窗邊的兩盞燈','Two reading lamps'],['屋頂上的星期天','Sundays on the roof'],
];
const echoes=[
  [['你把週日圈起來了。我可以在裡面畫一顆心嗎？','You circled Sunday. May I put a heart inside it?'],
    ['我收到你的邀請了。回信藏在你外套口袋，回家才准看。','I got your invitation. Look in your coat pocket when you get home.']],
  [['大家都在問那張合照是誰拍的。我說，是個很會等我的人。','Everyone asks who took our picture. I tell them it was someone who waits for me.'],
    ['今天翻到那張相片，在圖書館差點笑出聲。','I found our photo while reading today. I almost laughed out loud in the library.']],
  [['上次那杯茶，我一口都沒喝。捧著它，才敢把話說完。','I never drank my tea. I held it for the courage to finish what I had to say.'],
    ['那張寫著晚安的紙條，我一直留著。','I kept that little note with your goodnight on it.']],
  [['下次也買一塊就好。你吃不完的那半邊，我最喜歡了。','One slice again next time. Your leftover half is my favorite.'],
    ['願望瓶裡的紙條，等我們畢業再打開，好不好？','Can we wait until graduation to open that wish jar?']],
  [['視訊一接通，你的瀏海總是翹著。好想伸手把它撥好。','Your bangs stick up on our calls. I wish I could reach over and fix them.'],
    ['每封信我都照號碼收好。少了哪一封我都知道。','I filed all your letters in order. I’d know if one went missing.']],
];
export function chapterScript(entry,id,history) {
  if(!history.length)return entry.script;
  const previous=echoes[history.length-1][history.at(-1).answer];
  return [...entry.script.slice(0,3),[id,'smile',...previous],...entry.script.slice(3)];
}

const letters=[
  null,
  ['起晚了。吐司涼掉了，桌上還有一份早餐。她在便利貼上畫了我睡到翹起來的頭髮。','I overslept. There’s cold toast and a second breakfast. On a sticky note she drew my bed hair.'],
  ['我們各有一張書桌。每天最後關燈的人，總能在窗玻璃上看見另一個人留下的愛心。','We each have a desk. The last one to switch off the light sees the other’s heart on the glass.'],
  ['週日，兩張椅子一左一右。她把一邊耳機塞給我，天空慢慢有了配樂。','Sunday. Two chairs side by side. She lends me an earbud, and the sky gets a soundtrack.'],
];
const personal={
  qingge:['我的行事曆只剩一格空白。你想怎麼浪費它？','I have one blank spot left in my planner. How shall we waste it?'],
  linxia:['今天的終點線，就畫在我們家門口吧。','Let’s draw today’s finish line at our front door.'],
  wanqing:['這幅畫的名字，我想了好久。就叫「我們回來了」。','I finally named the painting. “We’re Home.”'],
  xinglan:['我把你找鑰匙的聲音，偷偷錄進新歌的前奏了。','I sampled you looking for the keys. Listen to my new intro.'],
  zhiwei:['我寫的提醒程式只有一行。回家，抱你。','My reminder takes one line. Get home. Hug you.'],
  tangmi:['今天的甜點還差一個步驟。過來，陪我試味道。','One step left before dessert. Come taste it with me.'],
  bailu:['終於有一顆星，從我家的窗戶和你家的窗戶看出去，位置一模一樣。','At last a star is in the exact same place from my window and yours.'],
};
export function comingHome(s,id) {
  const log=diary(s,id);
  if(log.length!==plans.length)return [];
  const ending=direction(log);
  return [['music','heart-'+id],['out'],['bg','room-'+ending,'day'],['n',...homes[ending]],['n',...letters[ending]],
    ...(hasProject(s,id)?[['n','大學一起做的期末作品，還放在書架最顯眼的地方。','Our class project still has pride of place on the shelf.']]:[]),
    ['in',id,'smile'],[id,'shy',...personal[id]],
    ['me',...(log.at(-1).answer?['我把窗邊的位置留給妳了。','I saved you the seat by the window.']:['鑰匙放在桌上。歡迎回家。','Keys on the table. Welcome home.'])],
    ['out'],['bg','after-home','day'],['n','後來，「明天見」變成了「我回來了」。','One day, “see you tomorrow” became “I’m home.”']];
}
