import { HEROINE_IDS } from './cast.mjs';
// Atlas order is shared with campus-art and the photo album.
export const stops = ['lanterns','coast','arcade','karaoke','springs','wheel','xmas','commencement'];
export const trips = {
  lanterns: {
    name:['夜市撈魚','Night market'], light:'night', motif:'cat', cost:15, need:0,
    intro:['糖葫蘆的糖衣還燙著。她遞給我三支紙網，自己卻把雙手背在身後。','The candied fruit is still hot. She hands me three paper nets, then hides her hands behind her back.'],
    ask:['老闆說，撈到的可以換成吊飾。你想掛在哪裡？','We can trade our catch for a charm. Where would you hang it?'],
    choices:[
      [['一人一半，掛在書包上。','Matching charms on our bags.'],['那我明天要檢查喔。忘了掛的人請喝冬瓜茶！','I’ll check tomorrow! Whoever forgets buys winter melon tea.']],
      [['先借妳掛，我就有理由見妳。','Lend it to you so I have to visit.'],['還要找理由喔？笨蛋，我明天也想見你啊。','You still need a reason? Silly, I want to see you tomorrow too.']]],
    extra:['她偷偷買下那對小魚。後來我才發現，兩條尾巴靠在一起是顆心。','She buys both little fish in secret. Only later do I see the tails form a heart.'],
  },
  coast: {
    name:['海邊煙火','Fireworks'], light:'night', motif:'whale', cost:25, need:1,
    intro:['海風把兩瓶彈珠汽水吹得叮噹作響。煙火升空前，她湊到我耳邊。','The marbles click in our soda bottles. She leans close before the fireworks go up.'],
    ask:['等一下我說的話，你如果沒聽清楚，可不可以不要問第二遍？','If the fireworks drown me out, will you promise not to ask me to repeat it?'],
    choices:[
      [['把一邊耳朵靠過去。','Lean in and listen.'],['我說，下次別約大家了。……就你跟我。','I said, don’t invite the others next time. Just us.']],
      [['把自己的心事寫在沙上。','Write my secret in the sand.'],['等一下，先別讓浪沖掉。我想記住你的字。','Wait. Don’t let the tide take it yet. I want to remember your handwriting.']]],
    extra:['最後一束煙火剛好照亮兩個影子。她的手，沒有再鬆開。','The last firework lights up our shadows. Her fingers stay laced with mine.'],
  },
  arcade: {
    name:['騎樓躲雨','Sudden rain'], light:'dusk', motif:'iris', cost:0, need:0,
    intro:['午後雷陣雨把我們困在騎樓。公車一班班過，她卻沒往站牌看。','A downpour strands us beneath the arcade. Bus after bus passes. She never looks up.'],
    ask:['你那把傘……兩個人會不會太擠？','Is your umbrella big enough for two?'],
    choices:[
      [['把傘往她那邊挪。','Tilt the umbrella her way.'],['你肩膀都濕了啦。靠過來一點就好。','Your shoulder’s soaked. Just come a little closer.']],
      [['先坐一下，等雨小一點。','Wait together for lighter rain.'],['好。我剛才還偷偷希望，這場雨下久一點。','Good. I was secretly hoping the rain would last a little longer.']]],
    extra:['雨停很久了，我們還坐在同一級台階上。','Long after the rain stops, we’re still sitting on the same step.'],
  },
  karaoke: {
    name:['兩人包廂','Duet night'], light:'night', motif:'keys', cost:30, need:1,
    intro:['她把兩支麥克風擺好，合唱曲卻只點了獨唱的版本。','Two microphones. A single vocal line. She smiles at the screen.'],
    ask:['最後一句有點肉麻，你要不要幫我唱？','The last line is a bit cheesy. Will you sing it for me?'],
    choices:[
      [['看著她唱完。','Sing it looking at her.'],['犯規。你剛剛根本沒看字幕。','Unfair. You didn’t even look at the lyrics.']],
      [['把伴奏轉小，等她一起。','Turn it down for a duet.'],['你慢半拍，我也慢半拍，怎麼就合上了？','We were both late. How did we end up exactly in time?']]],
    extra:['門外傳來掌聲。她笑著按下重唱，這次把椅子拉近了。','Applause outside. Laughing, she queues it again and pulls her chair closer.'],
  },
  springs: {
    name:['北投足湯','Beitou springs'], light:'dusk', motif:'sakura', cost:20, need:2,
    intro:['山裡的霧爬上木廊。我們捲起褲管，腳尖在足湯裡碰了一下。','Mist drifts through the pavilion. We roll up our cuffs. Our toes brush under the water.'],
    ask:['你怎麼突然不說話？是在數腳趾頭嗎？','Why so quiet? Counting your toes?'],
    choices:[
      [['我在想，今天能不能慢一點。','I wish today would slow down.'],['那就晚一班車回去。我的肩膀借你靠。','Let’s take the later bus. Here, lean on me.']],
      [['跟著水波輕輕打拍子。','Tap a rhythm on the water.'],['原來你也會緊張喔。那我放心了。','So you get nervous too. That’s a relief.']]],
    extra:['她用指尖在起霧的玻璃上，寫了一個只有我們懂的稱呼。','Her fingertip traces a private nickname on the fogged glass.'],
  },
  wheel: {
    name:['摩天輪頂','Skyline'], light:'dusk', motif:'moon', cost:35, need:2,
    intro:['車廂升到城市的燈火之上。她攤開掌心，放著兩張還沒撕開的票。','Above the city lights she opens her hand. Two tickets, still joined together.'],
    ask:['如果到最上面剛好停住，你會不會害怕？','Would you be scared if it stopped right at the top?'],
    choices:[
      [['伸出手，讓她決定。','Hold out my hand and wait.'],['手借我。到下面也先別放開。','Lend me your hand. Keep holding on when we reach the ground.']],
      [['跟她一起找學校的燈。','Look for campus lights.'],['那裡是我們第一次遇見的地方。好小喔。','That’s where we met. It looks so tiny from here.']]],
    extra:['她把票根翻過來。背面早就寫好了下一次的日期。','She flips the tickets over. Our next date is already written on the back.'],
  },
  xmas: {
    name:['聖誕點燈','Tree lighting'], light:'night', motif:'fox', cost:10, need:3,
    intro:['社團的冬日市集提前點燈。她拆開圍巾，像是在等我發現什麼。','The winter market lights up early. She unrolls a scarf as if waiting for me to notice something.'],
    ask:['有點太長了。你要不要幫忙試一下？','It’s a little long. Help me try it on?'],
    choices:[
      [['接過另一端。','Take the other end.'],['走慢一點。我們現在只能走同樣的速度了。','Slower! We have to walk at the same speed now.']],
      [['幫她重新繫好。','Tie it snugly for her.'],['禮物藏在最後一圈。你差一點就錯過了。','The present’s in the last fold. You almost missed it.']]],
    extra:['手寫的小卡只寫了半句。後半句，她低聲唸給我聽。','The card stops halfway through a sentence. She whispers the rest.'],
  },
  commencement: {
    name:['鳳凰花季','Graduation'], light:'day', motif:'wings', cost:0, need:4,
    intro:['替畢聯會試拍的最後一張照片，她脫下借來的學士帽，問起真正畢業的那天。','At the end of the graduation rehearsal she takes off the borrowed cap and asks about the real day.'],
    ask:['以後沒了課表，我們還會常常遇到嗎？','When we no longer share a timetable, will we still run into each other?'],
    choices:[
      [['到時候，我會特地來找妳。','I’ll come looking for you.'],['那我也會。這次換我先傳訊息。','So will I. This time I’ll text first.']],
      [['給她看兩人第一張照片。','Show her our first photo.'],['那時候站得好遠。現在呢？再靠近一點。','We stood so far apart then. Now? Come a little closer.']]],
    extra:['快門響起的瞬間，她替我撥掉肩上的花瓣。相片裡，兩個人都在笑。','As the shutter clicks, she brushes a petal off my shoulder. We are both laughing.'],
  },
};

export function restoreTrips(s) {
  for (const id of HEROINE_IDS) {
    const g=s.girls[id];
    if(!g?.trips) continue;
    const valid={};
    for(const key of stops) {
      const p=g.trips[key];
      if(![0,1].includes(p?.reply) || !Number.isInteger(p.day) || p.day<1 || p.day>s.day) continue;
      valid[key]={day:p.day,reply:p.reply,extra:!!p.extra,score:[1,2,3].includes(p.score)?p.score:0};
    }
    g.trips=valid;
  }
}
