import { BOONS } from '../rules/boons.mjs';

const scenes = {
  2: {
    title: ['第二回 · 驿火留书', 'II · The Courier’s Lamp'],
    opening: ['驿卒把一盏灯塞进林冲手里。灯纸里透出一行反字。「教头，他们要烧的，是那夜值更的名册。」',
      'A courier thrusts a lamp into Lin’s hands. A line of ink shows through the shade. “They meant to burn the night watch roster, Captain.”'],
    task: ['贴近灯圈护送驿卒。弓手示警时，守灯或先斩弓手。', 'Stay by the lamp. Guard it or stop the archer before help arrives.'],
    secret: ['西边残垛旁，有半张烧焦的更单。', 'Look west of the lamp for a scorched roster.'],
    letter: ['「二更换班。小满替父，年十六。」', '“Second watch. Man, sixteen, standing in for his father.”'],
    won: ['灯过长亭', 'One Light Remains'],
    after: ['长亭那头，孩子掀起灯罩。「我爹说，灯灭了，就没人知道我们来过。」林冲用掌心替他挡了风。',
      'At the post the boy lifts the shade. “Father says if it goes out, no one will know we were here.” Lin cups a hand around the flame.'],
    failed: ['弓手会引来追兵。贴着灯圈格挡，或以寒星先发制人。', 'An archer calls for help. Guard inside the ring or use Stars to silence him.'],
    farewell: ['小满，替我数着。一个也不能少。', 'Count them, Man. We leave no one behind.'],
    voice: ['灯给我。你跟紧了。', 'Give me the lamp. Stay close.']
  },
  3: {
    title: ['第三回 · 芦汀夜渡', 'III · Reed Ferry'],
    opening: ['水上没一盏灯。隔岸传来两声桨响。驿卒低声道：「西灯唤船，东灯报平安。两边的巡兵，也认得这暗号。」',
      'Two knocks of an oar cross the black water. “West calls the ferry. East means all clear. The patrols know the signals, too.”'],
    task: ['在两岸灯圈各停一刻。西先遇弓手，东先遇牌手。双灯齐明后向北登船。', 'Hold both circles. West draws archers, east draws shields. Board to the north.'],
    secret: ['东岸芦根下，压着一份渡簿。', 'A ferry log lies among the eastern reeds.'],
    letter: ['「三更，空船去。四更，载伤者七人还。」', '“Out empty at third watch. Back with seven wounded.”'],
    won: ['一苇渡江', 'A Passage in the Dark'],
    after: ['船家递上一截断桨。「这七个人，官府已写作死了。」林冲撕下一幅袍角，替他把桨接上。',
      'The ferryman holds out a split oar. “The magistrate says these seven are dead.” Lin tears a strip from his coat to bind it.'],
    failed: ['点灯的进度不会退。火箭落下前先闪避，回到圈里再续，不必全歼追兵。', 'A lit wick keeps its progress. Dodge the fire arrows and return. You can leave enemies on shore.'],
    farewell: ['收篙。莫回头。', 'Push off. Don’t look back.'],
    voice: ['先亮哪一岸，得由我来挑。', 'Which bank sees fire first is up to me.']
  },
  4: {
    title: ['第四回 · 雪尽天明', 'IV · Dawn Pass'],
    opening: ['天将亮。韩朔把一张缉令钉在关门上。「交出那盏灯，你上你的梁山。」林冲挑开枪穗上的雪。「灯里有名字。」',
      'At dawn Han Shuo nails a warrant to the gate. “Leave the lamp and go to Liangshan.” Lin shakes snow off his spear. “There are names in it.”'],
    task: ['先破盾阵，再清箭阵。韩朔突进后会横扫，半血后提防连旋和地火。', 'Break the shields, then the archers. Watch for Han’s rushing sweep and late fire.'],
    secret: ['关门西侧，石刻后有一张军令。', 'West of the gate lies a sealed order.'],
    letter: ['「烧场之后，守夜七人，概不留口。」', '“After the fire, silence all seven watchmen.”'],
    won: ['雪止关开', 'The Gate Opens'],
    after: ['韩朔的刀滑到雪里。关门吱呀一声，林冲身后，那盏一路护来的驿灯终于可以吹熄了。',
      'Han’s blade slips into the snow. The gate creaks open. At last, the little lamp that led them here can go out.'],
    failed: ['先打阵旗周围的守军。韩朔收刀才是真正的空隙，留一段气力闪出火线。', 'Clear the guards at each flag. Save stamina for the fire line and strike when Han lowers his blade.'],
    farewell: ['雪停了。咱们，回家。', 'The snow has stopped. Let’s go home.'],
    voice: ['这杆枪，今日替他们开路。', 'Today this spear will clear their road.']
  }
};

const endings = [
  [['雪上无名', 'Tracks in Snow'],
   ['林冲把空灯挂上船头。身后是无数行将被雪埋去的脚印。他还记得那些人的脸，却不曾问过他们的名字。',
    'Lin hangs the empty lamp on the bow. Snow fills each footprint behind him. He remembers their faces but never asked their names.']],
  [['灯下有名', 'Names by Lamplight'],
   ['渡簿、更单、密令，三页拼在一处。小满念出七个人的名字，船舱里应了七声。林冲笑了。这一夜，总算没有白走。',
    'Roster, ferry log, order. Man reads seven names by lamplight. Seven voices answer from the hold. For the first time that night, Lin smiles.']],
  [['人间有灯', 'Lanterns on Both Banks'],
   ['来年冬至，两岸点起七盏灯。没有缉令，没有追兵。第八盏从山上下来。小满认得那盏，灯纸上还留着掌心挡风的印子。',
    'Next winter seven lights line the river. An eighth comes down the mountain. Man knows that lamp. Its shade still bears the print of a hand that kept out the wind.']]
];

export const journeyLine = (chapter, key, t) => t(...scenes[chapter][key]);
export const journeyTrack = chapter => ({ 2: 'relay', 3: 'reeds', 4: 'pass' })[chapter];

export function journeyPage(book, page, t, result = {}) {
  const { chapter, open, data } = book;
  const { cleared, letters, hunted, vow, hunt } = data;
  const line = key => journeyLine(chapter, key, t);
  const out = { ...data, chapter, page, open, unlockedHunt: book.unlockedHunt, boons: book.boons,
    kills: 0, time: 0, hp: 0, collected: false, ...result,
    heading: line('title'), body: '', task: '', reward: '', note: '' };
  switch (page) {
    case 'map':
      out.heading = t('雪夜上梁山', 'The Road to Liangshan');
      out.body = t('山神庙的火还没熄，追兵已到驿道。三封信，牵着七条命。',
        'The temple still burns. A patrol closes in. Three letters hold seven lives in the balance.');
      out.note = book.unlockedHunt
        ? t('已解锁追缉令 · 完美闪避可再放寒星', 'Hunt open · Perfect dodges reset Stars')
        : t('拾信后过关留存 · 随时可重走', 'Clear to keep letters · Replay any open route');
      break;
    case 'brief':
      out.body = line('opening');
      out.task = line('task');
      out.note = hunt ? t('精锐换阵 · 完美闪避重置寒星', 'Elites · Perfect dodges reset Stars') : line(letters.includes(chapter) ? 'letter' : 'secret');
      out.reward = book.boons.map(id => t(BOONS[id].name)).join(' · ');
      break;
    case 'loading':
      out.heading = t('整装待发', 'Preparing the road');
      out.body = t('正在备齐本回人物与场景…', 'Preparing this chapter’s scenery and cast…');
      break;
    case 'error':
      out.heading = t('山路暂阻', 'Pass closed');
      out.body = t('本回场景未能载入。已保留此前战绩，稍后可重试。', 'This scene could not load. Your past clears are safe. Try again.');
      break;
    case 'won':
      out.heading = line('won');
      out.body = line('after');
      out.note = line(letters.includes(chapter) ? 'letter' : 'secret');
      if (result.nextBoon) {
        const name = t(BOONS[result.nextBoon].name);
        out.reward = t('传习 · ' + name, 'Learned · ' + name);
      } else if (result.best) out.reward = t('最快 ' + result.best + ' 秒', 'Best ' + result.best + 's');
      break;
    case 'lost':
      out.heading = t('暂避风雪', 'A Step Back');
      out.body = line('failed');
      out.note = t('此回未结，前回所学仍在。', 'Earlier lessons are safe.');
      break;
    case 'ending': {
      const ending = letters.length < 3 ? 0 : hunted.length < 3 ? 1 : 2;
      const [title, text] = endings[ending];
      out.heading = t(...title);
      out.body = t(...text);
      out.note = [
        t('补齐三封信，再读尾声。', 'Collect all three letters for the full ending.'),
        t('三回追缉令全破，可读后日谈。', 'Clear all three Hunts for the epilogue.'),
        t('三信俱在，灯火长明。', 'All letters recovered. The lights endure.')
      ][ending];
      break;
    }
  }
  if (book.volatile && page !== 'loading') out.note = t('此浏览器无法保存，进度仅本次有效。', 'Storage unavailable. Progress lasts this visit.');
  return out;
}
