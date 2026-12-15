// Small campus events that may happen when the hero walks into a place
// (see rollEvent in src/sim.mjs). Each one is a short script in the same
// step format as the story chapters (src/story/chapters.mjs).
//
//   places   where it can happen
//   slots    parts of the day it can happen in (0 morning … 3 night); any if left out
//   girl     a senior who has to be there, already met
//   from     the first day it can happen
//   money    money the hero needs on him for it to come up
//   again    may happen more than once in a term
//
// Choices may change { aff, pull, stats, money, energy, item }; affection
// and the gauge belong to the event's senior.

export const EVENTS = [
  // ---- without a senior ------------------------------------------------------
  {
    id: 'library-cat',
    places: ['library'],
    script: [
      ['n', '窗臺上趴著一隻橘貓，正把你的自習座位當成了自己的地盤。', 'A ginger cat is sprawled on the windowsill, treating your study seat as its own.'],
      [
        'pick',
        [
          {
            t: ['撓撓它的下巴', 'Scratch it under the chin'],
            fx: { stats: { eq: 2 }, energy: 6 },
            then: [['n', '它眯起眼睛，發出輕輕的呼嚕聲。你的心也跟著軟了下來。', 'It narrows its eyes and purrs softly. Something in you softens too.']],
          },
          {
            t: ['換個座位，不打擾它', 'Find another seat and let it be'],
            fx: { stats: { intellect: 2 } },
            then: [['n', '你在角落裡安靜地讀了一下午。偶爾抬頭，貓還在那裡。', 'You read quietly in a corner all afternoon. Each time you look up, the cat is still there.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'pop-quiz',
    places: ['classroom'],
    slots: [0, 1],
    script: [
      ['pf', '「把書合上。突擊小測，十分鐘。」', '"Close your books. Pop quiz, ten minutes."'],
      ['n', '教室裡一片哀嚎。最後一道題，你完全沒有頭緒。', 'The room groans. The last question leaves you with no idea at all.'],
      [
        'pick',
        [
          {
            t: ['硬著頭皮推導到底', 'Grit your teeth and reason it out'],
            fx: { stats: { intellect: 3 }, energy: -6 },
            then: [['pf', '「思路是對的。下課來找我，我們把最後一步補上。」', '"Right approach. Come and see me after class and we\'ll finish the last step."']],
          },
          {
            t: ['寫下「這題我想交個朋友」', 'Write "I would like to befriend this question"'],
            fx: { stats: { charm: 1, eq: 1 } },
            then: [['pf', '「……零分。但字寫得不錯。」', '"...Zero marks. Nice handwriting, though."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'stray-ball',
    places: ['field'],
    script: [
      ['n', '一顆足球從場邊呼嘯著朝你飛來——', 'A football comes whistling at you from the touchline—'],
      ['fx', 'shake'],
      [
        'pick',
        [
          {
            t: ['一個漂亮的停球，踢回去', 'Trap it neatly and send it back'],
            fx: { stats: { fitness: 2, charm: 1 } },
            then: [['n', '場上響起一片口哨聲。「兄弟，來不來踢一場？」', 'Whistles from the pitch. "Mate, fancy a game?"']],
          },
          {
            t: ['抱頭蹲下', 'Duck and cover'],
            fx: { stats: { eq: 1 } },
            then: [['n', '球擦著頭頂飛過。踢球的人跑過來連聲道歉，還塞給你一瓶水。', 'It sails over your head. The player runs over full of apologies and presses a bottle of water on you.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'sudden-rain',
    places: ['gate', 'street'],
    slots: [1, 2],
    script: [
      ['n', '天色說變就變，豆大的雨點砸了下來。', 'The sky turns in an instant, and fat raindrops start to fall.'],
      [
        'pick',
        [
          {
            t: ['在便利商店買把傘（¥20）', 'Buy an umbrella at the corner shop (¥20)'],
            fx: { money: -20, stats: { eq: 1 } },
            then: [['n', '回去的路上，你把傘分給了一個同樣被淋溼的新生。', 'On the way back you share it with another soaked first-year.']],
          },
          {
            t: ['冒雨跑回去', 'Run for it'],
            fx: { stats: { fitness: 2 }, energy: -10 },
            then: [['n', '你渾身溼透，卻莫名其妙地笑出了聲。', 'You are soaked to the skin, and for some reason you start laughing.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'busker',
    places: ['street'],
    script: [
      ['n', '街角有人抱著吉他唱歌，看見你停下，笑著朝你招手：「會唱嗎？來一段！」', 'Someone is singing on the corner with a guitar. Seeing you stop, they wave you over: "Can you sing? Join in!"'],
      [
        'pick',
        [
          {
            t: ['接過話筒，唱一段', 'Take the microphone'],
            fx: { stats: { charm: 2, art: 1 } },
            then: [['n', '一曲唱完，圍觀的人鼓起了掌。你的耳朵有點發燙。', 'When the song ends, the little crowd claps. Your ears feel hot.']],
          },
          {
            t: ['在琴盒裡放下 ¥10', 'Drop ¥10 in the guitar case'],
            fx: { money: -10, stats: { eq: 2 } },
            then: [['n', '「謝啦！祝你今天遇到喜歡的人。」', '"Thanks! Hope you meet someone you like today."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'lost-wallet',
    places: ['cafe', 'gate'],
    script: [
      ['n', '座位底下躺著一個錢包，裡面夾著一張學生證。', 'A wallet lies under a seat, a student card tucked inside.'],
      [
        'pick',
        [
          {
            t: ['照學生證上的資料找失主', 'Return it using the student card'],
            fx: { stats: { eq: 2 }, money: 30 },
            then: [['n', '失主千恩萬謝，硬塞給你一張代金券。「請你喝咖啡！」', 'The owner thanks you over and over and insists you take a voucher. "Coffee\'s on me!"']],
          },
          {
            t: ['交給店員或警衛', 'Hand it to the staff'],
            fx: { stats: { eq: 1 } },
            then: [['n', '你登記了自己的名字，心裡踏實了許多。', 'You write down your name, and feel settled.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'club-fair',
    places: ['gate'],
    slots: [0, 1],
    script: [
      ['n', '櫻花道上還有幾個社團在招募新社員。一位學長熱情地向你招手。', 'A few clubs are still recruiting along the cherry walk. An upperclassman bounds over to you.'],
      [
        'pick',
        [
          {
            t: ['去辯論社的攤位坐坐', 'Sit at the debate club stall'],
            fx: { stats: { intellect: 1, eq: 2 } },
            then: [['n', '你們為「甜粽子還是鹹粽子」爭了整整二十分鐘。', 'You argue about sweet versus savoury rice dumplings for twenty full minutes.']],
          },
          {
            t: ['去攝影社的攤位看看', 'Look at the photography club'],
            fx: { stats: { art: 2, charm: 1 } },
            then: [['n', '社長借你相機拍了幾張。取景框裡的校園，好像比平時更好看。', 'The president lends you a camera. Through the viewfinder, the campus looks better than usual.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'midnight-snack',
    places: ['dorm'],
    slots: [2, 3],
    script: [
      ['n', '室友端著一鍋泡麵推門進來：「餓不餓？加了兩個蛋。」', 'Your roommate shoulders the door open with a pot of noodles. "Hungry? There are two eggs in it."'],
      [
        'pick',
        [
          {
            t: ['一起吃，順便聊到半夜', 'Eat together and talk till late'],
            fx: { energy: 12, stats: { eq: 2 } },
            then: [['n', '你們聊起各自的家鄉，聊到窗外的燈一盞盞熄滅。', 'You talk about home until the lights outside go out one by one.']],
          },
          {
            t: ['婉拒，翻開明天的課本', 'Decline and open tomorrow\'s textbook'],
            fx: { stats: { intellect: 2 } },
            then: [['n', '泡麵的香味飄了一整晚。你的意志力，值得表揚。', 'The smell of noodles lingers all night. Your willpower deserves a medal.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'shooting-star',
    places: ['rooftop'],
    slots: [3],
    script: [
      ['n', '夜空中劃過一道細長的光。是流星。', 'A thin streak of light crosses the night sky. A shooting star.'],
      ['fx', 'flash'],
      [
        'pick',
        [
          {
            t: ['許願：期末不掛科', 'Wish: pass every exam'],
            fx: { stats: { intellect: 2 } },
            then: [['th', '……這個願望，好像得靠自己。', '...I suppose this one is down to me.']],
          },
          {
            t: ['許願：星空祭那天，不要退縮', 'Wish: not to lose my nerve at the festival'],
            fx: { stats: { charm: 1, eq: 2 } },
            then: [['th', '說出口的瞬間，心跳快了一拍。', 'The moment you say it, your heart skips.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'flyer-rush',
    places: ['gate', 'street'],
    again: true,
    from: 5,
    script: [
      ['n', '新開的手搖飲店正在發傳單。店長見你站得挺直，問你能不能幫忙半小時。', 'A new tea shop is handing out flyers. The manager, seeing you standing there, asks if you could help for half an hour.'],
      [
        'pick',
        [
          {
            t: ['幫忙發完這一沓', 'Hand out the whole stack'],
            fx: { money: 45, energy: -8 },
            then: [['n', '「辛苦啦！這是薪水，還有一杯新品。」', '"Thanks a lot! Here\'s your pay, and a cup of the new flavour."']],
          },
          {
            t: ['說自己還有事', 'Say you have somewhere to be'],
            fx: {},
            then: [['n', '店長笑著擺擺手。「下次見！」', 'The manager waves you off with a smile. "Next time!"']],
          },
        ],
      ],
    ],
  },

  // ---- with a senior ---------------------------------------------------------
  {
    id: 'qingge-notes',
    places: ['library'],
    girl: 'qingge',
    script: [
      ['n', '桌上落著一本筆記，頁邊寫滿了工整的批註，封面寫著「沈清歌」。', 'A notebook lies on the desk, its margins full of neat notes. The cover reads "Shen Qingge".'],
      [
        'pick',
        [
          {
            t: ['立刻還給她', 'Give it back to her at once'],
            fx: { aff: 3, pull: -4 },
            then: [
              ['in', 'qingge', 'surprise'],
              ['qingge', 'smile', '「……我找了一上午。謝謝。」', '"...I\'ve been looking all morning. Thank you."'],
            ],
          },
          {
            t: ['翻開看一頁，再還給她', 'Read one page, then return it'],
            fx: { aff: 1, pull: 6, stats: { intellect: 2 } },
            then: [
              ['in', 'qingge', 'angry'],
              ['qingge', 'angry', '「看到第幾頁了？」', '"How far did you get?"'],
              ['me', '「第三頁。學姊的筆記比課本好懂。」', '"Page three. Your notes make more sense than the textbook."'],
              ['qingge', 'shy', '「……下不為例。」', '"...Just this once."'],
            ],
          },
        ],
      ],
    ],
  },
  {
    id: 'linxia-race',
    places: ['field'],
    girl: 'linxia',
    script: [
      ['in', 'linxia', 'joy'],
      ['linxia', 'joy', '「來得正好！跑一百公尺，輸的人請喝運動飲料！」', '"Perfect timing! A hundred metres, loser buys the sports drinks!"'],
      [
        'pick',
        [
          {
            t: ['全力以赴', 'Give it everything'],
            fx: { aff: 3, pull: 4, stats: { fitness: 2 }, energy: -10 },
            then: [
              ['fx', 'shake'],
              ['linxia', 'smile', '「哈……哈……你比上次快多了嘛！不過還是我贏！」', '"Ha... ha... you\'re way faster than last time! Still, I win!"'],
            ],
          },
          {
            t: ['「我請，不用比了。」', '"Drinks are on me. No race needed."'],
            fx: { aff: 1, pull: -4, money: -25 },
            then: [['linxia', 'sad', '「欸——不比賽有什麼意思嘛。……不過飲料我收下了。」', '"Aww, where\'s the fun without a race? ...I\'ll take the drink, though."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'wanqing-model',
    places: ['artroom'],
    girl: 'wanqing',
    script: [
      ['in', 'wanqing', 'shy'],
      ['wanqing', 'shy', '「那個……能請你當我十五分鐘的模特兒嗎？只要坐著不動就好。」', '"Um... could you sit for me for fifteen minutes? Just keep still."'],
      [
        'pick',
        [
          {
            t: ['乖乖坐好', 'Sit still like a good model'],
            fx: { aff: 4, stats: { art: 1 } },
            then: [
              ['n', '畫室裡只有鉛筆沙沙的聲音。偶爾，她的視線會停得比需要的久一點。', 'Only the scratch of pencil fills the room. Now and then her gaze lingers a little longer than it needs to.'],
              ['wanqing', 'smile', '「好了。……畫得比我想的還要好。」', '"Done. ...It came out better than I hoped."'],
            ],
          },
          {
            t: ['「那我也畫妳。」', '"Then I\'ll draw you too."'],
            fx: { aff: 2, pull: 8, stats: { art: 2 } },
            then: [['wanqing', 'surprise', '「誒？……好、好吧。那我們交換。」', '"Eh? ...O-okay. Then we swap."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'xinglan-string',
    places: ['musicroom'],
    girl: 'xinglan',
    script: [
      ['n', '「啪」的一聲，琴絃斷了。', 'Twang. A string snaps.'],
      ['in', 'xinglan', 'angry'],
      ['xinglan', 'angry', '「……嘖。明天就要排練。」', '"...Tch. Rehearsal\'s tomorrow."'],
      [
        'pick',
        [
          {
            t: ['跑去商店街幫她買一套新弦（¥30）', 'Run to the shops for a new set (¥30)'],
            fx: { aff: 4, pull: 4, money: -30 },
            then: [['xinglan', 'shy', '「……我又沒讓你去。不過，謝了。」', '"...I didn\'t ask you to. But thanks."']],
          },
          {
            t: ['「斷了一根也能彈。搖滾嘛。」', '"You can play with one string short. It\'s rock."'],
            fx: { aff: 3, pull: -6 },
            then: [['xinglan', 'smile', '「……哈。有點道理。」她用五根弦彈完了整首歌。', '"...Huh. Fair point." She plays the whole song on five strings.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'zhiwei-bug',
    places: ['lab'],
    girl: 'zhiwei',
    script: [
      ['in', 'zhiwei', 'angry'],
      ['zhiwei', 'angry', '「別過來，我在跟一個空指標決鬥。」', '"Don\'t come over. I\'m duelling a null pointer."'],
      [
        'pick',
        [
          {
            t: ['坐下來一起查', 'Sit down and help track it'],
            fx: { aff: 3, stats: { intellect: 2 }, energy: -10 },
            then: [
              ['n', '兩個小時後，螢幕上終於跳出一行綠色的「通過」。', 'Two hours later, a green "passed" finally appears on the screen.'],
              ['zhiwei', 'shy', '「……也就比我慢一點點。還行吧。」', '"...Only a little slower than me. Not bad."'],
            ],
          },
          {
            t: ['給她遞一杯熱可可', 'Bring her a hot cocoa'],
            fx: { aff: 3, pull: 4, money: -26 },
            then: [['zhiwei', 'smile', '「……補充糖分有助於除錯。我是說，謝啦。」', '"...Sugar intake helps debugging. I mean, thanks."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'tangmi-prank',
    places: ['cafe'],
    girl: 'tangmi',
    script: [
      ['in', 'tangmi', 'tease'],
      ['tangmi', 'tease', '「新品試喝，免費哦～」', '"Free taste of our new drink~"'],
      ['n', '你喝了一大口。——是鹹的。', 'You take a big gulp. It is salty.'],
      ['fx', 'shake'],
      [
        'pick',
        [
          {
            t: ['面不改色地喝完', 'Finish it without blinking'],
            fx: { aff: 4, pull: 6 },
            then: [['tangmi', 'surprise', '「誒？！你、你還真喝完了？……有意思。」', '"Eh?! Y-you actually drank it all? ...Interesting."']],
          },
          {
            t: ['把杯子推回去：「學姊也嚐嚐？」', 'Push the cup back: "Your turn?"'],
            fx: { aff: 3, pull: 10 },
            then: [['tangmi', 'shy', '「……被將軍了呢。好吧，今天的蛋糕算我的。」', '"...Checkmate. Fine, today\'s cake is on me."']],
          },
        ],
      ],
    ],
  },
  {
    id: 'bailu-saturn',
    places: ['rooftop'],
    girl: 'bailu',
    slots: [2, 3],
    script: [
      ['in', 'bailu', 'normal'],
      ['bailu', 'normal', '「……土星。要看嗎。」', '"...Saturn. Want to see?"'],
      ['n', '她把望遠鏡讓到一邊。目鏡裡，一顆帶著光環的小小星球靜靜懸著。', 'She steps aside from the telescope. In the eyepiece, a small ringed world hangs quietly.'],
      [
        'pick',
        [
          {
            t: ['安靜地看很久', 'Look for a long time, quietly'],
            fx: { aff: 4, pull: -4, stats: { eq: 2 } },
            then: [['bailu', 'smile', '「……你看星星的樣子，和我很像。」', '"...You look at stars the way I do."']],
          },
          {
            t: ['「好漂亮！學姊也來看！」', '"It\'s beautiful! You look too!"'],
            fx: { aff: 2, pull: 8 },
            then: [['bailu', 'shy', '「……我看過很多次了。」她還是湊了過來。', '"...I\'ve seen it many times." She leans in anyway.']],
          },
        ],
      ],
    ],
  },
  {
    id: 'qingge-street',
    places: ['street'],
    girl: 'qingge',
    script: [
      ['in', 'qingge', 'surprise'],
      ['n', '你在書店門口撞見了會長。她懷裡抱著一本封面很可愛的少女漫畫。', 'You run into the president outside the bookshop, a very cute shoujo manga in her arms.'],
      ['qingge', 'angry', '「……這是給妹妹買的。」', '"...This is for my sister."'],
      [
        'pick',
        [
          {
            t: ['「我也在追這一部。」', '"I\'m reading that one too."'],
            fx: { aff: 4, pull: 4 },
            then: [['qingge', 'shy', '「……真的？那、第七卷的結局，你怎麼看？」', '"...Really? Then, what did you make of volume seven\'s ending?"']],
          },
          {
            t: ['點點頭，什麼也不問', 'Nod and ask nothing'],
            fx: { aff: 3, pull: -6 },
            then: [['qingge', 'smile', '「……你很懂分寸。」', '"...You know when not to ask."']],
          },
        ],
      ],
    ],
  },
];
