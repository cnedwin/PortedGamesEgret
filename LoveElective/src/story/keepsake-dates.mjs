// A keepsake is earned by meeting twice in the same term. Each answer leads
// to a different second destination. Either route can be taken in a later term.
import { rememberLook } from '../lookbook.mjs';
import { DATE_SPOTS } from '../data/places.mjs';

const DATES = {
  qingge: {
    opening: ['清歌把行事曆給我看。整頁只有一格空白，旁邊打了鉛筆問號。', 'Qingge shows me her calendar. There is one blank square, marked with a question mark in pencil.'],
    question: ['誰准你偷看下週的？……好啦。那格要怎麼填，你說。', 'Who said you could look at next week? …All right. What should I put there?'],
    echo: ['那天預算會，你就敢改我的表了。今天只許改這一格。', 'You had the nerve to edit my budget that day. Today you get one square.'],
    routes: [
      {
        ask: ['「寫散會。散會了才能一起慢慢走。」', '“Write ‘adjourned’. Then we can take the long way home.”'],
        reply: ['那就在校門等我。散會之後，請叫我清歌。', 'Meet me at the gate. After the meeting, just call me Qingge.'],
        spot: 'gate',
        reveal: ['她在兩張小卡上蓋了「散會」，又劃掉自己那張的離校時間。', 'She stamps two little cards ADJOURNED, then crosses out the departure time on hers.'],
        invitation: ['走到轉角就要放手。……如果你想繞一圈，前面還有一條路。', 'We let go at the corner. …There’s another path if you’d like a longer walk.'],
        name: ['沒有離校時間的通行證', 'Open-ended gate pass'],
        ink: ['散會以後，還是想見你。', 'I want to see you after the meeting, too.'],
        finale: ['今天散會了。轉角那條路，我還想再走一遍。', 'Meeting adjourned. I’d like to walk that long way home again.'],
      },
      {
        ask: ['「寫請假。妳也值得有一個下午放空。」', '“A day off. You deserve an afternoon to yourself.”'],
        reply: ['可以。但我要找個人陪我放空。咖啡店靠窗，行嗎？', 'Fine. I do want company, though. The window table at the café?'],
        spot: 'cafe',
        reveal: ['茶已經回沖兩次了。她把一張手寫假單順著桌面推給我。', 'We’re on our third pot of tea when she slides a handwritten leave slip across the table.'],
        invitation: ['事由我填了「想你」。你有意見的話，趁我還沒簽名。', 'I put “missing you” under Reason. Object now, before I sign.'],
        name: ['會長的半日假單', 'Half-day leave slip'],
        ink: ['准假。兩人都到，才算數。', 'Approved. Both of us must attend.'],
        finale: ['那張假單我又印了一份。下學期的第一天，留給我好不好？', 'I printed another slip. Can I have the first day of next term?'],
      },
    ],
    close: [
      [['「我有個要求，以後妳先約我。」', '“One condition. You ask me out next time.”'], ['那我現在就約。明天中午，你有空嗎？', 'Then let me ask now. Are you free for lunch tomorrow?']],
      [['「這格，讓我們一起簽名吧。」', '“Can we both sign here?”'], ['你的字靠過來一點。嗯……這樣比較好看。', 'Write a little closer to my name. Mm… that looks better.']],
    ],
  },
  linxia: {
    opening: ['林夏亮出碼錶。螢幕上跳著一串數字，從我坐到她身邊就開始了。', 'Lin Xia holds up her stopwatch. It has been running since I sat down beside her.'],
    question: ['猜猜看，我這次在計什麼？答錯的人下次要陪我。', 'Guess what I’m timing. Get it wrong and you owe me another outing.'],
    echo: ['上次你叫我休息，我真的有聽。今天不計跑步。', 'I did rest when you asked me to. I’m not timing a run today.'],
    routes: [
      {
        ask: ['「從我見到妳，到說出我想妳。」', '“How long it takes me to say I missed you.”'],
        reply: ['犯規！這樣我哪有時間準備。下次在校門口，換我先講！', 'Foul! I wasn’t ready. Meet me at the gate. I get to go first next time!'],
        spot: 'gate',
        reveal: ['還隔著整條櫻花道，林夏就對我喊了一聲。路過的腳踏車也煞住了。', 'Lin Xia calls out from the far end of the path. Even a passing cyclist stops.'],
        invitation: ['我、想、你！零點三秒。你現在要怎麼贏我？', 'I! Missed! You! Point three seconds. How are you going to beat that?'],
        name: ['零點三秒的完賽照', 'Photo finish · 0.3 s'],
        ink: ['一看到你，我就想喊。', 'I see you and I have to shout.'],
        finale: ['今天你起跑比我快。那次校門口的零點三秒，還算我贏吧？', 'You got a head start tonight. I still hold the gate record, right?'],
      },
      {
        ask: ['「妳能忍多久，不把今天排成訓練？」', '“How long can you go without turning this into practice?”'],
        reply: ['被發現了喔。下次上天台，我連碼錶都不帶。', 'You caught me. Next time, the roof. I’ll leave the stopwatch behind.'],
        spot: 'rooftop',
        reveal: ['兩罐運動飲料排在矮牆上，林夏把手上空空的錶帶扣到我背包上。', 'Two sports drinks sit on the low wall. Lin Xia clips the empty watch strap to my bag.'],
        invitation: ['我今天沒有地方要趕。你願不願意……陪我混一下？', 'I’ve got nowhere to be today. Would you… do nothing with me for a while?'],
        name: ['沒有錶的橘色腕帶', 'An empty orange watchband'],
        ink: ['這一圈，可以慢慢來。', 'We can take this lap slowly.'],
        finale: ['背包那條腕帶還在耶。等一下陪我去放空，說好不計時。', 'You still have my watchband. Come waste a little time with me after this. No clocks.'],
      },
    ],
    close: [
      [['「好啊，今天都聽妳的。」', '“All right. You call the shots today.”'], ['那你坐過來啦。隔那麼遠，要我喊到沙啞喔？', 'Then scoot over here. Do you want me to shout myself hoarse?']],
      [['「那妳要答應我，累了可以說。」', '“Promise you’ll tell me if you get tired.”'], ['現在就累了。借我靠一下？一下下就好。', 'I’m tired right now. Can I lean on you? Just for a minute.']],
    ],
  },
  wanqing: {
    opening: ['晚晴遞給我一個紙做的取景框。透過去看，世界剛好只剩她一個人。', 'Wanqing hands me a paper viewfinder. She fits perfectly inside the frame, all by herself.'],
    question: ['如果這張圖只能留下一樣東西，你想留下什麼？', 'If you could keep just one thing in this picture, what would you choose?'],
    echo: ['有你幫我洗調色盤，這次我想試一個會出錯的構圖。', 'You offered to wash my palette. I’m going to try a composition that might go wrong.'],
    routes: [
      {
        ask: ['「留下妳。也換我畫妳一次。」', '“You. Let me draw you for a change.”'],
        reply: ['商店街的玻璃窗可以當鏡子。我想知道你看到的我，跟我看到的一不一樣。', 'The shop windows make good mirrors. I wonder if you see the same girl I do.'],
        spot: 'street',
        reveal: ['我把速寫貼上櫥窗，歪歪的線條跟她的倒影疊在一起。', 'I hold my sketch against the glass. My crooked lines settle over her reflection.'],
        invitation: ['奇怪，這張嘴明明畫歪了。怎麼會比我照鏡子的時候還像我？', 'That mouth is crooked. How come it looks more like me than my reflection?'],
        name: ['櫥窗裡的鉛筆畫', 'A sketch in the window'],
        ink: ['原來我在你旁邊，是這樣笑的。', 'So this is how I smile around you.'],
        finale: ['偷告訴你，那張歪掉的速寫，一直放在我的畫板裡。', 'A secret. That crooked sketch has been tucked inside my drawing board all this time.'],
      },
      {
        ask: ['「把框轉過來。我要留我們兩個的影子。」', '“Turn it around. I want our shadows.”'],
        reply: ['那去校門口好不好？那裡的光，會把兩個人拉得好近。', 'How about the gate? The light there draws two people so close together.'],
        spot: 'gate',
        reveal: ['她把兩道影子拓在描圖紙上，筆尖停在我們快碰到的手指。', 'She traces our shadows onto translucent paper and pauses where our fingers almost meet.'],
        invitation: ['這裡我想留白。你願意幫我補完嗎？', 'I’d like to leave this bit blank. Would you finish it for me?'],
        name: ['兩道影子的描圖紙', 'Two shadows on tracing paper'],
        ink: ['這一小格，留給你。', 'This little space is yours.'],
        finale: ['那張描圖紙對著星光看，兩個人會靠得更近。等一下給你看。', 'Hold our tracing up to the stars and the two figures draw closer. I’ll show you later.'],
      },
    ],
    close: [
      [['「讓我再看妳一下，好嗎？」', '“Can I look at you a little longer?”'], ['可以。只是……你也不准躲，我在記你的表情。', 'Yes. But don’t look away. I’m memorising your face, too.']],
      [['「可以牽妳的手嗎？」', '“May I hold your hand?”'], ['可以呀。左手給你，右手我還想畫。', 'Of course. Take my left. I still want to draw with my right.']],
    ],
  },
  xinglan: {
    opening: ['星瀾塞給我一邊耳機。副歌唱到一半忽然斷了，只剩下她很輕的一聲笑。', 'Xinglan offers me one earbud. Halfway through the chorus, the music cuts out. All I hear is a tiny laugh.'],
    question: ['這是昨天的練團檔。那一秒，留還是剪？', 'Yesterday’s rehearsal. That one second. Keep it or cut it?'],
    echo: ['你上次蹲下來幫我收線的時候，錄音還開著。', 'When you knelt down to coil those cables with me, the recorder was still on.'],
    routes: [
      {
        ask: ['「留著。我第一次聽妳這樣笑。」', '“Keep it. I’ve never heard you laugh like that.”'],
        reply: ['給你聽就好。下次上天台，耳機帶著。', 'Only you get to hear it. Bring the earbuds to the roof next time.'],
        spot: 'rooftop',
        reveal: ['風把耳機線吹得打了結。她沒解開，只把肩膀挪近了一點。', 'The wind tangles the cord. She leaves the knot alone and edges her shoulder closer.'],
        invitation: ['我把那一秒剪到最後。現在這首歌，只有你聽過完整版。', 'I moved that second to the very end. You’re the only one who’s heard the full song.'],
        name: ['只有一份的 B 面', 'A one-copy B-side'],
        ink: ['最後那秒，別給別人聽。', 'Keep that last second to yourself.'],
        finale: ['等一下別急著走。我想當面唱一次，你那個版本。', 'Stick around. I want to sing your version for you, in person.'],
      },
      {
        ask: ['「空一拍。讓我敲個節奏進去。」', '“Leave a beat open. Let me tap something in.”'],
        reply: ['膽子很大喔。咖啡店見，桌面借你當鼓。', 'Bold. Meet me at the café. You can drum on the table.'],
        spot: 'cafe',
        reveal: ['我照她寫在杯墊上的記號輕敲兩下。她無聲地把手掌墊在第三拍的位置。', 'I tap twice, following the marks on the coaster. She slides her palm under my fingers on the third beat.'],
        invitation: ['這拍要輕一點。我想收進下一首歌裡。', 'Softly, on this beat. I want it on my next track.'],
        name: ['第三拍的手寫杯墊', 'The third-beat coaster'],
        ink: ['第一首一起寫的歌。', 'Our first song together.'],
        finale: ['剛才台下有人跟著敲了兩下。第三拍我只聽得到你。', 'The crowd tapped along twice. On the third beat, all I could hear was you.'],
      },
    ],
    close: [
      [['「再來一次，我想記住。」', '“Once more. I want to remember.”'], ['這次靠近一點。外面的聲音太多了。', 'A little closer this time. It’s noisy out there.']],
      [['「我保證不外流。」', '“I promise it stays between us.”'], ['你本人可以常來。檔案就免了。', 'You can come by as often as you want. Leave the files at home.']],
    ],
  },
  zhiwei: {
    opening: ['知微把手機朝下蓋在膝上。我剛瞄到一個只有兩個按鈕的小程式。', 'Zhiwei flips her phone face down. I catch a glimpse of an app with just two buttons.'],
    question: ['我在做約人出門的工具。對方一直沒答應，按鈕要叫什麼？', 'I’m making an app for asking someone out. What should the buttons say if they haven’t said yes yet?'],
    echo: ['你說要當我的隊友。好，這個介面交給你。', 'You said you’d be my teammate. Fine. You handle this screen.'],
    routes: [
      {
        ask: ['「一起按。妳也可以緊張一下。」', '“Press together. You get to be nervous, too.”'],
        reply: ['兩個按鍵，這個我會做。商店街那間鍵盤店，陪我挑零件。', 'Two keys. I can do that. Come pick out parts with me at the keyboard shop.'],
        spot: 'street',
        reveal: ['她挑了兩顆透明鍵帽，一顆寫「我」，一顆寫「也」。', 'She picks out two clear keycaps. One says ME. The other says TOO.'],
        invitation: ['你先說一句話。我要測試能不能用這兩個字回你。', 'Say something first. I need to test if these are enough to answer you.'],
        name: ['透明鍵帽「我也」', 'A pair of “Me too” keys'],
        ink: ['按下去之前真的會緊張。', 'I really do get nervous before I press it.'],
        finale: ['今天沒帶鍵盤。我也……算了，我還是想親口說。', 'I left my keyboard at home. Me too… Actually, I’d rather say it aloud.'],
      },
      {
        ask: ['「留一個『我想一下』。我可以等。」', '“Add ‘let me think’. I can wait.”'],
        reply: ['那你……走到校門口再看手機。我會傳一個測試版給你。', 'Then… check your phone at the gate. I’ll send you a test build.'],
        spot: 'gate',
        reveal: ['手機跳出通知。「我想一下」的按鈕底下，有一個小小的倒數。三、二、一。', 'A notification appears. Under LET ME THINK a tiny counter ticks down. Three, two, one.'],
        invitation: ['別看螢幕了啦。我本人都到你面前了，答案還看不出來喔？', 'Look up already. I came all this way to stand right here. What do you think my answer is?'],
        name: ['倒數三秒的測試貼紙', 'Three-second beta sticker'],
        ink: ['我想好了。下次也約我。', 'I’ve thought it over. Ask me again.'],
        finale: ['這次不用倒數了。你慢慢講，我在聽。', 'We can skip the countdown. Take your time. I’m listening.'],
      },
    ],
    close: [
      [['「我現在很開心。」', '“I’m really happy right now.”'], ['我也……可以，測試通過。你不要一直笑！', 'Me too… Okay. Test passed. Stop grinning!']],
      [['「我還想跟妳單獨出來。」', '“I want to go out again. Just us.”'], ['我也。那個，這句我有存起來。', 'Me too. And, um… I saved what you just said.']],
    ],
  },
  tangmi: {
    opening: ['唐蜜從口袋裡抽出一張集點卡。九格蓋滿了，最後一格寫著「今天休假」。', 'Tang Mi produces a loyalty card. Nine stamps already. The last space says DAY OFF.'],
    question: ['客人，最後一點可以換一個願望。你想換什麼？', 'One last stamp buys you a wish, dear customer. What’s it going to be?'],
    echo: ['上次你說，我不想笑就不用笑。那我今天，真的要休假喔。', 'You said I didn’t have to smile. I think I’ll take you up on that today.'],
    routes: [
      {
        ask: ['「換妳坐下。下次我端飲料給妳。」', '“A seat for you. I’ll bring the drinks next time.”'],
        reply: ['那我點咖啡店最難的那杯。想好了再告訴你。', 'Then I’ll order the hardest drink at the café. I’ll tell you when I’ve decided.'],
        spot: 'cafe',
        reveal: ['她穿過熟悉的吧檯，第一次坐到我對面。點單紙上只有「陪我喝完」。', 'For once, she walks straight past the counter and sits across from me. Her order says STAY UNTIL I FINISH.'],
        invitation: ['我會喝得很慢很慢。你願意接這張單嗎？', 'I take a very, very long time to finish a drink. Still want this order?'],
        name: ['打烊後的手寫點單', 'A handwritten order'],
        ink: ['陪我喝完，續杯也算。', 'Stay to the last sip. Refills count.'],
        finale: ['我還欠你一杯。等我打烊，坐到我旁邊來。', 'I owe you a drink. When I close up, come sit next to me.'],
      },
      {
        ask: ['「想聽妳叫我的時候，少一聲客人。」', '“Just once, call me something other than ‘customer’.”'],
        reply: ['新稱呼要試用喔。下次在校門等我，記得回頭。', 'I’ll need a trial run. Wait for me at the gate next time, and remember to turn around.'],
        spot: 'gate',
        reveal: ['校門口傳來一聲「欸」。我沒轉頭，她又小聲補了一句「我等的人」。', '“Hey,” I hear at the gate. I don’t turn. More softly, she tries, “The one I’ve been waiting for.”'],
        invitation: ['還不回頭？我要把這個稱呼收回去了喔。', 'Still won’t turn around? I might just take it back.'],
        name: ['蓋滿十格的集點卡', 'Ten stamps'],
        ink: ['兌換人，今天只等你。', 'Redeemable by the one I waited for.'],
        finale: ['欸，我等的人。你今天回頭好快喔。', 'Hey, the one I’ve been waiting for. You turned around so quickly today.'],
      },
    ],
    close: [
      [['「收到。今天就陪妳到最後。」', '“Got it. I’m staying until the end.”'], ['小指頭借我。你都答應了，我要打勾勾。', 'Give me your little finger. You said yes, and I want a pinky promise.']],
      [['「可以再說一次嗎？我想記住妳的聲音。」', '“Say it again? I want to remember your voice.”'], ['……你害我忘詞了啦。這次是真的。', '…You made me forget my lines. For real, this time.']],
    ],
  },
  bailu: {
    opening: ['白露讓我在她的底片袋上寫日期。裡面最後一格還沒拍。', 'Bai Lu asks me to date the little film envelope. There’s one exposure left.'],
    question: ['最後一張……留給什麼好？', 'The last frame… what should we save it for?'],
    echo: ['社團的照片都拍好了。最後這一張，想留給我們。', 'The club photos are done. I’d like to save this last one for us.'],
    routes: [
      {
        ask: ['「留給天台。拍一顆我們都沒看過的星。」', '“The rooftop. A star neither of us has seen.”'],
        reply: ['如果有雲，也來好嗎？我會帶另一種星星。', 'Come even if it’s cloudy? I’ll bring another kind of star.'],
        spot: 'rooftop',
        reveal: ['白露把一張戳滿小孔的黑紙罩在小燈上。整座城市的星星落在我手心。', 'Bai Lu slips a sheet of pierced black paper over a tiny light. A city of stars settles on my palm.'],
        invitation: ['這顆剛剛才有。你把手攤開，我們一起看。', 'This one just appeared. Open your hand. Let’s look together.'],
        name: ['掌心星圖', 'A constellation in your palm'],
        ink: ['星星離我，只有一隻手那麼遠。', 'The stars are a hand’s breadth away.'],
        finale: ['把手借我。今天不用燈，我也找得到那顆星。', 'May I borrow your hand? I can find that star without a lamp tonight.'],
      },
      {
        ask: ['「拍我們等照片洗好的樣子。」', '“Us, waiting for the photos to develop.”'],
        reply: ['那要用兩台相機。……我有。下次在商店街碰面。', 'We’d need two cameras. …I have two. Meet me at the shops next time.'],
        spot: 'street',
        reveal: ['取件時才發現，她把店門口相機的快門交給老闆按了。照片裡，我們在偷看對方。', 'At pickup I discover she handed a camera to the shopkeeper. In the print, we’re both sneaking a look at each other.'],
        invitation: ['我以為……只有我在偷看。可以各留一張嗎？', 'I thought… I was the only one peeking. Can we keep one copy each?'],
        name: ['多洗一張的合照', 'A second print for two'],
        ink: ['沒有看鏡頭的這張，我最喜歡。', 'The one where we both looked away is my favourite.'],
        finale: ['我的那張照片放在星圖裡。你的呢？', 'My copy is inside my star chart. Where did you keep yours?'],
      },
    ],
    close: [
      [['「好。這一刻，我也想留下來。」', '“Yes. I want to keep this moment, too.”'], ['你先別動。……好了，記住了。', 'Stay still. …There. I’ll remember.']],
      [['「我可以再靠近妳一點嗎？」', '“May I come a little closer?”'], ['嗯。剛好，這裡還有一點空位。', 'Mm. There’s just enough room here.']],
    ],
  },
};

const CHAPTER_MEMORY = {
  qingge: 'qingge_honest', linxia: 'linxia_rest', wanqing: 'wanqing_bold', xinglan: 'xinglan_quiet',
  zhiwei: 'zhiwei_team', tangmi: 'tangmi_mask', bailu: 'bailu_club',
};

export const KEEPSAKES = Object.entries(DATES).flatMap(([girl, story]) =>
  story.routes.map(({ name, ink, spot, ask }, side) => ({
    id: `keepsake-${girl}-${side}`, name, ink, girl, side, spot, hint: ask, promise: story.routes[side].reply,
  })),
);

export function dateProgress(state, girl) {
  const dates = state.girls[girl]?.keepsake;
  const scene = KEEPSAKES.find(item => item.girl === girl && item.side === dates?.first?.answer);
  if (!scene) return { step: 'first' };
  return { step: dates.second ? 'complete' : 'second', scene };
}

export function dateScript(state, girl, spot) {
  const story = DATES[girl];
  const { step, scene } = dateProgress(state, girl);
  const arrival = [['bg', spot], ['in', girl, 'smile']];
  const voice = n => ['voice', `date-${girl}-0${n}`];
  if (step === 'first') {
    return [
      ...arrival,
      ['n', ...story.opening],
      ...(state.flags[CHAPTER_MEMORY[girl]] ? [[girl, 'smile', ...story.echo]] : []),
      voice(1), [girl, 'normal', ...story.question],
      ['pick', story.routes.map((route, index) => ({
        t: route.ask, fx: { flag: `date:${girl}:first:${index}` },
        then: [['me', ...route.ask], voice(2 + index), [girl, 'shy', ...route.reply]],
      }))],
    ];
  }
  if (step !== 'second' || spot !== scene.spot) return [];
  const route = story.routes[scene.side];
  return [
    ...arrival,
    ['n', ...route.reveal],
    voice(4 + scene.side), [girl, 'shy', ...route.invitation],
    ['pick', story.close.map(([answer, reply], index) => ({
      t: answer, fx: { flag: `date:${girl}:second:${index}` },
      then: [['me', ...answer], ['fx', 'heart'], [girl, index === 0 ? 'smile' : 'shy', ...reply]],
    }))],
    ['n', ...route.ink],
  ];
}

export function completeDate(state, girl, spot, light, day) {
  const { step, scene } = dateProgress(state, girl);
  if (step === 'complete' || (step === 'second' && scene.spot !== spot)) return null;
  const answer = [0, 1].find(index => state.flags[`date:${girl}:${step}:${index}`]);
  if (answer === undefined) return null;
  const current = state.girls[girl];
  const diary = current.keepsake ??= {};
  const outfit = { lead: rememberLook(current), hero: rememberLook(state.hero) };
  diary[step] = { spot, light, day, answer, outfit };
  if (step === 'first') diary.echo = Boolean(state.flags[CHAPTER_MEMORY[girl]]);
  return dateProgress(state, girl);
}

export function keepsakeEpilogue(state, girl, result) {
  const { step, scene } = dateProgress(state, girl);
  if (step !== 'complete') return [];
  if (result === 'friend') {
    return [['n', `我收好那份「${scene.name[0]}」。她的答案，可以慢慢等。`,
      `I tuck away our keepsake, “${scene.name[1]}”. There’s no rush for an answer.`]];
  }
  return [[girl, 'smile', ...DATES[girl].routes[scene.side].finale]];
}

/** Reconstruct the first meeting from the snapshot, even if a later chapter unlocked a new line. */
export function replayDate(state, girl, part) {
  const diary = state.girls[girl].keepsake;
  const record = diary?.[part];
  if (!record || !DATE_SPOTS.some(spot => spot.id === record.spot)) return null;
  const snapshot = structuredClone(state);
  if (part === 'first') {
    delete snapshot.girls[girl].keepsake;
    snapshot.flags[CHAPTER_MEMORY[girl]] = diary.echo;
  } else delete snapshot.girls[girl].keepsake.second;
  const script = dateScript(snapshot, girl, record.spot);
  const pick = script.findIndex(([op]) => op === 'pick');
  if (pick < 0 || !script[pick][1][record.answer]) return null;
  // Preserve the original choice in the replay, including the exact read-line keys.
  const checkpoint = { id: `date-${girl}-${part}`, done: {}, choices: { [pick]: record.answer } };
  return { ...record, script, checkpoint };
}
