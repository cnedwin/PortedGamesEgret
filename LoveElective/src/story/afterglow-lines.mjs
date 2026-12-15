// Two messages per character, in KEEPSAKES side order. A reunion can
// happen at any campus stop, however long the player took to answer.
export const AFTERGLOW = {
  qingge: [
    {
      incoming: ['通行證背面還空著。那天繞的那一大圈，該怎麼記？', 'There’s room on the back of our passes. What do I put down for that long detour?'],
      choices: [
        {
          answer: ['就寫「清歌帶路」。我很喜歡妳挑的那條路。', 'Write “Qingge led the way.” I loved the route you picked.'],
          reply: ['那我得坦白。我在轉角看見你笑，就故意走錯了。', 'Confession. You smiled at the corner, so I took a wrong turn on purpose.'],
          reunion: ['你說喜歡我帶路。我又找了一條岔路，這次要不要跟？', 'You liked having me lead. I found another turn we could miss. Coming?'],
        },
        {
          answer: ['畫一張小地圖吧，回程換我帶妳走。', 'Draw a little map. Let me lead us back next time.'],
          reply: ['可以。我只標了起點，剩下的交給你。', 'All right. I’ve marked the starting point. The rest is up to you.'],
          reunion: ['說好換你帶路的。我連地圖都沒偷看，夠信任你吧？', 'You’re navigating, remember? I haven’t even peeked at the map. How’s that for trust?'],
        },
      ],
    },
    {
      incoming: ['整理假單時才發現，那壺茶回沖了兩次，我卻想不起來是什麼茶。', 'I found our leave slip. We had three pots of tea and I can’t remember the blend.'],
      choices: [
        {
          answer: ['我也忘了。只記得妳說「想你」時，手一直在轉筆。', 'Me neither. I remember you twirling your pen when you said “I missed you.”'],
          reply: ['這麼仔細？還好你沒發現，我差點簽成你的名字。', 'You noticed? Good thing you missed the part where I nearly signed your name.'],
          reunion: ['這次我把筆收起來了。嗯，想你。這樣有比較鎮定嗎？', 'I put the pen away this time. I missed you. Did I look any calmer?'],
        },
        {
          answer: ['再請半天假去喝一次吧。選茶這件事，讓我來煩惱。', 'Let’s take another half day. I’ll worry about picking the tea.'],
          reply: ['那我只負責挑位子。這次想坐你旁邊，可以嗎？', 'I’ll pick our seats, then. Would it be all right if I sat beside you this time?'],
          reunion: ['茶選好了嗎？我想坐你旁邊，這樣我們都看得到窗外。', 'Picked our tea yet? If I sit beside you, we’ll both have a view out the window.'],
        },
      ],
    },
  ],
  linxia: [
    {
      incoming: ['放大那張零點三秒的完賽照，你看！連騎腳踏車的都在看我！', 'Zoom in on our 0.3-second photo! Even the guy on the bike is staring at me!'],
      choices: [
        {
          answer: ['妳再放大一點。我好像笑得比妳還誇張。', 'Zoom in a little more. I think my grin’s even bigger than yours.'],
          reply: ['哇，真的耶！這哪算完賽照，根本是兩個人比誰傻。', 'It is! Some photo finish. We look like we’re trying to out-goof each other.'],
          reunion: ['就是這個笑！欸，先別收回去，我好喜歡你這樣笑。', 'That’s the grin! Hey, don’t hide it. I love it when you smile like that.'],
        },
        {
          answer: ['下次換我喊。妳幫我看一下有沒有腳踏車。', 'My turn to shout next time. You watch for bikes.'],
          reply: ['成交！音量不用跟我拚啦，喊給我一個人聽就好。', 'Deal! You don’t have to be as loud as me. Just loud enough for me to hear.'],
          reunion: ['欸，你說換你喊的喔。要是害羞，我可以站近一點啊！', 'Hey, you said it was your turn to shout. If you’re shy, I can come closer!'],
        },
      ],
    },
    {
      incoming: ['橘色腕帶扣在你背包上之後，我跑完步還是會去摸手腕耶。', 'Ever since I clipped that orange strap to your bag, I finish a run and reach for it.'],
      choices: [
        {
          answer: ['留著跟我擊掌啊，跑多慢都有一個。', 'Save that hand for a high five. You get one no matter how slow you go.'],
          reply: ['真的假的？那我用走的也有嗎？先說喔，我超會散步。', 'Really? Even if I walk? Fair warning, I can walk for miles.'],
          reunion: ['我剛剛一路用走的！來，說好不管多慢都要擊掌的。', 'I walked the whole way! Come on, you promised a high five at any speed.'],
        },
        {
          answer: ['一手一罐運動飲料，這樣就沒手按碼錶了。', 'A sports drink in each hand. No free fingers for the stopwatch.'],
          reply: ['好喔！那你要幫我開拉環。還有，陪我慢慢喝。', 'Okay! You’re on pull-tab duty. And you have to stay while I take my time.'],
          reunion: ['拿兩罐真的沒辦法計時耶。可是少了你，兩罐都不好喝。', 'Two cans really do stop me timing myself. They don’t taste as good without you, though.'],
        },
      ],
    },
  ],
  wanqing: [
    {
      incoming: ['把櫥窗那張速寫夾進畫板，才看見你在嘴角擦了好多次。', 'I slipped your sketch into my drawing board. So many eraser marks by my lips.'],
      choices: [
        {
          answer: ['每次妳看向我，嘴角都會再翹高一點。我追不上。', 'Every time you looked at me, your smile crept up a little. I couldn’t keep up.'],
          reply: ['那我懂了。最後那一筆，剛好是我發現你在看我的時候。', 'Oh. That last stroke was the moment I caught you looking at me.'],
          reunion: ['你看，又翹起來了。只要跟你對上眼，我就當不成模特兒。', 'See? There goes my smile again. I’m a terrible model when you look me in the eye.'],
        },
        {
          answer: ['我有留一張沒擦過的草稿，妳想看看嗎？', 'I kept a first draft with no erasing. Want to see it?'],
          reply: ['想。拿我的草稿跟你交換，上面有七個不一樣的你。', 'Yes. Trade you for one of mine? There are seven different versions of you on it.'],
          reunion: ['交換草稿之前，先跟你說一聲。第七個你，我畫得有點偏心。', 'Before we trade sketches, a warning. I have a soft spot for the seventh you.'],
        },
      ],
    },
    {
      incoming: ['描圖紙上，指尖那一點留白，我試了好幾種顏色。你想看哪一種？', 'I tried a few colors in that gap between our fingertips on the tracing. Want to pick?'],
      choices: [
        {
          answer: ['想看校門口快日落時，影子邊緣那種金色。', 'The gold along the edge of our shadows just before sunset at the gate.'],
          reply: ['你也有看到呀。我以為只有我捨不得那道光。', 'You saw it too. I thought I was the only one who didn’t want that light to fade.'],
          reunion: ['我調出你說的金色了。試了好多次，還是那天的光最漂亮。', 'I mixed that gold you wanted. It took ages, and the light that day was prettier still.'],
        },
        {
          answer: ['留一點透明吧。走到哪裡，就能借那裡的顏色。', 'Leave a little clear space. We can borrow a color wherever we go.'],
          reply: ['好喜歡「借」這個字。那我把描圖紙隨身帶著。', 'I love that word, “borrow.” I’ll carry the tracing with me.'],
          reunion: ['想跟你借個顏色。嗯……你衣服的顏色，放在指尖好好看。', 'Can I borrow a color? Mm… the color you’re wearing looks lovely between the fingertips.'],
        },
      ],
    },
  ],
  xinglan: [
    {
      incoming: ['耳機線那個結，我解開了。結果聽到 B 面最後一秒，還是會往旁邊靠。', 'I untangled the earbuds. Still lean sideways when I hear the last second of the B-side.'],
      choices: [
        {
          answer: ['那一邊先別收起來。我想跟妳再聽一次。', 'Leave one earbud out for me. I’d like to hear it with you again.'],
          reply: ['左耳給你。聽完別急著還，我還有一段沒取名字的。', 'You get the left one. Keep it in. I’ve got another track that needs a name.'],
          reunion: ['左邊那顆我有留。新歌還沒名字，等你聽完再取。', 'Saved you the left earbud. New song’s still untitled. You can name it after you listen.'],
        },
        {
          answer: ['我每次都會跟著笑。妳要不要聽聽看我這邊的版本？', 'I laugh along every time. Want to hear my side of the track?'],
          reply: ['要。別錄，收音再好也沒本人好聽。', 'Yeah. Don’t record it. No mic sounds as good as the real thing.'],
          reunion: ['我來聽你的版本了。糟糕，我好像又要比你先笑。', 'I’m here for your version. Damn. I think I’m going to laugh first again.'],
        },
      ],
    },
    {
      incoming: ['杯墊被咖啡暈開了。第三拍的記號不見了，你還記得怎麼敲嗎？', 'Coffee soaked through the coaster. The mark for beat three is gone. Remember how it goes?'],
      choices: [
        {
          answer: ['記得，前兩下敲桌子，第三下輕到只有妳聽得見。', 'Two taps on the table. Third one so soft only you can hear it.'],
          reply: ['耳朵不錯。第三拍我決定不收進錄音室版本了。', 'Good ear. I’m leaving that third beat off the studio cut.'],
          reunion: ['現場限定的第三拍，要不要來一下？我會貼近一點聽。', 'Feel like playing that live-only third beat? I’ll lean in to listen.'],
        },
        {
          answer: ['要不要換妳敲前兩拍？聽妳的速度，我再進來。', 'Want to tap the first two this time? I’ll follow your tempo and come in on three.'],
          reply: ['那我可能會拖拍。想看你等我給暗號的表情。', 'I might drag it out. I like the look on your face when you’re waiting for my cue.'],
          reunion: ['一、二……你看，就是這個表情。你真的有在等我。', 'One, two… There’s that look. You really waited for me.'],
        },
      ],
    },
  ],
  zhiwei: [
    {
      incoming: ['「我」「也」那兩顆透明鍵帽裝好了。缺一句測試用的話，徵求志願者。', 'The ME and TOO keys are in. Need a volunteer to give me a test sentence.'],
      choices: [
        {
          answer: ['每次手機亮起來，我都有點希望是妳。', 'Every time my phone lights up, I kind of hope it’s you.'],
          reply: ['我也。補充說明，這兩個字是我自己打的，沒用快捷鍵。', 'Me too. For the record, I typed that out. No shortcut.'],
          reunion: ['手機先收好。你希望跳出來的那個人，自己跑來了。', 'Phone away. The person you wanted to pop up came to see you in person.'],
        },
        {
          answer: ['我想把第三顆鍵帽做成「一起」，妳覺得呢？', 'I’d like to make a third key that says TOGETHER. What do you think?'],
          reply: ['我也。等一下，這樣我以後每次打「一起」都會想到你耶。', 'Me too. Wait. Now I’ll think of you every time I type “together.”'],
          reunion: ['「一起」我做了兩顆。你那把鍵盤還有空位嗎？', 'I made two TOGETHER keys. Got a spare spot on your keyboard?'],
        },
      ],
    },
    {
      incoming: ['貼紙上那個三秒倒數，收到一則抱怨。有人嫌太短。嗯，我。', 'One complaint about the three-second countdown on that sticker. Too short. Yes, from me.'],
      choices: [
        {
          answer: ['讓它停在一吧。想好了，再自己按下去。', 'Let it stop at one. Tap when you’re ready.'],
          reply: ['改好了。停在一的時候，可以先偷看一下你的表情嗎？', 'Done. While it’s stuck on one, am I allowed to sneak a look at your face?'],
          reunion: ['還停在一喔。我想好要說什麼了，只是想多看你一下。', 'Still at one. I know what I want to say. I just wanted to look at you a little longer.'],
        },
        {
          answer: ['倒數交給我，我念「三」可以念很久。', 'Let me count. I can stretch “three” out for ages.'],
          reply: ['光想像就很好笑。好啦，你來數，我負責走到你面前。', 'Just picturing that cracks me up. Fine. You count, I’ll walk over to you.'],
          reunion: ['你的「三」可以省了。我一看到你就走過來了，哪等得了。', 'Skip that long “three.” I saw you and came straight over. I couldn’t wait.'],
        },
      ],
    },
  ],
  tangmi: [
    {
      incoming: ['翻到那張「陪我喝完」的點單。偷偷問，冰塊融光了也算喝完嗎？', 'Found my “stay to the last sip” order. Does it count if I let all the ice melt?'],
      choices: [
        {
          answer: ['不算。杯底還有一點水，我還可以多陪妳一下。', 'Nope. There’s still water at the bottom. I get to stay a little longer.'],
          reply: ['好會算喔。那我下次點大杯，你不可以嫌我喝太慢。', 'Clever. I’m ordering a large next time. No complaining if I take forever.'],
          reunion: ['欸，大杯的祕密告訴你。我其實只想喝兩口，其他時間想聽你講話。', 'My secret about ordering a large? Two sips are plenty. I just want to hear you talk.'],
        },
        {
          answer: ['算啊。喝完之後，換我點一份陪我散步。', 'It counts. Then it’s my turn to order a walk with you.'],
          reply: ['這份有兩種喔。邊走邊聊天，或是安安靜靜走在一起。', 'Two ways to serve that. We can talk as we walk, or just walk together in silence.'],
          reunion: ['你點的散步我記得喔。今天我想選安靜的那種，可以嗎？', 'I remember your order for a walk. Could we try the quiet kind today?'],
        },
      ],
    },
    {
      incoming: ['集點卡蓋滿十格了。我是不是也可以換一個，只有你會叫的名字？', 'Ten stamps on the card. Can I trade them for a name only you get to call me?'],
      choices: [
        {
          answer: ['那就叫「我等的人」。這次我先到，換妳回頭。', '“The one I waited for.” I’ll get there first this time. Your turn to look back.'],
          reply: ['抄我的答案喔？好啦，我想聽聽看你念起來是什麼樣子。', 'Stealing my line? Okay, I kind of want to hear how it sounds when you say it.'],
          reunion: ['怎麼辦，你都還沒叫我，我就一直想回頭看你了。', 'Oh no. You haven’t even called my name and I keep wanting to turn around.'],
        },
        {
          answer: ['叫妳「蜜蜜」好不好？我會先看旁邊有沒有人。', 'How about “Mimi”? I’ll check that nobody else is around first.'],
          reply: ['好害羞喔。那你看到我在東張西望，就知道我在等什麼了吧？', 'I’m blushing. So if you catch me looking around, you’ll know what I’m waiting for?'],
          reunion: ['我剛剛在看旁邊有沒有人啦。你還記得要叫我什麼嗎？', 'I was just checking if anyone was around. Remember what you were going to call me?'],
        },
      ],
    },
  ],
  bailu: [
    {
      incoming: ['那張黑紙多了一個小孔，在你掌心亮起來的那顆星……好像是我戳歪了。', 'I found an extra pinhole in the black paper. That star on your palm… I think I slipped.'],
      choices: [
        {
          answer: ['先別補。我想替那顆星取個只有我們知道的名字。', 'Leave it there. I want to give that star a name only we know.'],
          reply: ['叫它「這裡」好嗎？以後你問我在哪裡，我就有答案了。', 'Could we call it “Here”? Then I’ll know what to say when you ask where I am.'],
          reunion: ['這裡。……嗯，是在叫那顆星。也是在跟你說，我在。', 'Here. …Yes, I’m calling our star. And letting you know I’m here.'],
        },
        {
          answer: ['那換我也戳一個小孔好嗎？離妳那顆近一點。', 'May I add a pinhole too? Close to yours.'],
          reply: ['好。紙我收好了，有點期待兩顆星一起亮的樣子。', 'Yes. I’ve kept the paper safe. I’d like to see both stars light up together.'],
          reunion: ['我把黑紙帶來了。你想讓兩顆星，隔幾個指頭那麼遠？', 'I brought the paper. How many fingers apart should our two stars be?'],
        },
      ],
    },
    {
      incoming: ['多洗的那張合照，老闆問我要不要裁掉旁邊的空位。我有點捨不得。', 'The shop asked if I wanted the edges trimmed off our extra print. I couldn’t quite say yes.'],
      choices: [
        {
          answer: ['把空位留給我吧。我想寫下那時候正在想的事。', 'Save that space for me. I’d like to write down what I was thinking then.'],
          reply: ['我也寫。寫好再交換看，這樣……就不會偷改答案。', 'I’ll write mine too. We can trade when we’re done. That way… we can’t cheat.'],
          reunion: ['我的答案寫好了。只有四個字，「他在看我」。你的呢？', 'I wrote mine. Four words. “He’s looking at me.” What about yours?'],
        },
        {
          answer: ['我想留下玻璃上的倒影。那裡的我們靠得更近。', 'I’d keep our reflections in the glass. We’re closer together there.'],
          reply: ['你看得好仔細。……玻璃裡的我，也在偷看你。', 'You noticed. …My reflection is sneaking a look at you, too.'],
          reunion: ['這次我想試試看，不靠玻璃的倒影，也能好好看著你。', 'I’d like to try looking right at you this time, without a reflection to hide behind.'],
        },
      ],
    },
  ],
};
