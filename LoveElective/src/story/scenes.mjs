// The opening of the game and its endings, in the same step format as
// src/story/chapters.mjs. ['pf', 中文, English] is a line from Professor Wen.
export const PROLOGUE = [
  ['bg', 'gate'],
  [
    'n',
    '九月，白鷺學院。社團博覽會擠滿了整條櫻花道。你拖著行李箱，跟著人潮往前挪。',
    'September at Egret Academy. Club stalls crowd both sides of the cherry avenue, and the stream of people carries you and your suitcase along.',
  ],
  ['th', '原來，這就是大學生活啊。', 'University life starts today.'],
  ['n', '一張淡粉色的傳單隨風翻了兩圈，剛好停在你腳邊。', 'A pale pink flyer blows up against your foot.'],
  [
    'n',
    '《心動選修課》戀愛心理學實作。兩學分，不考試，不點名。',
    '"Love Elective": Practical Psychology of Romance. 2 credits. No exam. No roll call.',
  ],
  ['bg', 'classroom'],
  [
    'n',
    '你忍不住溜進階梯教室探個究竟。講台上的教授把眼鏡往上推了推。',
    'Curiosity takes you into the lecture hall. At the lectern, the professor pushes up her glasses.',
  ],
  ['pf', '「歡迎來修這堂課。我姓溫。這學期，只交一份作業。」', '"Welcome to this course. My name is Wen. It has exactly one assignment."'],
  [
    'pf',
    '「期末的星空祭之前，請各位好好認識一個人。最後那天晚上，親口告訴對方你的心意。」',
    '"Before the Star Festival on the last night of term, truly get to know one person. Then tell them how you feel, in your own words."',
  ],
  ['pf', '「給各位三個小提醒。第一，想認識一個人，就去她常去的地方走走。」', '"Three reminders. One: to know someone, go where she is."'],
  [
    'pf',
    '「第二，每個人舒服的距離都不一樣。有人希望你再靠近一點，有人需要多一點空間。別急著替她決定。」',
    '"Two: everyone carries a ruler in their heart. Some like you close; some need room. Too hasty or too distant, and the measure is off."',
  ],
  [
    'pf',
    '「第三，記得照顧好自己。學識、體能、才藝、談吐，還有……出門前，記得照一下鏡子。」',
    '"Three: look after yourself first. Learning, fitness, talent, conversation, and yes, dressing well."',
  ],
  [
    'th',
    '三十天，七位各有故事的學姊。還有一份，連找人代交都沒辦法的作業。',
    'Thirty days. Seven seniors, each with a story. And one assignment nobody can do for you.',
  ],
  [
    'n',
    '【提示】在校園地圖選個地方逛逛。每天分上午、下午、傍晚和夜晚。打開手機，就能查看好感度、任務和背包。',
    '[Tip] Pick a place on the campus map. Each day has four parts: morning, afternoon, evening and night. The phone in the top-right corner shows affection, tasks and your bag.',
  ],
];

/** The last night, before the hero chooses whom to speak to. */
export const FINALE_INTRO = [
  ['bg', 'festival', 'night'],
  [
    'n',
    '第三十天，星空祭。校園的燈一盞盞熄了，只剩攤位的燈籠，和頭頂那道銀河。',
    'Day thirty: the Star Festival. The whole campus is dark but for the lanterns on the stalls and the galaxy overhead.',
  ],
  ['pf', '「該交作業囉。快去吧，別讓那個人等太久。」', '"The assignment is due. Go on. Don\'t keep that person waiting."'],
];

export const ENDINGS = {
  qingge: {
    love: [
      ['bg', 'rooftop'],
      ['in', 'qingge', 'shy'],
      [
        'n',
        '九點整。清歌把臂章交給副會長，獨自走上頂樓。',
        "Nine o'clock exactly. Qingge hands her armband to the vice president and climbs to the roof alone.",
      ],
      [
        'qingge',
        'shy',
        '「今晚，我先不當會長。所以，接下來說的每一句話，都是私事。」',
        '"Tonight I am not the president. So nothing I say next is official business."',
      ],
      ['me', '「清歌，我喜歡妳。喜歡妳認真的樣子，也喜歡妳一忙起來，連茶都放涼了還不知道的樣子。」', '"Qingge, I like you. The diligent you, and the you who lets her tea go cold."'],
      ['fx', 'heart'],
      ['qingge', 'joy', '「……核准。這是我簽過的申請裡，唯一一份連想都不用想的。」', '"...Approved. No application I have ever signed needed less thought."'],
    ],
    friend: [
      ['bg', 'rooftop'],
      ['in', 'qingge', 'sad'],
      [
        'qingge',
        'sad',
        '「謝謝你願意告訴我。只是，我還沒準備好回答你。」',
        '"Thank you for telling me. But I am not yet ready to answer feelings like these."',
      ],
      [
        'qingge',
        'smile',
        '「下學期……還是要來圖書館喔。這句，也算私事。」',
        '"Next term... please keep coming to the library. That is not official business."',
      ],
    ],
  },
  linxia: {
    love: [
      ['bg', 'field'],
      ['in', 'linxia', 'shy'],
      [
        'n',
        '夜裡的操場空蕩蕩的。林夏站在起跑線上，難得一句話也沒說。',
        'The field is empty at night. Lin Xia stands on the starting line, unusually quiet.',
      ],
      [
        'me',
        '「林夏，我喜歡妳。以後每一場比賽，我都想在終點等妳。」',
        '"Lin Xia, I like you. I want to be at the finish line of every race you run."',
      ],
      ['fx', 'heart'],
      [
        'linxia',
        'joy',
        '「笨蛋！這種事要早點講啦！我、我都打算自己先說了耶！」',
        '"You dummy! Say these things sooner! I-I was all set to say it first!"',
      ],
      ['linxia', 'shy', '「那就說好囉。以後，不准跑到我看不到的地方。」', '"It\'s a deal, then. From now on you don\'t run out of my sight."'],
    ],
    friend: [
      ['bg', 'field'],
      ['in', 'linxia', 'surprise'],
      ['linxia', 'surprise', '「欸、欸欸？！等一下，我的腦袋還在暖身啦……」', '"H-huh?! Wait, my brain\'s still warming up..."'],
      [
        'linxia',
        'smile',
        '「……給我一點時間，好不好？在那之前，你還是要陪我跑喔！」',
        '"...Give me a little time, okay? Until then, keep being my pacer!"',
      ],
    ],
  },
  wanqing: {
    love: [
      ['bg', 'artroom'],
      ['in', 'wanqing', 'shy'],
      [
        'n',
        '美術教室窗外，滿天都是星星。畫架上擺著那幅畫，畫裡的人正站在光裡。',
        'Beyond the art room windows the sky is full of stars. On the easel stands the figure in the light.',
      ],
      ['me', '「晚晴，我喜歡妳。我想一直留在妳的畫裡，也想一直陪在妳身邊。」', '"Wanqing, I like you. I want to stay in your paintings, and beside you."'],
      ['fx', 'heart'],
      [
        'wanqing',
        'joy',
        '「我也是……答案我早就畫好了。只是一直不敢拿給你看。」',
        '"So do I... I painted my answer long ago. I just never dared show you."',
      ],
      ['wanqing', 'shy', '「以後，可以讓我多畫幾張嗎？只畫你站在門邊的樣子，好像有點可惜。」', '"From now on, let me paint more of you. Not just the one in the doorway."'],
    ],
    friend: [
      ['bg', 'artroom'],
      ['in', 'wanqing', 'shy'],
      [
        'wanqing',
        'shy',
        '「謝謝你……我真的很開心。只是，我的心還像沒乾的水彩，輕輕一碰就會暈開。」',
        '"Thank you... I\'m so glad. But my heart is like wet watercolour. I daren\'t touch it yet."',
      ],
      ['wanqing', 'smile', '「等它乾了，你會是第一個知道的人。」', '"When it dries, you\'ll be the first to know."'],
    ],
  },
  xinglan: {
    love: [
      ['bg', 'musicroom'],
      ['in', 'xinglan', 'normal'],
      [
        'n',
        '壓軸表演結束。後台只剩你們兩個，還有一把沒收進琴盒的吉他。',
        'The closing set is over. Backstage, there is only the two of you and a guitar not yet in its case.',
      ],
      ['me', '「星瀾，我喜歡妳。我不吵妳，也不黏妳。可是，我想一直都在。」', '"Xinglan, I like you. I won\'t crowd you or cling. But I want to stay."'],
      ['fx', 'heart'],
      ['xinglan', 'shy', '「……嘖。想講的都被你講完了。」', '"...Tch. You took all the good lines."'],
      [
        'xinglan',
        'smile',
        '「第一排左邊那個位子，以後固定留給你。……我在跟你告白，聽懂沒？」',
        '"Front row left is your seat from now on. That\'s a confession. Got it?"',
      ],
    ],
    friend: [
      ['bg', 'musicroom'],
      ['in', 'xinglan', 'normal'],
      ['xinglan', 'normal', '「……我聽到了。可是，現在還沒辦法回答你。」', '"...I heard you. I can\'t give you an answer right now."'],
      ['xinglan', 'tease', '「位子先幫你留著。別弄丟啦。」', '"The seat stays saved, though. Don\'t lose it."'],
    ],
  },
  zhiwei: {
    love: [
      ['bg', 'rooftop'],
      ['in', 'zhiwei', 'shy'],
      [
        'n',
        '知微按下 Enter。頂樓的燈串一盞接著一盞亮起，拼成一行字。HELLO, WORLD → HELLO, YOU。',
        'Zhiwei presses Enter. The rooftop lights come on in sequence and spell out: HELLO, WORLD → HELLO, YOU.',
      ],
      [
        'me',
        '「知微，我喜歡妳。妳那些口是心非的話，我想聽一輩子。」',
        '"Zhiwei, I like you. I want to hear you say the opposite of what you mean for the rest of my life."',
      ],
      ['fx', 'heart'],
      [
        'zhiwei',
        'angry',
        '「誰、誰口是心非了！我……我也喜歡你。這句是認真的！我只說一次喔！」',
        '"Wh-who says the opposite! I... I like you too. That one\'s true! I\'m saying it once!"',
      ],
      ['zhiwei', 'shy', '「……好啦。兩次也可以。」', '"...Fine. Twice is allowed."'],
    ],
    friend: [
      ['bg', 'rooftop'],
      ['in', 'zhiwei', 'surprise'],
      ['zhiwei', 'surprise', '「等、等一下！這個輸入值超出我預設的範圍了啦！」', '"W-wait! This input is outside my expected range!"'],
      ['zhiwei', 'shy', '「……給我一點時間除錯。這段時間，你不准換隊友喔。」', '"...I need time to debug. Until then you are not to change teammates."'],
    ],
  },
  tangmi: {
    love: [
      ['bg', 'cafe'],
      ['in', 'tangmi', 'normal'],
      [
        'n',
        '咖啡店打烊了。唐蜜摘下髮飾，收起笑容，認認真真地看著你。',
        'In the closed café, Tang Mi wears no bow and no smile. She simply looks at you, in earnest.',
      ],
      ['me', '「唐蜜，我喜歡妳。笑起來甜甜的妳，還有現在沒在笑的妳，我都喜歡。」', '"Tang Mi, I like you. The sweet you and the unsmiling you alike."'],
      ['fx', 'heart'],
      ['tangmi', 'shy', '「……真是的。本來還想逗你到最後一秒的。」', '"...Honestly. I meant to tease you right to the end."'],
      [
        'tangmi',
        'joy',
        '「我也喜歡你。這次，沒有『每位客人都有』喔。只有你有。」',
        '"I like you too. No \'every customer gets one\' this time. Only you do."',
      ],
    ],
    friend: [
      ['bg', 'cafe'],
      ['in', 'tangmi', 'smile'],
      ['tangmi', 'smile', '「哎呀，被學弟搶先了耶。」', '"Oh my~ the junior got there first."'],
      [
        'tangmi',
        'normal',
        '「……再給我一點時間，好不好？我想好好回答你，這次不開玩笑。」',
        '"...Give me a little longer? I want to answer you in a way that isn\'t a joke."',
      ],
    ],
  },
  bailu: {
    love: [
      ['bg', 'rooftop'],
      ['in', 'bailu', 'smile'],
      [
        'n',
        '銀河橫過夜空。白露把望遠鏡對準一顆很暗的星星。',
        'The galaxy spans the whole sky. Bai Lu points the telescope at a very faint star.',
      ],
      [
        'bailu',
        'smile',
        '「那顆星星的光，走了好多年才到這裡。……有句話，我也走了好久。」',
        '"That star\'s light travelled for years to get here. ...My words took a long time too."',
      ],
      ['me', '「白露，我喜歡妳。以後每一個放晴的晚上，我都陪妳等。」', '"Bai Lu, I like you. Every clear night from now on, I\'ll wait with you."'],
      ['fx', 'heart'],
      ['bailu', 'shy', '「……我也喜歡你。從我光聽腳步聲，就知道是你的那天開始。」', '"...I like you too. Since the day I could tell your footsteps apart."'],
    ],
    friend: [
      ['bg', 'rooftop'],
      ['in', 'bailu', 'normal'],
      [
        'bailu',
        'normal',
        '「……謝謝你。這句話，我想再多看一會兒。就像剛發現一顆星星那樣。」',
        '"...Thank you. I want to look at those words a while longer, like a newly found star."',
      ],
      ['bailu', 'smile', '「明天晚上，你還會來嗎？」', '"Will you come again tomorrow night?"'],
    ],
  },
};

/** When the hero confesses to no one. */
export const ENDING_SOLO = [
  ['bg', 'rooftop'],
  ['n', '星空祭的煙火升起又落下。你一個人靠著頂樓的欄杆。', 'The festival fireworks rise and fall. You lean on the rooftop railing, alone.'],
  [
    'th',
    '作業沒交成。可是這三十天裡認識的每個人，都還在這座校園裡。',
    'The assignment was not handed in. But everyone you met in these thirty days is still on this campus.',
  ],
  ['pf', '「這堂課可以重修喔。下學期見。」', '"This course may be retaken. See you next term."'],
];
