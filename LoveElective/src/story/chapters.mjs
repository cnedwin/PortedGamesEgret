// Story chapters for each senior. Chapter 1 is the first meeting; chapters
// 2–4 open as affection and the stat she respects grow (see CHAPTERS in sim.mjs).
//
// A script is a list of steps:
//   ['bg', scene]                    change the background (light follows the time of day)
//   ['in', girl, expression]         bring a senior on screen / change her expression
//   ['out']                          she leaves the screen
//   ['n', 中文, English]             narration
//   ['me', 中文, English]            the hero speaks
//   ['th', 中文, English]            the hero thinks
//   [girl, expression, 中文, English]  she speaks
//   ['fx', 'heart' | 'shake' | 'flash']
//   ['pick', [{ t: [中文, English], fx: { aff, pull, flag }, then: [steps] }, ...]]
const LINXIA_FIRST_GREETING = [
  ['linxia', 'joy', '「抱歉抱歉！沒撞到你吧？沒看過你耶，大一的？」', '"Sorry, sorry! Didn\'t hit you, did I? New face. First year?"'],
  ['linxia', 'smile', '「我是林夏，田徑社的。來，跟我跑一圈，輸的人請喝運動飲料！」', '"I\'m Lin Xia, track team. Come on, one lap. Loser buys the sports drinks!"'],
];
const LINXIA_RETURNING_GREETING = [
  ['linxia', 'joy', '「抱歉，沒撞到吧？欸，是在櫻花道幫我計時的你！」', '"Sorry, did I bump into you? Hey, my timekeeper from the cherry-tree walk!"'],
  ['linxia', 'smile', '「上回你在終點等我，今天換我等你。來跑一圈，輸的人請喝運動飲料！」',
    '"You waited at the finish last time. Today I’ll wait for you. One lap? Loser buys the sports drinks!"'],
];

export function linxiaChapterOneAfterMeeting() {
  return CHAPTERS_SCRIPT.linxia[1].map(step => {
    const greeting = LINXIA_FIRST_GREETING.indexOf(step);
    return greeting < 0 ? step : LINXIA_RETURNING_GREETING[greeting];
  });
}

export function linxiaChapterOneAfterLap(line) {
  return CHAPTERS_SCRIPT.linxia[1].map(step=>{
    if(step===LINXIA_FIRST_GREETING[0]) return ['linxia','smile',...line];
    if(step===LINXIA_FIRST_GREETING[1]) return ['linxia','joy','「走吧，跑一圈！輸的人請客！」','“One lap! Loser buys the drinks!”'];
    return step;
  });
}

export const CHAPTERS_SCRIPT = {
  qingge: {
    1: [
      ['bg', 'library'],
      [
        'n',
        '圖書館安靜得能聽見翻頁聲。你抱著一大疊書，在轉角處腳下一滑——',
        'The library is quiet enough to hear pages turn. Arms full of books, you slip at a corner—',
      ],
      ['fx', 'shake'],
      ['in', 'qingge', 'angry'],
      ['qingge', 'angry', '「這裡是自習區。」', '"This is the quiet study area."'],
      [
        'n',
        '黑色長髮的學姊闔上資料夾，臂章上繡著「學生會長」四個字。',
        'A senior with long black hair closes her folder. Her armband reads "Student Council President".',
      ],
      [
        'pick',
        [
          {
            t: ['「對不起，我馬上收拾。」', '"Sorry. I\'ll pick these up right away."'],
            fx: { aff: 4, pull: -4 },
            then: [
              ['qingge', 'normal', '「……知道錯就好。書按索書號放回去，別放錯層。」', '"...Good. Shelve them by call number. The right shelf, mind."'],
            ],
          },
          {
            t: ['「學姊皺眉的樣子也很好看。」', '"You look good even when you frown."'],
            fx: { aff: 1, pull: 12 },
            then: [
              ['qingge', 'surprise', '「……」', '"..."'],
              [
                'qingge',
                'angry',
                '「新生手冊第三條，別對學生會的人油嘴滑舌。」',
                '"Freshman handbook, rule three: no unnecessary remarks to council members."',
              ],
            ],
          },
          {
            t: ['默默把書撿好，順手扶正她碰歪的檯燈。', 'Quietly gather the books, and straighten the lamp she knocked askew.'],
            fx: { aff: 6, pull: -8 },
            then: [
              ['qingge', 'surprise', '「……謝謝。」', '"...Thank you."'],
              ['th', '她的聲音，比剛才輕了一點。', 'Her voice is a little softer than before.'],
            ],
          },
        ],
      ],
      [
        'qingge',
        'normal',
        '「我是沈清歌。有事去學生會找我——有正事的話。」',
        '"I\'m Shen Qingge. If you need something, find me at the council. Something that matters."',
      ],
    ],
    2: [
      ['bg', 'library'],
      ['in', 'qingge', 'sad'],
      [
        'n',
        '閉館鈴響過了，清歌還埋在一堆申請表裡，手邊的茶早就涼了。',
        'The closing bell has rung, but Qingge is still buried in forms. The tea at her elbow went cold long ago.',
      ],
      [
        'qingge',
        'normal',
        '「是你啊。四十七份社團經費申請表，明天一早就要交。」',
        '"Oh, it\'s you. Club budget forms. Forty-seven of them, due in the morning."',
      ],
      [
        'pick',
        [
          {
            t: ['「分我一半，我來核對數字。」', '"Give me half. I\'ll check the figures."'],
            fx: { aff: 6, pull: 2 },
            then: [
              ['qingge', 'surprise', '「……你確定？錯一個數字我會全部退回。」', '"...Are you sure? One wrong number and I send them all back."'],
              [
                'n',
                '你們並排坐到了深夜。她偶爾側過頭，確認你沒有偷懶。',
                "You work side by side late into the night. Now and then she glances over to make sure you aren't slacking.",
              ],
            ],
          },
          {
            t: ['去換一杯熱茶，輕輕放在她手邊。', 'Fetch a fresh cup of hot tea and set it down by her hand.'],
            fx: { aff: 7, pull: -6 },
            then: [
              ['qingge', 'smile', '「……伯爵紅茶。你怎麼知道的。」', '"...Earl Grey. How did you know?"'],
              ['me', '「猜的。」', '"A guess."'],
              ['qingge', 'shy', '「猜得不錯。」', '"A good one."'],
            ],
          },
          {
            t: ['「會長也該學會偷懶。」', '"Even a president should learn to slack off."'],
            fx: { aff: 2, pull: 8 },
            then: [['qingge', 'angry', '「這句話我會當作沒聽見。」', '"I will pretend I didn\'t hear that."']],
          },
        ],
      ],
      ['qingge', 'smile', '「今天……辛苦了。回去路上小心。」', '"Thank you... for today. Get back safely."'],
    ],
    3: [
      ['bg', 'classroom'],
      ['in', 'qingge', 'normal'],
      [
        'n',
        '星空祭預算會議上，好幾位社團代表輪番質疑清歌的提案。散會後，教室裡只剩你們兩個。',
        "At the Star Festival budget meeting, club reps picked Qingge's plan apart. Afterwards, only the two of you remain.",
      ],
      ['qingge', 'sad', '「你全程都在。說實話，我的方案有問題嗎？」', '"You sat through all of it. Honestly: is there something wrong with my plan?"'],
      [
        'pick',
        [
          {
            t: ['「有。舞臺預算壓得太低，熱音社撐不起來。」', '"Yes. The stage budget is too tight for the band to manage."'],
            fx: { aff: 9, pull: -4, flag: 'qingge_honest' },
            then: [
              ['qingge', 'surprise', '「……」', '"..."'],
              ['qingge', 'smile', '「很少有人敢當面這麼說。」', '"Few people dare say that to my face."'],
              ['qingge', 'smile', '「明天讓我看看你怎麼算的。我可沒說一定會採用。」', '"Show me your numbers tomorrow. I promise nothing."'],
              ['qingge', 'normal', '你不確定的地方也標出來。這次，我們一起問清楚。', 'Mark the parts you are unsure about, too. This time, we will ask the questions together.'],
            ],
          },
          {
            t: ['「沒有問題，是他們不懂。」', '"Nothing. They just don\'t get it."'],
            fx: { aff: 2, pull: 6, flag: 'qingge_reassure' },
            then: [
              ['qingge', 'sad', '「……是嗎。謝謝你的安慰。」', '"...I see. Thank you for the comfort."'],
              ['th', '她笑了一下，但沒有看你的眼睛。', "She smiles, but doesn't meet your eyes."],
              ['qingge', 'normal', '先陪我坐一下，好嗎？等我能把話說完，再請你當最難應付的那個社團代表。', 'Could you sit with me for a moment? Once I can get the words out, you can play the club representative with the hardest questions.'],
              ['me', '好。我會先聽妳說完。', 'All right. I will hear you out first.'],
            ],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'library'],
      ['in', 'qingge', 'sad'],
      [
        'n',
        '深夜的圖書館只亮著一盞檯燈。清歌摘下了臂章，放在桌角。',
        'A single lamp is lit in the library at night. Qingge has taken off her armband and set it on the corner of the desk.',
      ],
      [
        'qingge',
        'sad',
        '「從小到大，我都是『不會出錯的那個人』。有時候我分不清，大家需要的是沈清歌，還是會長。」',
        "\"All my life I've been 'the one who doesn't make mistakes'. Sometimes I can't tell whether people need Shen Qingge, or the president.\"",
      ],
      [
        'pick',
        [
          {
            t: ['「我認識的是那個會把茶放涼的沈清歌。」', '"The one I know is the Shen Qingge who lets her tea go cold."'],
            fx: { aff: 10, pull: 4 },
            then: [
              ['qingge', 'shy', '「……這算什麼評價。」', '"...What kind of compliment is that."'],
              ['fx', 'heart'],
              ['qingge', 'smile', '「不過，我不討厭。」', '"Still. I don\'t dislike it."'],
            ],
          },
          {
            t: ['「妳也可以犯錯。真的出錯了，我會在。」', '"You\'re allowed mistakes. And when you make one, I\'ll be there."'],
            fx: { aff: 12, pull: -2 },
            then: [
              ['qingge', 'surprise', '「……」', '"..."'],
              ['fx', 'heart'],
              ['qingge', 'shy', '「這種話，不許對別人說。」', '"You are not to say that to anyone else."'],
            ],
          },
        ],
      ],
      [
        'qingge',
        'smile',
        '「星空祭那天，學生會的工作九點結束。之後的時間……我還沒有安排。」',
        '"On the night of the Star Festival, council duty ends at nine. After that... I have nothing scheduled."',
      ],
    ],
  },

  linxia: {
    1: [
      ['bg', 'field'],
      ['n', '你剛走到跑道邊，一陣風就擦著肩膀衝了過去。', "You've barely reached the track when a gust of wind tears past your shoulder."],
      ['fx', 'shake'],
      ['in', 'linxia', 'joy'],
      ...LINXIA_FIRST_GREETING,
      [
        'pick',
        [
          {
            t: ['「來就來！」', '"You\'re on!"'],
            fx: { aff: 6, pull: 10 },
            then: [
              [
                'n',
                '你輸得毫無懸念，但她在終點等了你整整半圈。',
                'You lose without a shred of doubt, but she waits at the line for the half lap it takes you to arrive.',
              ],
              ['linxia', 'joy', '「哈哈哈！有膽量，我喜歡！」', '"Ha ha! Guts. I like that!"'],
            ],
          },
          {
            t: ['「我直接認輸，飲料我請。」', '"I forfeit. Drinks are on me."'],
            fx: { aff: 3, pull: -4 },
            then: [
              ['linxia', 'surprise', '「欸——都還沒跑呢！」', '"Hey, we haven\'t even run yet!"'],
              [
                'linxia',
                'smile',
                '「不過這瓶我就收下啦。下次不准落跑喔。」',
                '"I\'ll take the drink, though. No running away next time. Well, no NOT running."',
              ],
            ],
          },
        ],
      ],
    ],
    2: [
      ['bg', 'field'],
      ['in', 'linxia', 'smile'],
      ['n', '清晨的操場還帶著露水。林夏壓著腿，朝你招手。', 'The field still wears its dew. Lin Xia, mid-stretch, waves you over.'],
      [
        'linxia',
        'smile',
        '「你還真來了！我跟你說，跑步最爽的不是衝線，是呼吸剛剛好跟上腳步的那一下。」',
        '"You actually came! Listen, the best part of running isn\'t the finish. It\'s the moment your breath falls in step with your feet."',
      ],
      [
        'pick',
        [
          {
            t: ['「那我今天跟著妳的節奏跑。」', '"Then today I\'ll run to your rhythm."'],
            fx: { aff: 7, pull: 8 },
            then: [
              ['linxia', 'joy', '「好！跟不上就喊，我會放慢——只放慢一點點！」', '"Great! Shout if you fall behind and I\'ll slow down. A tiny bit!"'],
            ],
          },
          {
            t: ['「妳為什麼這麼喜歡跑步？」', '"Why do you love running so much?"'],
            fx: { aff: 5, pull: 2 },
            then: [
              ['linxia', 'normal', '「嗯……因為跑起來的時候，煩惱追不上我？」', '"Hmm... because when I run, my worries can\'t keep up?"'],
              ['linxia', 'shy', '「好啦別這麼認真看我，怪不好意思的。」', '"Okay, stop looking at me so seriously. It\'s embarrassing."'],
            ],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'field'],
      ['in', 'linxia', 'sad'],
      [
        'n',
        '校運會前三天。你注意到林夏落地時，右腳總是輕輕一頓。',
        "Three days before Sports Day. You notice Lin Xia's right foot hesitating each time it lands.",
      ],
      [
        'linxia',
        'smile',
        '「沒事沒事！一點小傷，纏上繃帶就看不出來了。你可別告訴教練！」',
        '"It\'s nothing! A tiny sprain. Tape it and nobody can tell. Don\'t you dare tell the coach!"',
      ],
      [
        'pick',
        [
          {
            t: [
              '「我不告訴教練。但今天的加練，我陪你改成冰敷。」',
              "\"I won't tell the coach. But today's extra training is now icing, and I'm staying.\"",
            ],
            fx: { aff: 10, pull: 4, flag: 'linxia_rest' },
            then: [
              ['linxia', 'surprise', '「……你這個人，平時那麼好說話。」', '"...And here I thought you were easy-going."'],
              ['linxia', 'shy', '「好吧。就今天，聽你的。」', '"Fine. Today only, I\'ll do as you say."'],
            ],
          },
          {
            t: ['「妳可是王牌耶，一定撐得住！」', '"You\'re the ace. You can push through!"'],
            fx: { aff: 2, pull: 6 },
            then: [
              ['linxia', 'smile', '「對吧！……對吧。」', '"Right? ...Right."'],
              ['th', '她笑著轉身，腳步卻更重了。', 'She turns away smiling, but her steps are heavier.'],
            ],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'field'],
      ['in', 'linxia', 'sad'],
      ['n', '決賽，第二名。人群散去後，你在看臺後面找到了她。', 'The final: second place. When the crowd has gone, you find her behind the stands.'],
      ['linxia', 'sad', '「我沒哭！是汗……就差零點一秒，零點一秒啊。」', '"I\'m not crying! It\'s sweat... A tenth of a second. One tenth."'],
      [
        'pick',
        [
          {
            t: ['把毛巾蓋在她頭上，在旁邊坐下。', 'Drop a towel over her head and sit down beside her.'],
            fx: { aff: 10, pull: 2 },
            then: [
              ['n', '毛巾下面傳來悶悶的聲音。', 'A muffled voice comes from under the towel.'],
              ['linxia', 'shy', '「……再借我五分鐘。五分鐘之後，我就還是林夏。」', '"...Five more minutes. After that I\'ll be Lin Xia again."'],
              ['fx', 'heart'],
            ],
          },
          {
            t: ['「再跑一圈吧。這次不計時，我陪妳。」', '"One more lap. No stopwatch. I\'ll run it with you."'],
            fx: { aff: 12, pull: 8 },
            then: [
              ['linxia', 'surprise', '「現在？」', '"Now?"'],
              ['linxia', 'joy', '「……哈。好啊！輸的人請喝一輩子運動飲料！」', '"...Ha. Okay! Loser buys sports drinks for life!"'],
              ['fx', 'heart'],
            ],
          },
        ],
      ],
      [
        'linxia',
        'smile',
        '「喂。星空祭那天晚上，別跑太快。我想……跟你並排走。」',
        '"Hey. On the night of the Star Festival, don\'t go too fast. I want to... walk beside you."',
      ],
    ],
  },

  wanqing: {
    1: [
      ['bg', 'artroom'],
      [
        'n',
        '美術教室的門半開著，松節油的味道混著午後的陽光。你剛探進頭——',
        "The art room door is ajar; turpentine mingles with afternoon sun. You've barely leaned in when—",
      ],
      ['in', 'wanqing', 'surprise'],
      [
        'wanqing',
        'surprise',
        '「啊，請別動！就這個角度……三十秒就好。」',
        '"Oh, please don\'t move! That angle exactly... thirty seconds, that\'s all."',
      ],
      ['n', '戴貝雷帽的學姊飛快地在速寫本上落筆，炭筆沙沙作響。', 'The senior in the beret sketches at speed, charcoal whispering across the page.'],
      [
        'pick',
        [
          {
            t: ['一動不動，連呼吸都放輕。', 'Hold perfectly still, breathing as lightly as you can.'],
            fx: { aff: 6, pull: -2 },
            then: [
              [
                'wanqing',
                'smile',
                '「好了。謝謝你，你是我見過最配合的門框模特兒。」',
                '"Done. Thank you. You\'re the most cooperative doorway model I\'ve ever had."',
              ],
            ],
          },
          {
            t: ['「可以畫得帥一點嗎？」', '"Could you make me a bit more handsome?"'],
            fx: { aff: 5, pull: 6 },
            then: [
              ['wanqing', 'joy', '「呵呵……我只畫看到的東西哦。」', '"Heh... I only draw what I see."'],
              ['wanqing', 'smile', '「不過，現在這樣就很好。」', '"But what I see is fine as it is."'],
            ],
          },
        ],
      ],
      [
        'wanqing',
        'smile',
        '「我是蘇晚晴，美術社的。美術教室隨時歡迎你，門框也是。」',
        '"I\'m Su Wanqing, from the art club. You\'re welcome here any time. So is the doorway."',
      ],
    ],
    2: [
      ['bg', 'artroom'],
      ['in', 'wanqing', 'smile'],
      [
        'n',
        '晚晴把速寫本攤在窗臺上：櫻花道、操場的看臺、圖書館的拱窗……每一頁都是你熟悉的校園。',
        "Wanqing spreads her sketchbook on the sill: the cherry avenue, the stands, the library's arched window... the campus you know, page after page.",
      ],
      ['wanqing', 'normal', '「你覺得哪一張最好？我總是選不出來。」', '"Which is best, do you think? I can never choose."'],
      [
        'pick',
        [
          {
            t: ['「這張頂樓的。畫裡沒有人，卻像有人在等。」', '"The rooftop one. Nobody\'s in it, yet it feels like someone is waiting."'],
            fx: { aff: 8, pull: 2 },
            then: [
              ['wanqing', 'surprise', '「……你看出來了。」', '"...You noticed."'],
              ['wanqing', 'shy', '「很少有人會這樣看畫。」', '"Hardly anyone looks at pictures that way."'],
            ],
          },
          {
            t: ['「都好。能把日常畫得這麼溫柔的人不多。」', '"All of them. Few people can make the everyday look this gentle."'],
            fx: { aff: 6, pull: 6 },
            then: [['wanqing', 'shy', '「你、你這樣說，我會當真的。」', '"I-if you say things like that, I\'ll believe you."']],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'artroom'],
      ['in', 'wanqing', 'sad'],
      [
        'n',
        '畫架上蓋著布。晚晴握著一封退稿信，指尖沾著沒洗乾淨的群青。',
        'A cloth covers the easel. Wanqing holds a rejection letter, ultramarine still on her fingertips.',
      ],
      [
        'wanqing',
        'sad',
        '「評語只有四個字：『過於安全』。……也許我只適合畫不會出錯的東西。」',
        "\"The comment was two words: 'Too safe.' ...Perhaps I'm only suited to painting things that can't go wrong.\"",
      ],
      [
        'pick',
        [
          {
            t: ['「那就畫一張會出錯的。畫壞了，我幫妳洗調色盤。」', '"Then paint one that can go wrong. If it does, I\'ll wash your palette."'],
            fx: { aff: 10, pull: 2, flag: 'wanqing_bold' },
            then: [
              ['wanqing', 'surprise', '「……畫壞了，也可以嗎？」', '"...Even if I ruin it?"'],
              [
                'wanqing',
                'smile',
                '「那……我想畫一張很大的。大到這面牆都放不下。」',
                '"Then... I want to paint something huge. Too big for this wall."',
              ],
            ],
          },
          {
            t: ['「安全也沒什麼不好，我就喜歡妳的畫。」', '"Nothing wrong with safe. I like your paintings."'],
            fx: { aff: 4, pull: 6 },
            then: [
              ['wanqing', 'smile', '「謝謝你……你總是這麼溫柔。」', '"Thank you... you\'re always so kind."'],
              ['th', '她把退稿信摺好，放回了口袋。', 'She folds the letter and puts it back in her pocket.'],
            ],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'artroom'],
      ['in', 'wanqing', 'shy'],
      [
        'n',
        '傍晚的光把美術教室染成了蜂蜜色。晚晴深吸一口氣，揭開了畫布。',
        'Evening light turns the art room to honey. Wanqing takes a breath and lifts the cloth.',
      ],
      ['n', '畫上是一個站在門口的人，光從他背後湧進來。', 'The painting shows someone standing in a doorway, light pouring in behind him.'],
      [
        'wanqing',
        'shy',
        '「第一次見面那天的速寫……我把它畫完了。這是我第一張不知道會不會出錯的畫。」',
        '"The sketch from the day we met... I finished it. It\'s the first painting I\'ve made without knowing if it would go wrong."',
      ],
      [
        'pick',
        [
          {
            t: ['「原來在妳眼裡，我是站在光裡的。」', '"So in your eyes, I\'m standing in the light."'],
            fx: { aff: 12, pull: 4 },
            then: [
              ['wanqing', 'shy', '「因為……那天真的很亮。」', '"Because... it really was bright that day."'],
              ['fx', 'heart'],
            ],
          },
          {
            t: ['「它沒有出錯。一點都沒有。」', '"It didn\'t go wrong. Not anywhere."'],
            fx: { aff: 10, pull: -2 },
            then: [
              ['wanqing', 'joy', '「嗯……！」', '"Mm...!"'],
              ['fx', 'heart'],
            ],
          },
        ],
      ],
      [
        'wanqing',
        'smile',
        '「星空祭的晚上，我想帶上畫具。你……願意再當一次模特兒嗎？」',
        '"On the night of the Star Festival I\'d like to bring my paints. Would you... model for me once more?"',
      ],
    ],
  },

  xinglan: {
    1: [
      ['bg', 'musicroom'],
      [
        'n',
        '隔音門後漏出一段清唱，沙啞，卻乾淨得讓人停下腳步。你推開門，歌聲戛然而止。',
        'A voice leaks through the soundproof door: husky, yet clean enough to stop you where you stand. You open it, and the singing cuts off.',
      ],
      ['in', 'xinglan', 'tease'],
      ['xinglan', 'tease', '「聽夠了？門票，五十。」', '"Heard enough? Admission is fifty."'],
      [
        'pick',
        [
          {
            t: ['「副歌第二句的氣口，往後放半拍會更好。」', '"That breath in the chorus, second line. Half a beat later would be better."'],
            fx: { aff: 7, pull: -6 },
            then: [
              ['xinglan', 'surprise', '「……」', '"..."'],
              ['xinglan', 'tease', '「哈。有點意思。門票免了。」', '"Ha. Interesting. Admission waived."'],
            ],
          },
          {
            t: ['「太好聽了！學姊可以再唱一遍嗎？」', '"That was amazing! Could you sing it again?"'],
            fx: { aff: 2, pull: 12 },
            then: [['xinglan', 'normal', '「不行。這裡在練團，不開放點歌。」', '"No. Rehearsal isn\'t a jukebox."']],
          },
          {
            t: ['點點頭，帶上門離開。', 'Nod, and close the door behind you.'],
            fx: { aff: 5, pull: -12 },
            then: [
              ['xinglan', 'surprise', '「……喂。」', '"...Hey."'],
              ['xinglan', 'tease', '「我沒說你可以走。名字留下。」', '"I didn\'t say you could leave. Name."'],
            ],
          },
        ],
      ],
      ['xinglan', 'normal', '「顧星瀾。別叫學姊，聽著累。」', "\"Gu Xinglan. Skip the 'senior'. It's tiring.\""],
    ],
    2: [
      ['bg', 'musicroom'],
      ['in', 'xinglan', 'normal'],
      ['n', '星瀾盤腿坐在音箱上，歌詞本上劃滿了黑線。', 'Xinglan sits cross-legged on an amp, her lyric book a thicket of crossed-out lines.'],
      [
        'xinglan',
        'normal',
        '「新歌卡住了。你，外行。說說看，這段旋律像什麼？」',
        '"New song\'s stuck. You, layman. Tell me what this melody sounds like."',
      ],
      ['n', '她撥了幾個和絃，像深夜裡一盞不肯熄的燈。', 'She plays a few chords, like a lamp that refuses to go out at night.'],
      [
        'pick',
        [
          {
            t: ['「像末班車剛開走的月台。」', '"Like a platform after the last train has gone."'],
            fx: { aff: 8, pull: -4 },
            then: [
              ['xinglan', 'surprise', '「……」', '"..."'],
              [
                'n',
                '她低頭寫了很久，沒再理你。但走的時候，她把撥片彈給了你。',
                'She bends over the page for a long time, ignoring you. But as you leave, she flicks you her pick.',
              ],
            ],
          },
          {
            t: ['「像妳。」', '"Like you."'],
            fx: { aff: 3, pull: 12 },
            then: [['xinglan', 'tease', '「撩人之前先交學費。出門左轉。」', '"Pay tuition before you flirt. Door\'s on the left."']],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'musicroom'],
      ['in', 'xinglan', 'angry'],
      [
        'n',
        '鼓手在演出前一週退了社。排練室裡，星瀾一個人在收線。',
        'The drummer quit a week before the show. Xinglan is alone in the rehearsal room, coiling cables.',
      ],
      [
        'xinglan',
        'angry',
        '「看什麼。少一個人照樣演，我本來就不靠誰。」',
        '"What are you staring at. We play with one fewer. I never relied on anyone anyway."',
      ],
      [
        'pick',
        [
          {
            t: ['什麼都不說，蹲下來幫她一起收線。', 'Say nothing. Crouch down and coil cables with her.'],
            fx: { aff: 10, pull: -6, flag: 'xinglan_quiet' },
            then: [
              ['n', '線收完了。她盯著地板看了一會兒。', 'The cables are done. She studies the floor for a while.'],
              ['xinglan', 'normal', '「……演出那天，音箱很重。」', '"...The amps are heavy on show day."'],
              ['me', '「我搬。」', '"I\'ll carry them."'],
              ['xinglan', 'tease', '「我沒在求你。」', '"I wasn\'t asking."'],
            ],
          },
          {
            t: ['「別難過，妳一定可以的！加油！」', '"Don\'t be sad. You can do it! Go for it!"'],
            fx: { aff: 1, pull: 10 },
            then: [['xinglan', 'angry', '「……我最煩這種話。」', '"...I can\'t stand lines like that."']],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'rooftop'],
      ['in', 'xinglan', 'normal'],
      [
        'n',
        '演出結束，掌聲還留在耳朵裡。星瀾拎著吉他上了頂樓，丟給你一罐汽水。',
        'The show is over, applause still ringing in your ears. Xinglan climbs to the roof with her guitar and tosses you a soda.',
      ],
      [
        'xinglan',
        'normal',
        '「新歌寫完了。寫給一個不吵、不黏、但每次都在的傢伙。」',
        "\"The new song's finished. It's for someone who isn't loud, isn't clingy, and is somehow always there.\"",
      ],
      [
        'pick',
        [
          {
            t: ['「那傢伙很榮幸。」', '"That someone is honoured."'],
            fx: { aff: 11, pull: -2 },
            then: [
              ['xinglan', 'shy', '「……別得意。」', '"...Don\'t get smug."'],
              ['fx', 'heart'],
            ],
          },
          {
            t: ['拉開汽水，靠著欄杆安靜地聽。', 'Open the soda, lean on the railing, and listen.'],
            fx: { aff: 12, pull: -8 },
            then: [
              ['n', '她唱得很輕，像只唱給一個人聽。', 'She sings softly, as if for an audience of one.'],
              ['fx', 'heart'],
              ['xinglan', 'shy', '「……就這樣。不許點評。」', '"...That\'s it. No reviews."'],
            ],
          },
        ],
      ],
      [
        'xinglan',
        'tease',
        '「星空祭的壓軸是我們。臺下第一排左邊，給你留了位置——愛來不來。」',
        '"We close the Star Festival. Front row, left side. I saved you a spot. Come or don\'t."',
      ],
    ],
  },

  zhiwei: {
    1: [
      ['bg', 'lab'],
      [
        'n',
        '電腦教室裡只聽得到鍵盤聲。你繞過一排座位，腳下勾到一條線。整排螢幕瞬間全黑。',
        'Only keyboards sound in the lab. Rounding a row of desks, your foot catches on something. A bank of screens goes dark.',
      ],
      ['fx', 'shake'],
      ['in', 'zhiwei', 'angry'],
      [
        'zhiwei',
        'angry',
        '「……你知道 Ctrl+S 是人類文明的結晶嗎？我四十分鐘的程式碼！」',
        '"...Do you realise Ctrl+S is the pinnacle of human civilisation? That was forty minutes of code!"',
      ],
      [
        'pick',
        [
          {
            t: ['「對不起！我請妳喝珍珠奶茶，再幫妳把線理好。」', '"I\'m so sorry! Bubble tea on me, and I\'ll tidy these cables."'],
            fx: { aff: 6, pull: 2 },
            then: [
              ['zhiwei', 'surprise', '「……全糖，加椰果。」', '"...Full sugar. With coconut jelly."'],
              ['zhiwei', 'angry', '「才不是原諒你了，只是糖分有助於重寫程式碼。」', '"That is NOT forgiveness. Sugar simply aids rewriting."'],
            ],
          },
          {
            t: ['「要不要試試看自動儲存？」', '"Maybe turn on autosave?"'],
            fx: { aff: 3, pull: -4 },
            then: [
              ['zhiwei', 'angry', '「輪不到踢掉電源的人來教我！」', '"I will not be lectured by the person who kicked out the plug!"'],
              ['zhiwei', 'shy', '「……那個設定在哪裡啊？」', '"...Where was that setting again."'],
            ],
          },
        ],
      ],
      ['zhiwei', 'normal', '「葉知微。下次進電腦教室，看、路。」', '"Ye Zhiwei. Next time you enter the lab: watch. Your. Feet."'],
    ],
    2: [
      ['bg', 'lab'],
      ['in', 'zhiwei', 'sad'],
      [
        'n',
        '知微對著螢幕已經半小時沒動過了，旁邊的奶茶只剩冰塊。',
        "Zhiwei hasn't moved from her screen in half an hour. Only ice is left in the cup beside her.",
      ],
      [
        'zhiwei',
        'angry',
        '「這個 Bug 不合邏輯。你，坐下。別說話，聽我講一遍就行。」',
        '"This bug defies logic. You. Sit. Don\'t talk, just listen while I explain it."',
      ],
      [
        'pick',
        [
          {
            t: ['認真聽，偶爾問一句「然後呢」。', 'Listen closely, asking "and then?" now and again.'],
            fx: { aff: 8, pull: 0 },
            then: [
              ['zhiwei', 'normal', '「……然後這裡把指標傳進去——啊。」', '"...and then the pointer gets passed in here and— oh."'],
              ['zhiwei', 'joy', '「找到了！是邊界！哈，我果然是天才！」', '"Found it! Off by one! Ha, I truly am a genius!"'],
              ['zhiwei', 'shy', '「……才不是因為你。你只是比小黃鴨大一點。」', '"...Not thanks to you. You\'re merely a slightly larger rubber duck."'],
            ],
          },
          {
            t: ['「要不重啟試試？」', '"Have you tried restarting?"'],
            fx: { aff: 2, pull: 4 },
            then: [
              ['zhiwei', 'angry', '「出去。」', '"Out."'],
              ['zhiwei', 'normal', '「……開玩笑的。坐回來。」', '"...Joking. Sit back down."'],
            ],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'lab'],
      ['in', 'zhiwei', 'normal'],
      [
        'n',
        '校園程式設計競賽報名截止前一小時，知微的隊友傳來一則訊息。「我沒辦法去了。」',
        "An hour before sign-ups close for the campus coding contest, Zhiwei's teammate messages: not coming.",
      ],
      [
        'zhiwei',
        'shy',
        '「……規則要求兩人組隊。我不是在拜託你，只是你剛好在這裡。」',
        '"...The rules require a team of two. I am not asking a favour. You simply happen to be here."',
      ],
      [
        'pick',
        [
          {
            t: ['「剛好我也想參加。請多指教，隊長。」', '"I happen to want in. Looking forward to it, captain."'],
            fx: { aff: 10, pull: 4, flag: 'zhiwei_team' },
            then: [
              ['zhiwei', 'surprise', '「隊、隊長……」', '"C-captain..."'],
              ['zhiwei', 'joy', '「哼，算你識相。拖後腿的話我會直說的！」', '"Hmph. Sensible of you. If you drag me down, I\'ll say so!"'],
            ],
          },
          {
            t: ['「說『拜託』我就答應。」', "\"Say 'please' and I'm in.\""],
            fx: { aff: 5, pull: 10 },
            then: [
              ['zhiwei', 'angry', '「你——！」', '"You—!"'],
              ['zhiwei', 'shy', '「……拜、拜託。就說這一次。」', '"...P-please. I am saying it once."'],
            ],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'lab'],
      ['in', 'zhiwei', 'sad'],
      ['n', '比賽結束的深夜，電腦教室只剩你們的螢幕還亮著。', 'Late on the night the contest ends, only your two screens still glow in the lab.'],
      [
        'zhiwei',
        'sad',
        '「以前的隊友都說，跟我組隊很累。我說話太直，只會指出哪裡錯了。」',
        '"My old teammates all said I was exhausting. Too blunt. All I do is point out what\'s wrong."',
      ],
      ['zhiwei', 'shy', '「你為什麼……一次都沒有生氣？」', '"Why haven\'t you... ever got angry?"'],
      [
        'pick',
        [
          {
            t: ['「因為妳指出的每個錯，後來都變對了。」', '"Because every mistake you pointed out ended up fixed."'],
            fx: { aff: 11, pull: 0 },
            then: [
              ['zhiwei', 'surprise', '「……」', '"..."'],
              ['fx', 'heart'],
              ['zhiwei', 'shy', '「笨蛋。這種回答，沒有 Bug。」', '"Idiot. That answer has no bugs."'],
            ],
          },
          {
            t: ['「因為妳耳朵紅的時候，說的都是反話。」', '"Because when your ears go red, you mean the opposite."'],
            fx: { aff: 12, pull: 8 },
            then: [
              ['zhiwei', 'angry', '「才、才沒有紅！」', '"Th-they are NOT red!"'],
              ['fx', 'heart'],
              ['zhiwei', 'shy', '「……不許看。」', '"...Don\'t look."'],
            ],
          },
        ],
      ],
      [
        'zhiwei',
        'shy',
        '「星空祭那天，頂樓的燈會照我寫的程式亮起來。……第一個試用的名額，留給你。」',
        '"For the Star Festival I wrote a little program to run the rooftop lights. ...First test user slot is reserved. For you."',
      ],
    ],
  },

  tangmi: {
    1: [
      ['bg', 'cafe'],
      [
        'n',
        '咖啡店裡飄著焦糖的香氣。你點的拿鐵端上來時，奶泡上畫著一顆愛心。',
        'The café smells of caramel. Your latte arrives with a heart drawn in the foam.',
      ],
      ['in', 'tangmi', 'tease'],
      [
        'tangmi',
        'tease',
        '「別誤會哦～每位客人都有的。不過學弟這顆，我畫得稍微用心了一點點。」',
        '"Don\'t get ideas~ every customer gets one. Though I did try a teeny bit harder on yours."',
      ],
      [
        'pick',
        [
          {
            t: ['「那我也稍微用心地喝。」', '"Then I\'ll drink it a teeny bit harder."'],
            fx: { aff: 7, pull: 10 },
            then: [
              ['tangmi', 'surprise', '「哎呀。」', '"Oh my."'],
              ['tangmi', 'joy', '「會接話嘛！我喜歡會接話的學弟～」', '"He bites back! I like a junior who can banter~"'],
            ],
          },
          {
            t: ['臉紅到說不出話。', 'Blush too hard to speak.'],
            fx: { aff: 4, pull: -2 },
            then: [['tangmi', 'joy', '「呵呵呵，好可愛。今天的樂趣達成～」', '"Hee hee, adorable. Today\'s fun: achieved~"']],
          },
          {
            t: ['「謝謝，畫得很好看。」', '"Thank you. It\'s nicely drawn."'],
            fx: { aff: 3, pull: -8 },
            then: [['tangmi', 'normal', '「……欸，這麼平靜？有點不甘心呢。」', '"...Huh, that calm? Now I\'m a little put out."']],
          },
        ],
      ],
      [
        'tangmi',
        'smile',
        '「我叫唐蜜，蜜糖的蜜。記住了的話，下次給你加一份奶油哦。」',
        '"I\'m Tang Mi. Mi as in honey. Remember it and next time you get extra cream."',
      ],
    ],
    2: [
      ['bg', 'cafe'],
      ['in', 'tangmi', 'smile'],
      [
        'n',
        '打烊前，唐蜜端出一隻小碟：粉色的慕斯上頂著一顆糖漬櫻桃。',
        'Before closing, Tang Mi brings out a small plate: pink mousse crowned with a candied cherry.',
      ],
      [
        'tangmi',
        'smile',
        '「甜點社的新品，第一個就找你試吃。要說實話喔，說謊的人要洗一個禮拜的杯子！」',
        '"The dessert club\'s newest. You\'re the first taster. Honest opinions only~ liars wash cups for a week."',
      ],
      ['n', '很好看。但是，甜得舌尖發麻。', "It's lovely. It is also sweet enough to numb the tongue."],
      [
        'pick',
        [
          {
            t: [
              '「太甜了。但櫻桃的酸很好，慕斯減兩成糖會更襯它。」',
              '"Too sweet. But the cherry\'s sharpness is great. Cut the sugar by a fifth and it\'ll shine."',
            ],
            fx: { aff: 8, pull: 4 },
            then: [
              ['tangmi', 'surprise', '「……認真的啊。」', '"...You mean it."'],
              [
                'tangmi',
                'smile',
                '「大家都只會說『好吃』呢。下一版，還是你來試。」',
                "\"Everyone else just says 'yummy'. You're tasting the next version too.\"",
              ],
            ],
          },
          {
            t: ['「好吃！跟學姊一樣甜。」', '"Delicious! As sweet as you."'],
            fx: { aff: 4, pull: 10 },
            then: [
              ['tangmi', 'tease', '「嘴真甜～那杯子就免了。」', '"Smooth talker~ you\'re let off the cups."'],
              ['th', '她笑著收走了碟子，慕斯還剩大半。', 'She takes the plate away smiling. Most of the mousse is still on it.'],
            ],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'cafe'],
      ['in', 'tangmi', 'smile'],
      [
        'n',
        '一位客人為了一杯做錯的飲料大聲數落了十分鐘。唐蜜始終笑著道歉。客人走後，她還在笑。',
        'A customer berates her for ten minutes over a wrong order. Tang Mi apologises, smiling throughout. After he leaves, she is still smiling.',
      ],
      ['tangmi', 'smile', '「沒事的～服務業嘛。學弟要再來一杯嗎？」', '"It\'s fine~ that\'s service work. Another cup for you?"'],
      [
        'pick',
        [
          {
            t: ['「現在沒有客人了。妳可以不用笑。」', '"There are no customers now. You don\'t have to smile."'],
            fx: { aff: 10, pull: 6, flag: 'tangmi_mask' },
            then: [
              ['tangmi', 'surprise', '「……」', '"..."'],
              ['tangmi', 'sad', '「……你這個人，偶爾很狡猾。」', '"...You\'re sneaky sometimes, you know."'],
              ['n', '她把臉埋進圍裙裡，肩膀輕輕抖了一下。', 'She buries her face in her apron. Her shoulders tremble, once.'],
            ],
          },
          {
            t: ['模仿剛才那位客人，誇張地表演了一遍。', 'Do an over-the-top impression of that customer.'],
            fx: { aff: 7, pull: 8 },
            then: [['tangmi', 'joy', '「噗——哈哈哈！才沒有那麼誇張啦！」', '"Pfft— ha ha! He wasn\'t THAT bad!"']],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'cafe'],
      ['in', 'tangmi', 'normal'],
      [
        'n',
        '打烊後的咖啡店只留了一盞吊燈。唐蜜摘下發飾，端出一塊樸素的蛋糕。',
        'After closing, one pendant lamp is left on. Tang Mi takes off her bow and brings out a plain little cake.',
      ],
      [
        'tangmi',
        'normal',
        '「減了兩成糖，沒有裱花。這是不笑的唐蜜做的。」',
        '"A fifth less sugar. No decoration. Made by the Tang Mi who isn\'t smiling."',
      ],
      ['tangmi', 'sad', '「如果以後我不那麼甜了……你還會來嗎？」', '"If I stop being so sweet someday... will you still come?"'],
      [
        'pick',
        [
          {
            t: ['「我來這裡，本來就不是為了糖。」', '"I never came here for the sugar."'],
            fx: { aff: 12, pull: 8 },
            then: [
              ['tangmi', 'surprise', '「……」', '"..."'],
              ['fx', 'heart'],
              ['tangmi', 'shy', '「犯規。這句話犯規了，學弟。」', '"Foul. That line is a foul, junior."'],
            ],
          },
          {
            t: ['吃一口蛋糕：「這是我吃過最好吃的。」', 'Take a bite: "This is the best thing I\'ve ever eaten."'],
            fx: { aff: 10, pull: 2 },
            then: [
              ['tangmi', 'joy', '「……真的？」', '"...Really?"'],
              ['fx', 'heart'],
              ['tangmi', 'shy', '「那以後，只做給你一個人吃。」', '"Then from now on I\'ll make it for you alone."'],
            ],
          },
        ],
      ],
      [
        'tangmi',
        'tease',
        '「星空祭那天我不排班。所以——要負責把我逗笑哦？真的那種笑。」',
        '"I\'m off shift for the Star Festival. So it\'s your job to make me laugh. For real, this time."',
      ],
    ],
  },

  bailu: {
    1: [
      ['bg', 'rooftop'],
      [
        'n',
        '頂樓的風很涼。鐵門「吱呀」一聲，你差點踩到一個躺在地上的人。',
        'The rooftop wind is cool. The iron door creaks, and you nearly step on someone lying on the ground.',
      ],
      ['in', 'bailu', 'normal'],
      ['bailu', 'normal', '「……你擋住獵戶座了。」', '"...You\'re blocking Orion."'],
      [
        'pick',
        [
          {
            t: ['讓開，在不遠處也躺下來。', 'Step aside, and lie down a little way off.'],
            fx: { aff: 7, pull: -4 },
            then: [
              ['n', '很久都沒有人說話。星星一顆一顆亮起來。', 'For a long while nobody speaks. The stars come out one by one.'],
              ['bailu', 'smile', '「……你是第一個沒有問『你在幹什麼』的人。」', '"...You\'re the first person who didn\'t ask what I was doing."'],
            ],
          },
          {
            t: ['「哪個是獵戶座？那三顆嗎？它們離我們多遠？」', '"Which one is Orion? Those three? How far away are they?"'],
            fx: { aff: 3, pull: 8 },
            then: [
              ['bailu', 'normal', '「……問題太多了。星星會被嚇跑。」', '"...Too many questions. You\'ll scare the stars."'],
              ['bailu', 'smile', '「開玩笑的。它們跑不掉。」', '"A joke. They can\'t run."'],
            ],
          },
        ],
      ],
      ['bailu', 'normal', '「白露。天文社，社員一名，就是我。」', '"Bai Lu. Astronomy club. One member. Me."'],
    ],
    2: [
      ['bg', 'rooftop'],
      ['in', 'bailu', 'normal'],
      ['n', '白露調好望遠鏡，往旁邊挪了半步，把目鏡讓給你。', 'Bai Lu adjusts the telescope, then shifts half a step to give you the eyepiece.'],
      ['n', '視野裡，一顆小小的、戴著光環的星球懸在黑暗中。', 'In the eyepiece, a tiny ringed planet hangs in the dark.'],
      [
        'bailu',
        'smile',
        '「土星。它的光走了八十分鐘才到這裡。你現在看見的，是八十分鐘以前的它。」',
        '"Saturn. Its light took eighty minutes to get here. What you see is Saturn eighty minutes ago."',
      ],
      [
        'pick',
        [
          {
            t: ['「那妳每天晚上，都在看過去。」', '"So every night, you\'re looking at the past."'],
            fx: { aff: 8, pull: 0 },
            then: [
              ['bailu', 'surprise', '「……嗯。」', '"...Mm."'],
              ['bailu', 'smile', '「過去不會離開。所以我喜歡這裡。」', '"The past doesn\'t leave. That\'s why I like it here."'],
            ],
          },
          {
            t: ['「好美……謝謝妳讓我看。」', '"It\'s beautiful... thank you for showing me."'],
            fx: { aff: 6, pull: 4 },
            then: [['bailu', 'smile', '「……不客氣。目鏡，還可以再借你一會兒。」', '"...You\'re welcome. You may keep the eyepiece a while longer."']],
          },
        ],
      ],
    ],
    3: [
      ['bg', 'rooftop'],
      ['in', 'bailu', 'sad'],
      [
        'n',
        '望遠鏡旁貼著一張通知。社員未滿三人的社團，將於本學期末註銷。',
        'A notice lies by the telescope: clubs with fewer than three members will be dissolved at the end of term.',
      ],
      [
        'bailu',
        'sad',
        '「……沒關係。星星不需要社團也會亮。只是這臺望遠鏡，要還回去了。」',
        '"...It doesn\'t matter. Stars shine without a club. Only, the telescope will have to go back."',
      ],
      [
        'pick',
        [
          {
            t: ['「入社申請表在哪？我寫第二個名字。」', '"Where\'s the membership form? I\'ll be the second name."'],
            fx: { aff: 10, pull: 2, flag: 'bailu_club' },
            then: [
              ['bailu', 'surprise', '「……還差一個人。」', '"...That still leaves one short."'],
              ['me', '「第三個我去找。在那之前，望遠鏡哪裡都不去。」', '"I\'ll find the third. Until then, the telescope stays put."'],
              ['bailu', 'shy', '「……社員二號。你今天，可以多看十分鐘。」', '"...Member number two. Today you may look for ten extra minutes."'],
            ],
          },
          {
            t: ['「太不公平了，我去找學生會抗議！」', '"That\'s not fair. I\'ll go and protest to the council!"'],
            fx: { aff: 5, pull: 8 },
            then: [['bailu', 'smile', '「……謝謝。但你生氣的樣子，比流星還吵。」', '"...Thank you. But angry, you\'re louder than a meteor."']],
          },
        ],
      ],
    ],
    4: [
      ['bg', 'rooftop'],
      ['in', 'bailu', 'normal'],
      [
        'n',
        '流星雨的夜晚。白露沒有架望遠鏡，只是和你並肩坐在毯子上。',
        "The night of the meteor shower. Bai Lu hasn't set up the telescope. She simply sits beside you on a blanket.",
      ],
      [
        'bailu',
        'normal',
        '「我一直以為，等待是一個人的事。等星星，等天晴，等天亮。」',
        '"I always thought waiting was something done alone. For stars, for clear skies, for dawn."',
      ],
      ['bailu', 'shy', '「但是最近……我發現我在等腳步聲。」', '"But lately... I\'ve found myself waiting for footsteps."'],
      ['fx', 'flash'],
      [
        'pick',
        [
          {
            t: ['「以後每一次，我都來。不讓妳等太久。」', '"I\'ll come every time. I won\'t keep you waiting long."'],
            fx: { aff: 12, pull: 4 },
            then: [
              ['bailu', 'shy', '「……嗯。我記下了。」', '"...Mm. I\'ve made a note of it."'],
              ['fx', 'heart'],
            ],
          },
          {
            t: ['不說話，把毯子往她那邊拉了拉。', 'Say nothing, and tug the blanket a little further over her.'],
            fx: { aff: 11, pull: -4 },
            then: [
              [
                'n',
                '她的肩膀輕輕靠了過來。一顆流星劃過去，誰也沒有許願。',
                'Her shoulder comes to rest against yours. A meteor crosses the sky, and neither of you makes a wish.',
              ],
              ['fx', 'heart'],
            ],
          },
        ],
      ],
      [
        'bailu',
        'smile',
        '「星空祭那晚，是這學期最好的觀測條件。……我想讓你第一個看見。」',
        '"The night of the Star Festival has the best viewing of the term. ...I want you to be the first to see it."',
      ],
    ],
  },
};
