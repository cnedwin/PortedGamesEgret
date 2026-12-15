// Each class has a practical assignment and a conversation at the same desk.
// The two replies leave different traces in the finished work.
const lesson = (name, question, close, listen, warm, calm) => ({ name, question, answers: [close, listen], replies: [warm, calm] });

export const COURSES = {
  qingge: {
    name: ['電影與愛情','Love on Film'], scene: 'classroom', slot: 0,
    project: [['散場後，我還在','After the Credits'],['留一格給明天','One Frame for Tomorrow']],
    lessons: [
      lesson(['倒敘的車站','Flashback'],['如果主角沒追上車，這樣也算愛情片嗎？','If he misses the train, is it still a love story?'],
        ['他喜歡的是留在月台的人','He loves the one who stayed.'],['我想先聽她怎麼說','Let her tell us.'],
        ['……那你呢？你會為誰留下來？','And you? Who would you stay for?'],['那我們把最後一幕留給她。','Then she gets the final scene.']),
      lesson(['沒有台詞的雨','A Silent Rain'],['傘只夠一個人撐，你打算怎麼拍？','One umbrella, only room for one. Your call.'],
        ['靠近一點就夠了','Let them stand closer.'],['換她替他撐一次','Let her hold it this time.'],
        ['示範一下？攝影機又沒開。','Show me? The camera is off.'],['嗯，不必總是同一個人淋雨。','Right. Take turns getting wet.']),
      lesson(['雙人剪輯室','Final Cut'],['片尾的名字，要怎麼排？','How do we sign the credits?'],
        ['用「清歌和我」','“Qingge and me.”'],['一人寫下對方的名字','Write each other’s names.'],
        ['我本來也這樣打了。你不准笑。','I typed that too. No laughing.'],['你的名字，我練了好幾遍。','I practised writing yours.']),
    ],
  },
  linxia: {
    name: ['運動與健康','Sports & Health'], scene: 'field', slot: 1,
    project: [['雙人接力紀念照','Relay for Two'],['兩人的配速筆記','Our Pace Notes']],
    lessons: [
      lesson(['起跑的暗號','First Handoff'],['我喊三二一，你怎麼老是看我？','Why look at me during the countdown?'],
        ['妳笑的時候就是起跑點','Your smile is my cue.'],['先對好呼吸再跑','Matching our breathing.'],
        ['那我不就天天都得笑給你看？','Guess I owe you a smile every day!'],['行，下次聽我數拍。','Deal. Follow my count.']),
      lesson(['彎道換手','On the Bend'],['轉彎以後，還有力氣跑嗎？','Anything left after that bend?'],
        ['妳來追我就有','Only if you chase me.'],['一起把步伐放慢吧','Let’s slow down together.'],
        ['你完了，我最喜歡追人。','Bad news. I love a chase.'],['第一次有人願意等我喘口氣。','Nobody ever waits for me to breathe.']),
      lesson(['校運會決賽','Sports Day'],['快看！司令台在拍我們。','Look! They’re taking our photo.'],
        ['靠過來，一起比個心','Come closer. Make a heart.'],['舉起我們的號碼布','Hold up our numbers.'],
        ['這張我會洗兩份，你不准躲。','Two prints. No hiding.'],['背面留給你，寫好下次的目標。','Write our next goal on the back.']),
    ],
  },
  wanqing: {
    name: ['人像攝影','Portrait Studio'], scene: 'artroom', slot: 1,
    project: [['你眼裡的我','Through Your Eyes'],['午後的底片','Afternoon Negatives']],
    lessons: [
      lesson(['窗邊的光','Window Light'],['我好像不知道手要放哪裡。','I never know what to do with my hands.'],
        ['借妳牽一下？','Take mine?'],['像平常畫畫那樣就好','Pretend you’re sketching.'],
        ['那你還有手按快門嗎？','And how will you press the shutter?'],['這樣就自在多了。','That feels like me again.']),
      lesson(['留白練習','Negative Space'],['右邊留這麼空，要放什麼？','What goes in that empty space?'],
        ['等一下我也要入鏡','I’ll stand there.'],['讓風把樹影送進來','A shadow in the breeze.'],
        ['那我幫你設十秒倒數。','I’ll set the ten-second timer.'],['等一下，葉子動了！','Wait! The leaves just moved.']),
      lesson(['畢展相紙','Exhibition Print'],['展覽結束後，這張給誰好呢？','Who keeps the print after the show?'],
        ['想放在我桌上','My desk needs it.'],['留給妳挑下一次的光','You. Pick our next light.'],
        ['那我在背面留一句，只有你能看。','I’ll write you something on the back.'],['下次換你站在光裡。','Next time, you stand in the light.']),
    ],
  },
  xinglan: {
    name: ['流行音樂創作','Pop Songwriting'], scene: 'musicroom', slot: 2,
    project: [['耳機分你一半','One Earbud Each'],['第二軌和聲','Harmony on Track Two']],
    lessons: [
      lesson(['鼓機暖身','Sound Check'],['鼓聲停的時候，你聽到什麼？','What did you hear when the beat stopped?'],
        ['妳在哼我的旋律','You humming my tune.'],['有隻貓跟著唱','A cat singing along.'],
        ['被發現了。這段我很喜歡。','Caught me. I like that bit.'],['可以，找牠當特別來賓。','Good. We found our guest star.']),
      lesson(['副歌合奏','Duet'],['第二段，要不要換你唱？','Want to sing the second verse?'],
        ['妳得陪我唱完','Stay on the mic with me.'],['我幫妳墊低音','I’ll sing the low part.'],
        ['一支麥克風喔，敢不敢？','One mic. Dare you?'],['有你在下面接，我就敢唱高一點。','With you there I can reach higher.']),
      lesson(['草地音樂祭','Festival Set'],['下台前讓我再說一句。','One more thing before we go.'],
        ['一起說「這首送給你」','“This song is for you.”'],['先跟台下說謝謝','Thank the crowd.'],
        ['我剛剛是轉過去對你說的。','I turned to say it to you.'],['還要謝謝陪我練到末班車的人。','And you, for staying till the last train.']),
    ],
  },
  zhiwei: {
    name: ['人工智慧導論','Intro to AI'], scene: 'lab', slot: 0,
    project: [['校園找伴小程式','Campus Companion'],['校園空位地圖','Campus Seat Finder']],
    lessons: [
      lesson(['標記空位','Label the Seats'],['如果我把旁邊的座位留空呢？','What if I leave this seat open?'],
        ['標成「留給我」','Tag it “Saved for me”.'],['讓妳決定要不要公開','You choose who sees it.'],
        ['這欄位只有一個人能填。','Only one person may fill that field.'],['嗯，預設不公開。','Private by default. I like that.']),
      lesson(['雨天資料','Rainy Day Data'],['下雨了，系統建議帶傘。還有呢？','It says to take an umbrella. Anything else?'],
        ['順便提醒我去接妳','Remind me to meet you.'],['標出有遮雨棚的路','Map a covered route.'],
        ['那我可以先輸入明天嗎？','Can I put in tomorrow already?'],['這條路繞一點，可以多聊一會兒。','A detour gives us time to talk.']),
      lesson(['校園版上線','Campus Launch'],['測試帳號要刪掉了喔。','Time to delete our test accounts.'],
        ['保留第一次配對吧','Keep our first match.'],['先把回饋整理給妳','File our feedback first.'],
        ['我有截圖。咳，這算測試紀錄。','I took a screenshot. For testing.'],['你的第一條建議，我已經背起來了。','I know your first note by heart.']),
    ],
  },
  tangmi: {
    name: ['咖啡與甜點','Coffee & Sweets'], scene: 'cafe', slot: 2,
    project: [['第二杯給你','The Second Cup'],['午後限定手寫菜單','Afternoon Specials']],
    lessons: [
      lesson(['試喝日','Taste Test'],['你的那杯，怎麼一口都沒喝？','Why haven’t you touched your cup?'],
        ['在等妳一起喝','Waiting for you.'],['留著跟下一杯比較','Saving it to compare.'],
        ['那要碰杯，才算正式開動。','Then let’s clink cups first!'],['哇，有認真的試喝員耶。','A serious taste tester!']),
      lesson(['甜點搭配','Dessert Pairing'],['最後一口蛋糕，怎麼辦？','One bite of cake left. Now what?'],
        ['餵妳吃，張嘴','Open up. It’s yours.'],['切兩半，很公平','Split it in two.'],
        ['等一下！我先把瀏海撥好。','Wait! Let me fix my bangs.'],['我有看到，你分給我的比較大塊。','You gave me the bigger half.']),
      lesson(['限定店長','Café Pop-up'],['打烊囉，還剩兩杯的材料。','Closing time. Enough left for two.'],
        ['今天的約會才剛開始','Our date starts now.'],['一起寫下明天的配方','Write tomorrow’s recipe.'],
        ['那座位我訂好了，窗邊那桌。','I saved us the window table.'],['這張菜單有兩個人的字，好可愛。','Two handwritings on one menu!']),
    ],
  },
  bailu: {
    name: ['星空與宇宙','Stars & Space'], scene: 'rooftop', slot: 3,
    project: [['星圖上的兩個人','Two on a Star Map'],['屋頂觀測手札','Rooftop Field Notes']],
    lessons: [
      lesson(['尋找北方','Finding North'],['在黑暗裡找一顆星，會不會很無聊？','Is it boring, looking for one star?'],
        ['跟妳一起就不會','Not if you’re here.'],['眼睛要先習慣黑暗','Give our eyes time.'],
        ['那我可以找慢一點。','Then I can take my time.'],['你說話也跟著變小聲了。','Your voice got softer too.']),
      lesson(['夏夜認星','Summer Sky'],['光走了這麼遠，好像一封遲到的信。','Such a long trip for light. Like a late letter.'],
        ['寄給現在的妳，剛剛好','Just in time for you.'],['來記下收到的時間','Let’s log its arrival.'],
        ['那我想回一封。','I’d like to write back.'],['收件人那欄，我寫了我們。','Under “recipient” I wrote us.']),
      lesson(['觀測之夜','Night Watch'],['天要亮了。最後一筆，記什麼？','Nearly dawn. Our last entry?'],
        ['身邊有你，晴','Clear skies, with you.'],['留一頁，等下一次','Leave a page for next time.'],
        ['我把這一頁折了角。','I folded the corner of this page.'],['下次，還是同一張椅子旁邊。','Next time, beside this same chair.']),
    ],
  },
};

export const reels = [
  [['告別','Goodbye'],['車進站','Arrival'],['車遠去','Departure']],
  [['撐傘','Shelter'],['雨停','Clear'],['落雨','Rain']],
  [['片尾','Credits'],['相遇','Meet'],['回頭','Glance']],
];
export const briefs = [
  ['先看列車離去，再回想車進站、月台告別。','Start with departure. Flash back to arrival, then goodbye.'],
  ['先下雨，接著共撐一把傘。最後天空放晴。','Start with rain. Show them sharing shelter, then a clear sky.'],
  ['先相遇，再回頭，最後上片尾字幕。','First they meet, then glance back. End on the credits.'],
];
export const filters = [['有空位','Seat'], ['能遮雨','Roof'], ['有插座','Power']];
export const coffees = [
  ['拿鐵：兩份奶，咖啡是奶的一半。','Latte. Two parts milk and half as much coffee.'],
  ['焦糖奶咖：咖啡、牛奶各一份，糖漿加倍。','Caramel. One coffee, one milk, double syrup.'],
  ['夜讀特調：雙份咖啡、雙份糖漿、一份奶。','Night Owl. Double coffee and syrup, single milk.'],
];
export const flavours = [['咖啡','Coffee'], ['牛奶','Milk'], ['糖漿','Syrup']];
export const patterns = [
  ['七星排成勺子。找出勺口，再看它的長柄。','Seven stars make a ladle. Look for the bowl and the long handle.'],
  ['三顆亮星之間，連出夏夜的大三角形。','Three bright stars form a broad summer triangle.'],
  ['五顆亮星，連出倒過來的 M。','Five bright stars make an upside-down M.'],
];
export const constellations = [['北斗七星','Big Dipper'], ['夏季大三角','Triangle'], ['仙后座','Cassiopeia']];
