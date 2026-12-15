// Short reactions used outside the story chapters: everyday chats (by how the
// hero's approach landed), presents (by her taste) and dates.
// Each line is [expression, 中文, English].
export const CHAT_LINES = {
  qingge: {
    sweet: [
      [
        'smile',
        '「你上次說的那本書，我讀完了。……結尾比我想的要好。」',
        '"That book you mentioned. I finished it. ...The ending was better than I expected."',
      ],
      ['shy', '「我在整理檔案。你要是沒事，可以坐那邊。」', '"I\'m sorting archives. If you\'re free, you may sit over there."'],
    ],
    near: [
      ['normal', '「課業跟得上嗎？有不懂的可以來問。」', '"Keeping up with classes? You may ask if you get stuck."'],
      ['normal', '「今天的會議很長。不過，不算糟。」', '"Today\'s meeting was long. Not dreadful, though."'],
    ],
    forward: [['angry', '「……距離。請保持學生會規定的社交距離。」', '"...Distance. Please observe council-approved personal space."']],
    distant: [['sad', '「最近很忙嗎。……沒什麼，隨口一問。」', '"Busy lately? ...Never mind. Idle question."']],
  },
  linxia: {
    sweet: [
      ['joy', '「來得正好！陪我拉伸，順便聽我講今天的破紀錄！」', '"Perfect timing! Help me stretch and hear about today\'s record!"'],
      ['shy', '「你今天這身……還挺精神的嘛。」', '"That outfit today... you look pretty sharp."'],
    ],
    near: [
      ['smile', '「吃了嗎？運動前不能空腹哦！」', '"Eaten yet? Never train on an empty stomach!"'],
      ['smile', '「下次一起晨跑吧，六點，不許賴床。」', '"Morning run next time. Six sharp. No sleeping in."'],
    ],
    forward: [['surprise', '「等、等一下，太近了啦！我剛跑完一身汗！」', '"W-wait, too close! I just ran, I\'m all sweaty!"']],
    distant: [['sad', '「……你最近是不是在躲我？我說錯什麼了嗎？」', '"...Are you avoiding me lately? Did I say something wrong?"']],
  },
  wanqing: {
    sweet: [
      ['smile', '「今天的光很好。我想把它留下來……也想讓你看看。」', '"The light is lovely today. I want to keep it... and show it to you."'],
      ['shy', '「你來了。我、我正好畫到需要有人說說話的地方。」', '"You came. I-I\'d just reached the part where I need someone to talk to."'],
    ],
    near: [
      ['normal', '「要喝花茶嗎？美術社常備著。」', '"Would you like some flower tea? The club always keeps some."'],
      ['smile', '「顏料的味道，習慣了嗎？」', '"Used to the smell of paint yet?"'],
    ],
    forward: [['shy', '「那、那個……太突然的話，我的手會抖，線會歪的。」', '"U-um... if you\'re that sudden my hand shakes and the lines go crooked."']],
    distant: [['sad', '「……最近的畫，顏色有點冷。大概是我的心情吧。」', '"...My colours have been cold lately. Probably my mood."']],
  },
  xinglan: {
    sweet: [
      ['tease', '「來了也不出聲。……還行，比那些咋咋呼呼的強。」', '"Shows up, says nothing. ...Not bad. Beats the noisy ones."'],
      ['normal', '「這段和聲，你聽。只放一遍。」', '"This harmony. Listen. I\'m playing it once."'],
    ],
    near: [
      ['normal', '「嗯。坐。別碰效果器。」', '"Mm. Sit. Don\'t touch the pedals."'],
      ['normal', '「今天嗓子狀態一般。少說話。」', '"Voice isn\'t great today. Less talking."'],
    ],
    forward: [['angry', '「太黏了。退後三步，我要練琴。」', '"Too clingy. Three steps back. I\'m practising."']],
    distant: [['tease', '「喲，稀客。還以為你迷路了。」', '"Well, a rare guest. Thought you\'d got lost."']],
  },
  zhiwei: {
    sweet: [
      ['shy', '「你來得正好——不是我在等你！是這個演算法缺個聽眾。」', '"Good timing— not that I was waiting! This algorithm needs an audience."'],
      ['joy', '「看！跑通了！快誇我……我是說，快看輸出。」', '"Look! It runs! Praise m— I mean, look at the output."'],
    ],
    near: [
      ['normal', '「別站我後面，我寫程式碼的時候後背有感應。」', '"Don\'t stand behind me. My back can tell when I\'m coding."'],
      ['normal', '「奶茶放左邊。右邊是滑鼠的領地。」', '"Bubble tea on the left. The right belongs to the mouse."'],
    ],
    forward: [['angry', '「近、近到看得見我螢幕了！隱私！」', '"T-too close, you can see my screen! Privacy!"']],
    distant: [['angry', '「哼，三天沒來。誰、誰數了，日誌裡自己寫著的。」', '"Hmph. Three days. N-nobody counted. It\'s in the logs."']],
  },
  tangmi: {
    sweet: [
      ['tease', '「學弟今天的眼神很有進攻性呢～我接招了哦。」', '"Such a bold look today, junior~ challenge accepted."'],
      ['joy', '「來來來，新口味！張嘴——啊～」', '"Come, come, a new flavour! Open up— aah~"'],
    ],
    near: [
      ['smile', '「歡迎光臨～老位置給你留著呢。」', '"Welcome~ your usual seat is waiting."'],
      ['smile', '「今天想喝甜一點，還是苦一點？」', '"Feeling sweet today, or bitter?"'],
    ],
    forward: [['surprise', '「哎呀哎呀，太著急可不行～慢慢來才有意思嘛。」', '"My, my. So hasty~ slow is where the fun is."']],
    distant: [['sad', '「這麼冷淡……是我逗得太過分了嗎？」', '"So distant... did I tease you too much?"']],
  },
  bailu: {
    sweet: [
      ['smile', '「……今晚的雲會在九點散開。我想，你會想知道。」', '"...The clouds will clear at nine tonight. I thought you would want to know."'],
      ['shy', '「你的腳步聲。我已經能聽出來了。」', '"Your footsteps. I can tell them apart now."'],
    ],
    near: [
      ['normal', '「……坐。風有點大。」', '"...Sit. It\'s windy."'],
      ['normal', '「今天看得見木星。」', '"Jupiter is visible today."'],
    ],
    forward: [['surprise', '「……太亮了。靠得太近，會看不見星星。」', '"...Too bright. Come too close and the stars disappear."']],
    distant: [['sad', '「……最近的夜晚，有點長。」', '"...The nights have felt long lately."']],
  },
};

export const GIFT_LINES = {
  qingge: {
    love: ['shy', '「……這個，我很喜歡。謝謝你記得。」', '"...I like this very much. Thank you for remembering."'],
    like: ['smile', '「很實用。我會好好用的。」', '"Practical. I shall put it to good use."'],
    fine: ['normal', '「謝謝。心意我收下了。」', '"Thank you. I accept the thought."'],
    hate: ['angry', '「……你覺得我會用這個嗎。」', '"...Do you imagine I would use this?"'],
  },
  linxia: {
    love: ['joy', '「哇——！你怎麼知道我想要這個！愛死你了！……啊，口誤！」', '"Whoa! How did you know I wanted this? I love y— slip of the tongue!"'],
    like: ['smile', '「嘿嘿，謝啦！夠意思！」', '"Hee hee, thanks! You\'re a pal!"'],
    fine: ['normal', '「給我的？謝謝你呀！」', '"For me? Thanks!"'],
    hate: ['sad', '「呃……謝、謝謝？這個我不太會用……」', '"Er... th-thanks? I don\'t really know what to do with this..."'],
  },
  wanqing: {
    love: ['shy', '「好漂亮……我捨不得用，可以先擺在窗臺上嗎？」', '"It\'s lovely... I can\'t bear to use it. May I keep it on the windowsill first?"'],
    like: ['smile', '「謝謝你。看到它，我就會想起今天。」', '"Thank you. When I look at it, I\'ll remember today."'],
    fine: ['smile', '「你有心了，謝謝。」', '"That\'s thoughtful of you. Thank you."'],
    hate: ['sad', '「啊……謝謝。我會、會試著用用看的。」', '"Oh... thank you. I\'ll, um, try to use it."'],
  },
  xinglan: {
    love: ['surprise', '「……你從哪搞到的。行，算你有品位。」', '"...Where did you dig this up. Fine. You\'ve got taste."'],
    like: ['tease', '「還行。放那兒吧。」', '"Not bad. Leave it there."'],
    fine: ['normal', '「嗯。謝了。」', '"Mm. Thanks."'],
    hate: ['angry', '「……你看我像會要這個的人？」', '"...Do I look like someone who wants this?"'],
  },
  zhiwei: {
    love: [
      'shy',
      '「這、這個是限定款……！才不是特別開心，只是手感確實不錯。」',
      '"Th-this is the limited run...! I\'m not especially happy. It just feels nice, that\'s all."',
    ],
    like: ['smile', '「哼，眼光勉強及格。」', '"Hmph. Your taste scrapes a pass."'],
    fine: ['normal', '「放桌上吧。……謝謝。」', '"Put it on the desk. ...Thanks."'],
    hate: ['angry', '「這個對寫程式碼有什麼幫助？你說說看。」', '"And how does this help me write code? Do explain."'],
  },
  tangmi: {
    love: ['joy', '「呀——！學弟好懂我！獎勵你一個飛吻～啾。」', '"Eee! You get me, junior! Have a blown kiss~ mwah."'],
    like: ['smile', '「好可愛！我會好好珍惜的哦～」', '"So cute! I\'ll treasure it~"'],
    fine: ['smile', '「謝謝學弟～下次請你喝咖啡。」', '"Thanks, junior~ coffee\'s on me next time."'],
    hate: ['normal', '「嗯……心意滿分，選品零分哦？」', '"Hmm... full marks for the thought, zero for the choice?"'],
  },
  bailu: {
    love: ['shy', '「……很暖。像把一小塊夜空裝進了手裡。」', '"...It\'s warm. Like holding a small piece of the night sky."'],
    like: ['smile', '「……謝謝。我會帶到頂樓去。」', '"...Thank you. I\'ll take it up to the roof."'],
    fine: ['normal', '「……謝謝。」', '"...Thank you."'],
    hate: ['sad', '「……這個，太吵了。」', '"...This is too loud."'],
  },
};

/** One line she says on a date, by how the evening went ('sweet' zone or not). */
export const DATE_LINES = {
  qingge: {
    good: ['shy', '「……今天沒有看一次手錶。這對我來說很少見。」', '"...I didn\'t check my watch once today. That is rare for me."'],
    ok: ['normal', '「偶爾這樣，也不壞。」', '"Once in a while, this isn\'t bad."'],
  },
  linxia: {
    good: ['joy', '「今天超——開心！下次去更遠的地方吧！」', '"Today was SO much fun! Let\'s go further next time!"'],
    ok: ['smile', '「走了好多路，正好當訓練！」', '"So much walking. Counts as training!"'],
  },
  wanqing: {
    good: ['shy', '「今天的你，我想一筆一筆都記下來。」', '"I want to remember today\'s you, stroke by stroke."'],
    ok: ['smile', '「謝謝你陪我。很放鬆。」', '"Thank you for coming with me. It was restful."'],
  },
  xinglan: { good: ['shy', '「……不賴。下次，也可以。」', '"...Not bad. Next time is... fine too."'], ok: ['normal', '「嗯。還行。」', '"Mm. Okay."'] },
  zhiwei: {
    good: ['shy', '「才不是約會！是……線下聯調。成功的那種。」', '"It\'s not a date! It\'s... an offline integration test. A successful one."'],
    ok: ['normal', '「偶爾離開螢幕，對視力有好處。」', '"Leaving the screen occasionally is good for the eyes."'],
  },
  tangmi: {
    good: ['shy', '「……糟糕。今天好像是我被逗到了。」', '"...Uh-oh. I think I was the one who got flustered today."'],
    ok: ['smile', '「今天也辛苦學弟陪我啦～」', '"Thanks for keeping me company again, junior~"'],
  },
  bailu: {
    good: ['smile', '「……今天，地上也有很好看的東西。」', '"...Today there were beautiful things on the ground, too."'],
    ok: ['normal', '「……人有點多。但還好。」', '"...Rather crowded. But all right."'],
  },
};

/** What a senior who caught the hero on a date with someone else says. */
export const JEALOUS_LINES = {
  qingge: ['sad', '「……原來如此。打擾了。」', '"...I see. Pardon the intrusion."'],
  linxia: ['sad', '「啊……你們要出去啊。嗯，玩得開心！」', '"Oh... you two are going out. Right. Have fun!"'],
  wanqing: ['sad', '「……」（她低下頭，鉛筆斷了。）', '"..." (She lowers her head. Her pencil snaps.)'],
  xinglan: ['angry', '「呵。隨便你。」', '"Heh. Suit yourself."'],
  zhiwei: ['angry', '「……笨蛋。大笨蛋。」', '"...Idiot. Enormous idiot."'],
  tangmi: ['tease', '「哎呀～學弟真受歡迎呢。」（她的笑沒有到眼睛。）', '"My~ how popular you are, junior." (Her smile stops short of her eyes.)'],
  bailu: ['sad', '「……今晚的雲，好像不會散了。」', '"...I don\'t think the clouds will clear tonight."'],
};
