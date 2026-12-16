export const YAMEN_SIGN = '桃溪縣署';

// Each correspondent has an opening and two different follow-ups, one for each reply.
// The pair of languages shares the same tasks and keepsake numbers.
const chapter = (zh, en, a, b) => ({ zh, en, replies: [a, b] });
const reply = (task, reward, zh, en) => ({ task, reward, zh, en });

export const TASKS = {
  paddy: { action: 'build', kind: 'paddy', zh: '新建或升级一块稻田', en: 'Build or upgrade a paddy' },
  house: { action: 'build', kind: 'house', zh: '新建或升级一座民居', en: 'Build or upgrade a home' },
  market: { action: 'build', kind: 'market', zh: '新建或升级一座集市', en: 'Build or upgrade a market' },
  forest: { action: 'build', kind: 'forest', zh: '在北山升级一处林场', en: 'Upgrade a woodland in the north' },
  tax: { action: 'tax', kind: null, zh: '在县衙收一次税银', en: 'Collect taxes at the yamen' },
  registrar: { action: 'post', kind: 'registrar', zh: '在人才簿里新任一位主簿', en: 'Post a new Registrar in Talents' },
  home: { action: 'zone', kind: 'home', zh: '将一坊改为居坊', en: 'Change a ward to Homes' },
  farm: { action: 'zone', kind: 'farm', zh: '将一坊改为农坊', en: 'Change a ward to Farms' }
};

// A chapter holds a title and a letter. Each localized reply contains the ruling, keepsake, return visit and recollection.
export const RESIDENTS = [
  {
    zh: ['沈禾娘', '稻农'], en: ['Shen Heniang', 'Rice farmer'],
    chapters: [
      chapter(
        ['一袋青稻', '水没了旧屋，娘还把这袋稻种举在头顶。我俩借宿桥头，眼看要误了插秧，先顾哪头好？'],
        ['Green rice', 'When the flood took our house, Ma held our seed rice over her head. We sleep by the bridge. Planting time is nearly past. What comes first?'],
        reply('paddy', { grain: 45 },
          ['莫误农时', '青稻穗', '秧插下了。娘蹲在田头，一蔸蔸地数，说来年够分给三户。',
            '晒到第三日，指腹轻捻穗尖，还有一股青草香。'],
          ['Plant first', 'Ear of rice', 'The seedlings are in. Ma counted every clump and reckons we can share seed with three families next year.',
            'Even on the third day of drying, the tips smell of cut grass between your fingers.']),
        reply('house', { wood: 16 },
          ['先安老母', '桂木门闩', '昨夜落雨，娘还起身去护稻种。摸着干干的门闩，才笑自己睡糊涂了。',
            '那夜雨声正紧，门闩轻响过一回，屋里又传来匀匀的鼾声。'],
          ['Shelter Ma', 'Laurel latch', 'When rain woke Ma, she ran to cover the seed. She felt the dry latch and laughed. We have a roof again.',
            'That night the latch clicked once in the downpour, then the soft, steady snoring resumed.'])
      ),
      chapter(
        ['三家分种', '娘许下的三家都来了。有人想连田共用一道水，也有人想赶集，把种子送得更远。'],
        ['Three families', 'The three families came for seed. Some want to share one watercourse. Others want to take our rice to market.'],
        reply('farm', { wood: 14 },
          ['合田引水', '分水竹签', '三家轮着守水，腾出手给娘盖了间小屋。推窗就见那一片青。',
            '三更换班，竹签在窗棂上敲两下，隔壁的灯便亮了。'],
          ['Share water', 'Water tally', 'Three families take turns at the sluice. Together they built Ma a cottage. Her window looks out on green.',
            'At the midnight change of watch, two bamboo taps on the window lit a lamp next door.']),
        reply('market', { coin: 60 },
          ['赶集换种', '绣穗荷包', '娘换回七样谷种，连包稻子的布也没舍得扔。缝个小荷包，给大人。',
            '岁末拆洗荷包，针脚里还藏着一粒秋收的谷子。'],
          ['Trade seeds', 'Rice pouch', 'Ma traded for seven sorts of seed. She saved the sackcloth and stitched this little pouch for you.',
            'When the pouch came apart for its year-end wash, a grain of autumn rice fell from the seam.'])
      ),
      chapter(
        ['檐下春耕', '新屋檐下还有几户避水的人。娘催我留他们住，我怕人多，连下一季的种粮也得吃了。'],
        ['Under one roof', 'More families have come to shelter under our eaves. Ma says they should stay. I fear we will eat through our seed rice.'],
        reply('home', { grain: 32 },
          ['邻里共炊', '百家饭勺', '一户一把米，凑出了满锅饭。娘添了一副碗筷，说总有人晚到。',
            '打过更了，灶边还温着一勺饭，底下藏着孩子最爱的锅巴。'],
          ['Share meals', 'Rice ladle', 'One handful from each home filled our pot. Ma set an extra bowl. Someone always arrives late.',
            'Long after the watchman passed, a ladleful stayed warm, the children’s favourite crisp rice tucked underneath.']),
        reply('tax', { coin: 20 },
          ['核册赈济', '平粜木牌', '税册一核，才知桥下还漏了两家。我送米过去，回来时，身后跟了两盏灯。',
            '次年上元，桥下那两家在牌背各刻了一盏小灯。'],
          ['Check rolls', 'Grain token', 'The tax roll showed two families missing by the bridge. I took them rice. Two lanterns followed me home.',
            'At the next Lantern Festival, each family from the bridge carved a little lamp on the back.'])
      )
    ]
  },
  {
    zh: ['陆九', '木匠'], en: ['Lu Jiu', 'Carpenter'],
    chapters: [
      chapter(
        ['半把木尺', '我那徒儿拿半把木尺来辞行，说桃溪无活可做。北山有木，城中缺屋，哪样能留他？'],
        ['A broken rule', 'My apprentice handed back his half of our measuring rod. No work here, he says. Should we try the northern woods or the town?'],
        reply('forest', { wood: 22 },
          ['上山选材', '松纹木尺', '徒儿挑了根直松，头一件活便是补齐木尺。接缝细得指甲也摸不着。',
            '入梅后，接缝里渗出一星松脂，师徒这才找着了接头。'],
          ['Seek timber', 'Pine rule', 'He chose a straight pine and spliced our rule back together. Even a fingernail cannot find the join.',
            'Only when the plum rains drew out a bead of pine resin could master and apprentice find the join.']),
        reply('house', { coin: 34 },
          ['进城架梁', '上梁红绳', '新梁落稳，东家点名请徒儿喝上梁酒。我也跟着沾了回光。',
            '酒席早散了，解开绳结，竟落下半朵糖桂花。'],
          ['Raise beams', 'Beam ribbon', 'Once the beam was in place, the owner called my apprentice by name to drink a toast. I got an invitation too.',
            'Long after the feast, half a candied osmanthus blossom fell from the loosened knot.'])
      ),
      chapter(
        ['一车边角料', '从北山运回的木头还剩一车边角料。徒儿削了只木雀，邻家孩子眼巴巴地瞧着。'],
        ['Pine offcuts', 'We brought a cart of offcuts down from the hills. My apprentice carved a sparrow. The children cannot take their eyes off it.'],
        reply('market', { coin: 48 },
          ['摆摊售木雀', '会啄米的雀', '小雀卖了一筐。他把摊上头一笔进账买了刻刀，头一次唤我去看他的铺子。',
            '每到收摊，最后一个孩子总要蹲下来，等木雀把晚饭吃完。'],
          ['Open a stall', 'Pecking bird', 'He sold a basket of birds, bought a carving knife and invited me to see his very own shop.',
            'At closing time the last child always crouched down to let the sparrow finish its supper.']),
        reply('home', { fame: 12 },
          ['教邻童木作', '小小墨斗', '窗前排起一溜小板凳。孩子们管他叫师父，他红着脸应了一声。',
            '头回教弹线，木板上直直一道，最小的徒弟鼻尖也黑了一点。'],
          ['Teach carving', 'Chalk line', 'A row of little stools fills the window. The children called him Master. He blushed and answered.',
            'The first lesson left a straight ink line on the board and a dot on the youngest pupil’s nose.'])
      ),
      chapter(
        ['梁下燕巢', '架梁那日，徒儿说想在桃溪成家。若要常年有活，替田户做水车，还是替县里修屋好？'],
        ['Nesting time', 'The day we raised that beam, my apprentice said he wanted to settle here. Which pays steadier wages, field wheels or county repairs?'],
        reply('paddy', { grain: 36 },
          ['造水车', '水车木轮', '水车转了。田户拿新米抵工钱，徒儿扛着米就往岳家去了。',
            '水车每转一圈短短地吱呀两声，后来新娘也学会了哼。'],
          ['Waterwheels', 'Wooden wheel', 'His wheel turns. Farmers paid him in rice. Off he went, sack on shoulder, to meet his future in-laws.',
            'The wheel squeaked twice with every turn, a tune the bride soon learnt to hum.']),
        reply('tax', { wood: 12 },
          ['领公修活计', '修缮腰牌', '工钱入了册，新人也入了籍。小两口来谢我，拎了两壶喜酒。',
            '新婚才过三日，系腰牌的旧麻绳就换成了双股青绦。'],
          ['County work', 'Work badge', 'His wages went on the books, the couple on the rolls. They brought me two jugs of wedding wine.',
            'Three days after the wedding, a double braid of blue silk replaced the old hemp cord.'])
      )
    ]
  },
  {
    zh: ['许小满', '货郎'], en: ['Xu Xiaoman', 'Peddler'],
    chapters: [
      chapter(
        ['摇鼓寻人', '家姐出嫁后断了音信。我挑担寻到桃溪，听说她在此地卖米。该沿街打听，还是去县衙查问？'],
        ['A familiar drum', 'I lost touch with my sister after she married. I hear she sells rice here. Should I ask around the stalls or try the yamen?'],
        reply('market', { coin: 55 },
          ['开市寻人', '红漆拨浪鼓', '鼓才摇了三声，米摊后便有人应了两声。幼时约好的暗号，阿姐没忘。',
            '散集许久，鼓槌偶然一碰，还是忍不住等那两声回应。'],
          ['Ask at market', 'Red rattle', 'I rattled my drum three times. Two taps came from the rice stall. My sister remembered our secret call.',
            'Long after market day, a stray tap still makes you wait for two taps in reply.']),
        reply('tax', { fame: 8 },
          ['循税册查访', '青纸路引', '税册上寻到姐夫的名姓，却不见米铺。问了才知，阿姐如今下田去了。',
            '沿田埂寻到日落，写着阿姐住处的那一折，已被拇指摩挲得发白。'],
          ['Read the rolls', 'Travel pass', 'I found my brother-in-law on the tax roll, but no rice shop. They tell me my sister farms now.',
            'By sunset his thumb had worn the blue paper white along the fold that held her address.'])
      ),
      chapter(
        ['摊前两盏茶', '阿姐摆了两盏茶，问我肯不肯留下。她缺个收米的帮手，外乡又还有人盼我的货。'],
        ['Two cups', 'My sister set out two cups of tea. She needs help buying rice. Farther up the road, people still wait for my goods.'],
        reply('paddy', { grain: 40 },
          ['留下收米', '铜边小斗', '担子歇在檐下，秤砣系在腰间。如今赶集，阿姐总给我留半张凳。',
            '每日落锁前，姐弟俩都把斗沿的碎米拨到窗台上喂雀。'],
          ['Stay for rice', 'Brass measure', 'My pole rests under the eaves. I carry scales now. On market days my sister saves me half her bench.',
            'Before locking up each evening, brother and sister brushed the broken grains onto the sill for sparrows.']),
        reply('tax', { coin: 18 },
          ['登记行商', '桃溪商帖', '商帖上添了桃溪二字。阿姐说，往后出门再远，也有地方写家书。',
            '头回出远门，阿姐在商帖背面画了归路，尽头是两盏茶。'],
          ['Keep roaming', 'Trade pass', 'My pass now says Peach Creek. However far I go, my sister says, there is an address for letters home.',
            'For his first trip away, she drew the road home on the back, with two cups of tea at the end.'])
      ),
      chapter(
        ['田边一担米', '循着册上的地名，我真在田头找着了阿姐。她说挑米进城太累，想换个营生。'],
        ['By the field', 'I followed the address on the roll and found her in a field. Carrying rice into town wears her out. She wants a change.'],
        reply('farm', { grain: 30 },
          ['乡里合运', '双穗草环', '几户结伴运粮，阿姐在田边管收米。我那副旧担子，总算有人接手了。',
            '第一车新米进城那天，阿姐终于腾出双手，给弟弟编了个草环。'],
          ['Pool the carts', 'Straw ring', 'Neighbours share a cart and my sister weighs rice by the fields. Someone finally took over my old carrying pole.',
            'As the first cart of rice rolled into town, her hands were free to weave her brother a ring.']),
        reply('market', { coin: 50 },
          ['重开米铺', '许家米印', '阿姐坐回柜台，我走乡收米。新刻的铺印上，两个许字肩并着肩。',
            '开张那天，两个许字一深一浅，姐弟俩各按了半边。'],
          ['Reopen shop', 'Rice shop seal', 'She is back behind the counter and I buy rice in the villages. Our new seal bears two Xus, side by side.',
            'On opening day each pressed one side of the seal, leaving one Xu darker than the other.'])
      )
    ]
  },
  {
    zh: ['顾秋白', '女先生'], en: ['Gu Qiubai', 'Tutor'],
    chapters: [
      chapter(
        ['灯下十双眼', '每晚十个孩子挤在我窗外听书。借屋开蒙，还是先凑些纸墨，好叫他们各自习字？'],
        ['Ten faces', 'Ten children crowd my window each evening to hear me read. Shall I borrow a room, or find paper and ink for them to take home?'],
        reply('tax', { fame: 60 },
          ['拨钱置纸墨', '松烟墨锭', '十张纸，写下十个名字。最小的丫头嫌字写歪了，攥了一路，还是拿给娘看。',
            '初雪落下，十个孩子轮流往砚里呵气，生怕墨汁冻住。'],
          ['Buy ink', 'Pine ink', 'Ten sheets, ten names. The littlest girl crumpled hers over a crooked stroke, but she still showed her mother.',
            'At the first snow, ten children took turns breathing on the inkstone to keep the ink from freezing.']),
        reply('house', { fame: 60, grain: 16 },
          ['借屋开蒙', '竹编书箧', '借来的屋子正朝东。孩子们如今认得的头一个字，是窗里升起的那个日。',
            '早课前，日光穿过竹篾的细缝，在书页上铺了一格格习字帖。'],
          ['Lend a room', 'Book basket', 'The room faces east. The first character they learned was the sun rising in the window.',
            'Before the morning lesson, sunlight through the weave ruled a practice grid across the open book.'])
      ),
      chapter(
        ['会写自己的名', '会写名字后，孩子们争着替爹娘记账。可我只教过诗文，谁肯教他们算术？'],
        ['Beyond names', 'Now they can sign their names, my pupils want to keep the family accounts. I teach poetry. Who could teach them sums?'],
        reply('registrar', { coin: 45 },
          ['延请主簿', '朱批算稿', '新主簿拿税簿出了道题。那丫头算了三遍，竟替邻家找出一笔重账。',
            '重账划去的那晚，朱圈旁添了四个小字「谢小先生」。'],
          ['Appoint a clerk', 'Marked sums', 'The new Registrar set a problem from the tax book. Our littlest pupil checked it thrice and found a double charge.',
            'That evening, beside the red circle around the duplicate charge, someone wrote “Thank you, little teacher”.']),
        reply('market', { wood: 20 },
          ['随商学算', '半串算珠', '掌柜拨珠，孩子报数。我也坐在末排，学会了算一刀纸的价钱。',
            '午后闭眼听，珠子拨得最慢的那几声，准是后排的顾先生。'],
          ['Learn at stalls', 'Abacus beads', 'The trader slid beads and the children called out totals. From the back row I learned to price a stack of paper.',
            'Close your eyes after lunch and the slowest clicks always come from Miss Gu in the back row.'])
      ),
      chapter(
        ['门外又来一人', '借屋读书以来，窗下又多了个人。是那小丫头的娘。她问，大人可也许她认几个字？'],
        ['At the window', 'Another face has appeared at our new classroom window. The littlest pupil’s mother asks if grown folk may learn too.'],
        reply('home', { fame: 12 },
          ['邻里开夜学', '夜读灯芯', '白日孩子坐前排，夜里换爹娘。那丫头踮起脚，替她娘把灯挑亮。',
            '二更灯花一爆，娘忘了个字，女儿就在她掌心描了一遍。'],
          ['Night lessons', 'Lamp wick', 'Children sit up front by day, parents by night. The little girl stood on tiptoe to trim the lamp for her mother.',
            'When the wick popped late that night, the little girl traced a forgotten character on her mother’s palm.']),
        reply('registrar', { coin: 40 },
          ['请主簿教读', '亲笔家书', '新主簿从户籍教起。她娘学会了写住处，头一回亲笔给远行的丈夫寄了信。',
            '入冬捎来的回信上，丈夫连她写歪的那个「溪」字也照样抄了。'],
          ['Teach addresses', 'Family letter', 'The new Registrar started with the household rolls. Her mother learned her address and wrote to her husband in her own hand.',
            'Her husband’s winter reply copied her address exactly, right down to the crooked character for creek.'])
      )
    ]
  }
];

// Each meeting has two answers. Plans also have a line to remember after the visit.
// Recollections follow each person's six keepsake tiles in the letter collection.
export const NEIGHBOR_WORDS = {
  zh: {
    bonds: ['初见', '相识', '熟识', '相投', '相知', '知己'],
    seasons: ['春', '夏', '秋', '冬'],
    headings: { meet: '碰个面', letter: '一封来信', invite: '闲时有约', visit: '今日有约', place: '留个念想', close: '老地方' },
    letter: (title) => '那封《' + title + '》，还想听听您的主意。',
    reply: '回信捎到啦，拆开看看吧。',
    attend: '去赴约',
    leave: '挑件信物留在这里吧，往后经过，就想起咱们了。',
    kept: (gift) => '您瞧，' + gift + '就在这儿。',
    chat: ['再聊几句', '换件信物'],
    ward: (n) => '第' + n + '坊',
    level: (n) => n + '级',
    places: {
      paddy: ['稻田', '田埂上，刚好容两个人并肩坐。', '新修的田埂宽了，娘支起一张小茶桌。', '连片的田里，连白鹭也认得歇脚的地方。'],
      forest: ['林场', '一截松桩，便是歇脚的凳子。', '木棚下多了长凳，下雨也能坐一坐。', '山路尽头的木棚里，学徒的笑声比刨子还响。'],
      market: ['集市', '米摊背后有个小茶炉。', '摊子添了长棚，茶炉也搬到檐下了。', '长街两头都开了铺，最早那只茶炉还烧着。'],
      house: ['民居', '借来的窗台刚好搁一方砚。', '廊下添了书案，来听课的都坐得下。', '院里几排窗，一到夜里就次第亮起来。'],
      school: ['书院', '新书院的门上还闻得到桐油香。', '书架又添一层，最下层专留给小手够。', '藏书楼里，头一届孩子抄的书摆了满满一架。'],
      yamen: ['县衙', '县衙门口的石阶晒得正暖。', '衙前迎客的茶棚又添了一张桌。', '往来的人多了，石阶上还留着两个空位。']
    },
    stories: [
      {
        meet: ['您站着别动，鞋面上歇了只小青蛙。', ['等它自己跳走', '它在您鞋上打了个盹，您倒比它还沉得住气。'], ['拿片叶子接它', '那只小青蛙搭着您的叶子船回家了。']],
        invite: ['娘说忙过这阵，得请您来坐坐。', ['跟娘学编草虫', '娘挑了两根最软的草茎，特意留着等您。', '您编的蚱蜢一条腿长一条腿短，娘偏说它跳得远。'], ['听禾娘唱田歌', '我把儿时那支田歌想全了，末一句得请您接。', '您接的那一句，如今隔着三块田也有人应。']],
        days: ['春分的青团', '小暑的莲子羹', '秋分的新米糕', '冬至的糯米圆'],
        event: ['娘多做了一份，想托您找个人一起尝尝。', ['邀赶路人歇脚', '那位赶路人吃完，把家乡的做法写在了纸包上。'], ['给守夜人送去', '守夜人捧着碗，头一回坐下来看完了月亮升起。']],
        recollections: ['您叫我们赶上了插秧，娘把头一捧好种留给了邻家。', '有了那间屋，娘下雨天也能安安稳稳睡个好觉。', '三家轮着守水，如今也轮着接娘去吃饭。', '那七样谷种抽了穗，娘又要添七色绣线了。', '那副多摆的碗筷，后来总有个赶晚船的姑娘来用。', '桥下那两家如今有余粮了，每年都往桥头送一袋。']
      },
      {
        meet: ['新刨下来一卷松花，薄得能透光，您拿它做什么？', ['夹在书里', '您那页书，翻开还闻得到松香么？'], ['绕成小指环', '您绕的指环，徒儿照着做了一对。']],
        invite: ['借您一会儿工夫，来帮咱们试试手艺。', ['拼一把小板凳', '凳脚还差一根横档，就等您来合榫。', '小板凳稳当得很，成了隔壁小丫头的头一把交椅。'], ['磨一双竹筷', '细砂和竹坯都备下了，来慢慢磨。', '那双竹筷长短差半分，徒儿一摸就知道哪双是他的。']],
        days: ['清明的木燕', '芒种的木蝉', '白露的木雁', '小雪的木雀'],
        event: ['徒儿又刻了件小玩意儿，背上还空着。', ['刻上师徒的名', '他把我的名刻在前头，自己的小小地挨着。'], ['让孩子添彩', '孩子们轮流涂了一笔，最后连我胡子都染蓝了。']],
        recollections: ['自打您准我们上山，徒儿量木头只用那把接好的尺。', '那回点名请他喝上梁酒，往后他见了东家都敢先开口。', '木雀铺开张后，最矮的那层柜台专给孩子留着。', '当年坐头排的孩子，也能带着小师弟弹墨线了。', '那架水车旁多了个小棚，岳父常来陪他听水。', '县里头一份工钱，给新家添了盏不漏风的灯。']
      },
      {
        meet: ['挑担走了一路，您听得出哪头装着糖么？', ['猜叮当响的那头', '响的是茶盏，不过您猜糖，我就多包了一块。'], ['猜静悄悄的那头', '让您猜中了，麦芽糖裹得紧，一路都不出声。']],
        invite: ['阿姐新沏了茶，来陪我们消磨一盏茶的工夫吧。', ['替货担画幌子', '阿姐找来一幅白布，正等您落笔。', '您画的穗子朝着路人点头，阿姐说这是招客呢。'], ['跟小满学吆喝', '开嗓的梨汤温着呢，您只管放声喊。', '您把卖米喊成了买米，倒替我们招来两车好谷。']],
        days: ['谷雨的新茶', '夏至的杨梅', '寒露的秋梨', '立冬的栗子'],
        event: ['担头还剩一小包，今日不收钱，换点什么好？', ['换一支乡谣', '阿姐后来哼起换来的小曲，连挑担的脚步都轻快了。'], ['换一张归途图', '那位老客画完山水，又在每处渡口点了一盏灯。']],
        recollections: ['多亏您让桃溪开市，阿姐那两声鼓响，我隔着人海也听清了。', '您替我查到的地名，我一路念着，直到田头有人答应。', '阿姐总嫌半张凳挤，真添了张新的，她还挨着我坐。', '每回出远门，第一个写在信上的地名总是桃溪。', '合运的车上留了一角，专替走不远的老人捎东西。', '铺印上那两个许字，阿姐说怎么看都像咱俩小时候。']
      },
      {
        meet: ['窗下孩子问，桃溪二字，先教哪个？', ['先认桃花的桃', '您挑的那个桃字，孩子们都在木字旁点了朵花。'], ['先认溪水的溪', '学了您挑的溪字，孩子们连三点水都写得像在流。']],
        invite: ['孩子们留了个靠窗的座，您可愿来一趟？', ['陪孩子读一首诗', '诗只抄了半首，余下的等您带着念。', '您念到末一句，窗外扫地的人也跟着和了。'], ['替新书题签', '孩子们裁好了纸签，想看您慢慢写。', '您题的书签，孩子们一笔一画摹了整整一页。']],
        days: ['惊蛰听雨', '小满看荷', '秋分望月', '大雪临窗'],
        event: ['今日每人写了一个字，贴在哪儿好呢？', ['贴在窗纸上', '日光把一窗的字照在地上，孩子们踩着字念回了家。'], ['订成小册', '小册子末尾留了一页，等下一位识字的人来添。']],
        recollections: ['您拨的纸墨用完了，孩子们已能替爹娘写名字了。', '借来的屋子有了晨读声，连房东都来旁听。', '自打查出那笔重账，邻家每逢算账都给小先生留个座。', '我也学会拨算珠了，只是孩子们还肯让我慢慢算。', '夜学散得晚，小姑娘牵着娘的手，一路认着铺招回家。', '那位母亲又来借笔，说这回想给丈夫写首诗。']
      }
    ]
  },
  en: {
    bonds: ['First meeting', 'Acquainted', 'Familiar faces', 'Friends', 'Close friends', 'Kindred spirits'],
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
    headings: { meet: 'Say hello', letter: 'A letter for you', invite: 'An invitation', visit: 'A promise to meet', place: 'Leave a keepsake', close: 'Our old spot' },
    letter: (title) => 'Could you spare a moment for my letter, “' + title + '”?',
    reply: 'My reply has arrived. Shall we open it?',
    attend: 'Join them',
    leave: 'Leave a keepsake here so you’ll think of us whenever you pass.',
    kept: (gift) => 'Still here, just where we left it — ' + gift + '.',
    chat: ['Talk a little longer', 'Change keepsake'],
    ward: (n) => 'Ward ' + n,
    level: (n) => 'Lv. ' + n,
    places: {
      paddy: ['Paddy', 'There’s just enough room for two on the bank.', 'The bank is wider now. Ma has put out a tea table.', 'Even the egrets know where to rest among these fields.'],
      forest: ['Woodland', 'A pine stump makes a good seat.', 'A bench under the new shed keeps us dry in the rain.', 'In the shed at the end of the trail, laughter drowns out the planes.'],
      market: ['Market', 'A little tea stove sits behind the rice stall.', 'The stalls have a roof now, with the stove under the eaves.', 'Shops line the street, but the first little stove still burns.'],
      house: ['Home', 'The borrowed sill just fits an inkstone.', 'Desks along the porch give every pupil a seat.', 'Rows of windows light up one by one around the courtyard.'],
      school: ['School', 'The new school door still smells of tung oil.', 'There’s a new shelf. The lowest one is for little hands.', 'Books copied by the very first class fill a whole shelf.'],
      yamen: ['Yamen', 'The sun has warmed the stone steps.', 'Another table has appeared at the tea stall outside.', 'Even on a busy day, there’s room for two on the steps.']
    },
    stories: [
      {
        meet: ['Hold still. A little frog has settled on your shoe.', ['Let it hop off', 'That frog took a nap on your shoe. You outlasted it.'], ['Offer a leaf', 'The little frog sailed home on the leaf you offered.']],
        invite: ['Ma would love to have you over when the work is done.', ['Weave a grasshopper', 'Ma saved the two softest blades of grass for you.', 'One leg was longer than the other. Ma says yours will jump farther.'], ['Sing with Heniang', 'I remembered the field song I sang as a child. Will you take the last line?', 'They sing your last line three fields away now.']],
        days: ['Spring equinox rice cakes', 'Lotus soup in early summer', 'New rice at the autumn equinox', 'Winter solstice dumplings'],
        event: ['Ma made an extra helping. Who should share it?', ['A passing traveller', 'The traveller wrote a recipe from home on the wrapper.'], ['The night watchman', 'Bowl in hand, the watchman sat through a whole moonrise for the first time.']],
        recollections: ['Thanks to you, we planted in time. Ma saved the best seed for our neighbours.', 'With a roof over us, Ma sleeps soundly even in the rain.', 'The three families take turns at the sluice, and now at having Ma to supper.', 'All seven grains have come into ear. Ma needs seven more shades of thread.', 'A girl from the late boat always finds that extra bowl waiting for her.', 'Those two families send a sack to the bridge each year now that they have rice to spare.']
      },
      {
        meet: ['This pine shaving is thin enough to see through. What would you make of it?', ['A bookmark', 'Does that page still smell of pine?'], ['A little ring', 'My apprentice made a pair of rings just like yours.']],
        invite: ['Have a moment to try your hand at our trade?', ['Fit a little stool', 'One crossbar left. We’re saving the last joint for you.', 'Your stool is so sturdy that the little girl next door has claimed it as her throne.'], ['Smooth chopsticks', 'The bamboo and fine sand are ready. Take your time.', 'One stick is a hair shorter. My apprentice can pick out his pair by touch.']],
        days: ['A swallow for Qingming', 'A cicada at sowing time', 'A goose for White Dew', 'A sparrow for Light Snow'],
        event: ['My apprentice left a space on the back of his carving.', ['Sign both names', 'He put my name first, his own tucked close beside it.'], ['Let children paint it', 'Each child added a dab of colour. Even my beard turned blue.']],
        recollections: ['Ever since you sent us up the mountain, he’s measured every plank with that mended rule.', 'Ever since the owner raised a toast to him, he’s been the first to say hello.', 'The little bird shop keeps its lowest counter just for children.', 'The child who sat in front now teaches the younger ones to snap a line.', 'His father-in-law often joins him in the new shelter to listen to the waterwheel.', 'His first county wages bought a lamp for their new home that stays lit in a draught.']
      },
      {
        meet: ['After all those miles, can you tell which basket holds the sweets?', ['The rattling one', 'Those were teacups. I tucked in an extra sweet for guessing.'], ['The quiet one', 'You guessed right. Wrapped up tight, the malt candy never made a sound.']],
        invite: ['My sister just made tea. Can you stay for a cup?', ['Paint a trade flag', 'My sister found a strip of white cloth for your brush.', 'The rice on your flag nods to passers-by. My sister says it brings in customers.'], ['Learn my street call', 'Warm pear broth for your throat. Now give it all you’ve got.', 'You called out “buying” instead of “selling”. Two carts of fine rice turned up.']],
        days: ['Tea for Grain Rain', 'Summer solstice bayberries', 'Pears for Cold Dew', 'First winter chestnuts'],
        event: ['One parcel left. No coins today. What shall we trade it for?', ['A song from home', 'My sister hums the song we traded for. Even my feet feel lighter.'], ['A map home', 'After drawing the hills and rivers, our old customer put a lantern at each ferry.']],
        recollections: ['When you opened the market I heard my sister’s two taps through the crowd.', 'I repeated that address you found until someone answered from the field.', 'My sister insisted on a second bench. She still sits beside me on mine.', 'Peach Creek is the first place I write down in every letter home.', 'The shared cart has room for parcels for those too old to travel far.', 'My sister says the two Xus on the seal look just like us as children.']
      },
      {
        meet: ['Which half of our town’s name shall I teach first?', ['Peach', 'The children drew a blossom beside every peach character.'], ['Creek', 'When they write creek now, the three water strokes seem to flow.']],
        invite: ['The children saved you a window seat. Will you come?', ['Read a poem', 'We copied half a poem. We’re waiting for you to lead the rest.', 'When you reached the last line, the sweeper outside joined in.'], ['Label the books', 'The children have cut paper labels. They want to watch each stroke.', 'The children filled a whole page copying your book labels.']],
        days: ['Rain at the spring awakening', 'Lotus at Grain Buds', 'An equinox moon', 'Heavy Snow at the window'],
        event: ['Each pupil wrote one character today. Where shall we put them?', ['On the window', 'Sunlight cast the characters on the floor. The children read them underfoot on their way out.'], ['Bind a booklet', 'We left the last page blank for the next person who learns to write.']],
        recollections: ['We used up the paper and ink you sent. The children can now write their parents’ names.', 'Even the landlord comes to listen to our morning reading in the borrowed room.', 'Since she found that double charge, the neighbours save her a seat when they do their sums.', 'I can use the abacus now. My pupils still let me take my time.', 'After night class the little girl takes her mother’s hand and reads the shop signs with her.', 'That mother has asked for my brush again. This time she wants to write her husband a poem.']
      }
    ]
  }
};
