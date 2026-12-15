import { DAYS_IN_TERM } from '../data/places.mjs';
import { NOTES } from '../data/close-notes.mjs';
import { bond } from '../bonds.mjs';

export const headings = {
  meet: ['還沒相識','Not yet met'], post: ['摯友限定','Close friends'], promised:['已約好','Promised'],
  missed:['未接來電','Missed call'], jealous:['收回的訊息','Unsent message'], call:['語音來電','Voice call'],
  secret:['只說給你聽','Between us'], week:['第七天的紀念','One week'], quiet:['悄悄話','Between us'],
};
export function hook(s,id,type) {
  const n=NOTES[id], b=bond(s,id);
  return n[type] ?? ({
    jealous:['我看到你們一起出去了。這樣問很奇怪吧……我們那天，算約會嗎？','I saw you two go out. This may sound odd… was our day together a date?'],
    missed:['你說會來。我坐到警衛來關燈，才發現自己一直留著旁邊那個位子。','You said you’d come. I kept that seat open until the guard turned out the lights.'],
    promised:[`第 ${b.promised+1} 天結束前，一起出遊或在校園約會。\n我會等你。`,`Meet by the end of day ${b.promised+1}. A trip or a campus date will do.`],
    week:['第一次兩個人出去，剛好過了一個禮拜。照片裡的我，怎麼一直在看你？','It’s been a week since our first date. Why am I looking at you in every picture?'],
    quiet:b.secret ? n.secret : b.called ? ['上次跟你講完電話，我把想說的話寫下來了。','I wrote down what I wanted to say after our call.'] : ['晚點聊，好嗎？讓我想一下，下一句該怎麼說。','Talk later? Let me think about what to say next.'],
    meet:['先在校園裡認識她，就能看到她的摯友動態。','Meet her on campus to see her close friends posts.'],
  })[type];
}
export function threadScript(s,id,type) {
  const n=NOTES[id],b=bond(s,id);
  const options = {
    post:s.day===DAYS_IN_TERM ? [
      [['今晚想留一點時間給妳。','I want to save some time for you tonight.'],['那先別走。我想打給你。','Stay a little longer. I want to call you.']],
      [n.quiet,['聽我說就好，等一下接電話喔。','Just listen. Pick up when I call, okay?']],
    ] : [[n.ask,['好啊。明天結束前約我出去，記得喔。','Okay. Take me out by tomorrow night. Promise?']],
      [n.quiet,['你居然記得這種小事。明天可以打給你嗎？','You noticed that little detail. Can I call tomorrow?']]],
    missed:[[['是我失約了。對不起。','I broke my promise. I’m sorry.'],['我想聽的就是這句。下次先跟我說，好嗎？','That’s what I needed to hear. Tell me ahead of time next time?']],
      [['今天先聽妳說。','I’m listening.'],['我才不要再裝作不在意了。','I don’t want to pretend I don’t care anymore.']]],
    jealous:[[['那天我真的很心動。','My heart raced that day.'],['那……你下次可以早點告訴我嗎？','Then… could you tell me sooner next time?']],
      [['先別急著定義我們。','Can we take it slow?'],['好。謝謝你沒有隨便敷衍我。','Okay. Thanks for giving me a real answer.']]],
    call:[[['妳開口，我就有空。','For you? Always.'],['那就別掛，我還想聽一下你的聲音。','Then stay on the line. I want to hear your voice.']],
      [['慢慢說，我在聽。','Take your time.'],['嗯。我好像沒有那麼緊張了。','Mm. I feel less nervous now.']]],
    secret:[[['那我在妳手機裡叫什麼？','What am I in your contacts?'],['「'+n.nickname[0]+'」。只有我可以這樣叫喔。','“'+n.nickname[1]+'.” Only I get to call you that.']],
      [['這是我們兩個的秘密。','Your secret’s safe with me.'],['那我就放心了。我們牽一下手，好不好？','I know. Can I hold your hand?']]],
    week:[[['每週同一天留給妳。','Same day each week?'],['那我把這天圈起來了。','I’ve circled it on my calendar.']],
      [['今天換我看著妳。','Let me look at you today.'],['不要現在啦，我一定臉紅了。','Not now! I’m sure I’m blushing.']]],
  }[type];
  const lead = type==='call' && b.kept ? [['n','她傳來上次碰面的定位。後面多了一顆小小的心。','A pin drops where you met last time, with a little heart.']] : [];
  return [['in',id,type==='missed'||type==='jealous'?'sad':'smile'],...lead,
    ...(n[type] ? [['voice','heart-'+id+'-'+type]] : []),
    [id,type==='post'?'smile':type==='missed'||type==='jealous'?'sad':'shy',...hook(s,id,type)],
    ['pick', options.map(([t,answer],i)=>({t,then:[['me',...t],[id,i?'smile':'shy',...answer]]}))]];
}
