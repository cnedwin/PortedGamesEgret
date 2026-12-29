// Book I. Landing in an outer port supplies one piece of testimony, in any order.
// Only settle() commits an arrival. Repainting or translating a letter is a pure read.
import { words } from '../i18n.mjs';

export function freshTales() {
  return { clues: [0, 0, 0], ending: 0, jobs: Array(8).fill(0), replies: Array(8).fill(false) };
}
const choice = (n) => n === 0 || n === 1 || n === 2;
const list = (a, n, test) => Array.isArray(a) && a.length === n && Array.from(a).every(test);
export function validTales(t) {
  return (
    !!t &&
    list(t.clues, 3, choice) &&
    choice(t.ending) &&
    (!t.ending || t.clues.every(Boolean)) &&
    list(t.jobs, 8, choice) &&
    list(t.replies, 8, (seen, i) => seen === false || (seen === true && !!t.jobs[i]))
  );
}

// A new inquiry keeps the old treaty in force until the next hearing.
// Completed crew commissions and their letters must never pay out twice.
export function reopenStory(c) {
  if (!c.tales.ending) return false;
  c.tales.clues.fill(0);
  c.tales.ending = 0;
  c.story = 0;
  return true;
}

const local = (lang) => (zh, en) => (lang === 'en' ? en : zh);
const witnesses = (t) => t.clues.filter((v) => v === 2).length;
const count = (values) => values.filter(Boolean).length;
function aboard(c, id) {
  return c.line.map((i) => c.fleet[i]).find((ship) => ship.staff.includes(id));
}

export function storyProgress(c, lang = c.lang) {
  const t = c.tales,
    L = local(lang),
    n = count(t.jobs) + '/8';
  const verdict = t.ending === 1 ? L('公开潮表', 'Open charts') : L('领港保管', 'Pilots’ pact');
  const proof = witnesses(t) >= 2 ? L('人证定案', 'Witnesses') : L('账证定案', 'Records');
  const charter = !c.pact ? '' : c.pact === 1 ? L(' · 临约公开', ' · Open draft') : L(' · 临约领港', ' · Pilot draft');
  const status = t.ending ? verdict + ' · ' + proof : L('取证 ', 'Twin lights ') + count(t.clues) + '/3' + charter;
  return status + L(' · 委托 ', ' · Jobs ') + n;
}

export function storyLine(c, lang = c.lang) {
  const t = c.tales,
    L = local(lang);
  if (!t.ending) {
    const [quanzhou, melaka, nagasaki, hoiAn] = words(lang).ports;
    if (!count(t.clues)) {
      if (c.port === 1)
        return L('双灯同白，去' + nagasaki + '查铜锁', 'Two white lights. Check the lock in ' + nagasaki + '.');
      return c.xp[1] < 0
        ? L('那夜双灯都亮白光，去' + melaka + '找阿玛妮', 'Two white lights. Find Amani in ' + melaka + '.')
        : L('那夜双灯都亮白光，去' + melaka + '问渔家', 'Two white lights. Ask the fishers in ' + melaka + '.');
    }
    if (!t.clues[0] && c.port !== 1)
      return L('去' + melaka + '查救船灯的红罩', 'Trace the red lamp hood to ' + melaka + '.');
    if (!t.clues[2] && (t.clues[0] === 2 || t.clues[1]))
      return L('去' + hoiAn + '，查谁拿走了拖船费', 'Trace the towing fees to ' + hoiAn + '.');
    if (!t.clues[1]) return L('去' + nagasaki + '，查救船灯的铜锁', 'Trace the lamp lock to ' + nagasaki + '.');
    return L('三证齐了！回' + quanzhou + '定下潮表归属', 'Return to ' + quanzhou + ' to settle the charter.');
  }
  const reply = jobs.findIndex((j, i) => t.jobs[i] && !t.replies[i] && c.port !== j.reply);
  if (reply >= 0) return errand(c, reply, lang);
  for (const active of [true, false]) {
    const next = jobs.findIndex((j, i) => !t.jobs[i] && c.xp[i] >= 0 && !!aboard(c, i) === active && c.port !== j.port);
    if (next >= 0) return errand(c, next, lang);
  }
  if (t.jobs.every(Boolean) && t.replies.every(Boolean))
    return L('八封回信到齐 · 航海志可重查双灯', 'Eight replies · Reopen the case in Logbook.');
  return L('双灯复明 · 翻开船员志，赴伙伴之约', 'Lights restored · See Crew for their quests.');
}

export function errand(c, id, lang = c.lang) {
  const t = c.tales,
    j = jobs[id],
    L = local(lang),
    w = words(lang);
  if (t.replies[id]) return '✓ ' + L(...j.answers[t.jobs[id] - 1]);
  if (t.jobs[id])
    return t.ending
      ? w.names[id] + L('有回信，去', ' sent word. Sail to ') + w.ports[j.reply]
      : L('重查结案后去', 'After the case, visit ') + w.ports[j.reply] + L('收回信', ' for a reply');
  const who = t.ending
    ? (aboard(c, id) ? '' : c.xp[id] < 0 ? L('招募并派驻', 'Hire ') : L('派驻', 'Post ')) + w.names[id]
    : L('结案后派驻', 'After case');
  return who + ' · ' + L(...j.goal(w.ports[j.port]));
}

// Old receipts predate separate tallies for escort victories and merchant raids.
const wonEscort = (o) => (o.escortDefeats ?? (o.kills ?? 0) + (o.prizes ?? 0)) > 0;

// Crew must actually sail on an active vessel. Cargo is inspected, never consumed.
// Each destination has disjoint routes, so one commission cannot hide another.
const jobs = [
  {
    port: 1,
    route: 0,
    reply: 0,
    qualifies: (c) => c.cargo[0] > 0,
    goal: (port) => ['带青瓷通商' + port, 'Trade celadon to ' + port],
    title: ['把瓷碗倒扣。碗底是爹刻的旧潮表。', 'Turn the bowl over. Father cut that chart.'],
    detail: ['灯位没刻反。重印时，要留他的名吗？', 'Both lights are right. Keep his signature?'],
    actions: [
      ['署名重印', 'Print his name'],
      ['留给学徒', 'Give it to pupils'],
    ],
    answers: [
      ['石湖码头的茶碗底下，印着沈家的小篆。', 'The teacups at Shihu Wharf bear our seal.'],
      ['学徒给新潮表添了盲人能摸的凸纹。', 'The pupils raised the lines for blind crews.'],
    ],
  },
  {
    port: 0,
    route: 1,
    reply: 1,
    qualifies: (_, o) => o.discovery,
    goal: (port) => ['探险勘察' + port, 'Survey ' + port],
    title: ['灯塔上刻了救船数，偏偏没刻人名。', 'The tower lists boats saved, but no names.'],
    detail: ['渔家怕报复。我能把名字刻在背风面。', 'Families fear reprisals. Carve the lee side?'],
    actions: [
      ['只刻船名', 'Carve boat names'],
      ['背风刻人名', 'Carve the names'],
    ],
    answers: [
      ['小舟照着碑上的船名，重漆了船尾。', 'Skiffs wear the old names on their sterns.'],
      ['她摸着背风面的字，说这是她娘。', '“That’s my ma,” she said, tracing the stone.'],
    ],
  },
  {
    port: 3,
    route: 2,
    reply: 2,
    qualifies: (_, o) => wonEscort(o),
    goal: (port) => ['护航' + port + '，夺船或击沉', 'Escort to ' + port + ' · Sink or capture'],
    title: ['炮模上那颗歪星，是我十七岁打的。', 'I stamped that crooked star at seventeen.'],
    detail: ['找回了我的炮模。重铸舰炮，还是雾炮？', 'My mould at last! Deck guns or fog signals?'],
    actions: [
      ['铸舰炮', 'Cast deck guns'],
      ['铸雾炮', 'Cast fog guns'],
    ],
    answers: [
      ['炮手都把歪星刻在了自己的炮架上。', 'Every gun crew copies my crooked star.'],
      ['雾里三声闷响，走散的渔船全回了家。', 'Three low booms led every lost boat home.'],
    ],
  },
  {
    port: 2,
    route: 0,
    reply: 3,
    qualifies: (c) => c.cargo[1] > 0,
    goal: (port) => ['带香料通商' + port, 'Trade spices to ' + port],
    title: ['称一称。这袋多出来的，是救生粮！', 'Weigh this sack. It hides the relief grain!'],
    detail: ['收粮人是我舅舅。他求我私下还粮。', 'My uncle took it. He begs to repay in secret.'],
    actions: [
      ['押铺代偿', 'Pledge my shop'],
      ['公开账本', 'Open the books'],
    ],
    answers: [
      ['舅舅还清了粮，我的铺子只剩一杆秤。', 'Uncle paid up. My shop has only a scale.'],
      ['商会收走我的牌照，船娘给我留了铺位。', 'I lost my licence. Fishers saved me a stall.'],
    ],
  },
  {
    port: 1,
    route: 2,
    reply: 2,
    qualifies: (_, __, ship) => ship.room === 6,
    goal: (port) => ['乘泵舱船护航' + port, 'Escort to ' + port + ' · Pump'],
    title: ['这条逆风水道，泵不停就能走通。', 'Keep pumping and we can beat the headwind.'],
    detail: ['师父留下的旧船，够改成一艘拖船。', 'I can turn my old hull into a tug. For whom?'],
    actions: [
      ['租给船厂', 'Lease to the yard'],
      ['交给救生队', 'Give it to rescuers'],
    ],
    answers: [
      ['新拖船挣的头笔钱，替学徒买了刨子。', 'The tug’s first fee bought planes for pupils.'],
      ['旧拖船逆着风，拖回三艘进水的小艇。', 'Our tug brought three leaky boats to safety.'],
    ],
  },
  {
    port: 2,
    route: 1,
    reply: 3,
    qualifies: (_, o) => o.discovery,
    goal: (port) => ['探险勘察' + port, 'Survey ' + port],
    title: ['石拱里正好框住两颗归航星。', 'The arch frames our two homecoming stars.'],
    detail: ['祖母只许教这两颗。怎么教给小船？', 'Gran let me share just these two. How?'],
    actions: [
      ['刻星盘', 'Carve a star dial'],
      ['编桨歌', 'Teach a rowing song'],
    ],
    answers: [
      ['木盘上两个小孔，连孩子也能认出归路。', 'Two pinholes guide even a child home.'],
      ['我才唱出头一句，隔岸已接上了第二句。', 'I sang one line. The far bank sang the next.'],
    ],
  },
  {
    port: 3,
    route: 1,
    reply: 1,
    qualifies: (_, o, ship) => o.discovery && ship.room === 7,
    goal: (port) => ['乘医务室船勘察' + port, 'Survey ' + port + ' · Infirmary'],
    title: ['滩地那位伤员，还护着一箱干绷带。', 'Our last patient kept the bandages dry.'],
    detail: ['他想留下行医。第一间诊所开在哪？', 'He wants to help. Where shall we practise?'],
    actions: [
      ['港口开诊', 'Open on the quay'],
      ['巡诊浅滩', 'Run a clinic boat'],
    ],
    answers: [
      ['每天头一个来敲门的，是来换水的船夫。', 'A boatman brings fresh water every dawn.'],
      ['白帆一过浅滩，岸上的人就来扶船。', 'Hands steady our clinic boat at every stop.'],
    ],
  },
  {
    port: 0,
    route: 0,
    reply: 3,
    qualifies: (c) => c.cargo[3] > 0,
    goal: (port) => ['带靛布通商' + port, 'Trade indigo cloth to ' + port],
    title: ['靛布卷里缝着师妹的信，她平安到了！', 'A note sewn into the indigo cloth! She’s safe.'],
    detail: ['她留在了医船，问我还肯不肯替她缝帆。', 'She’s on a clinic boat. Will I sew her sail?'],
    actions: [
      ['托人送帆', 'Send her a sail'],
      ['上船同缝', 'Sew it together'],
    ],
    answers: [
      ['她回赠一面小旗。两道针脚紧紧挨着。', 'Both our stitches on one little flag.'],
      ['师妹嫌我缝歪了。还跟学艺时一样。', 'She says I sew crooked. Just like old times.'],
    ],
  },
];

// First-hand finds change the speaker’s account. A safe passage also works:
// every port has someone willing to tell the story without a perfect voyage.
const evidence = [
  {
    id: 1,
    title: ['高灯白，引航。低灯红，救人。那晚却全白。', 'High white, low red. Why two whites that night?'],
    detail: ['香料船捎来这张网，里面缠着救船灯的红罩。', 'A spice ship brought this net. See the red hood?'],
    survey: ['你在玳瑁浅台捞起的，是救船灯的红罩！', 'You found the red hood on Turtle Shelf!'],
    escort: ['水手认出了网里的红罩，来自救船灯。', 'A sailor knows the red hood. Rescue gear.'],
    trade: ['香料仓外卸货时，船工从网里解下了红罩。', 'A dockhand found the hood by the spice store.'],
    actions: [
      ['印发罩样', 'Print the pattern'],
      ['请渔家作证', 'Call the fishers'],
    ],
    results: [
      ['红罩的样图贴上了码头。', 'The red hood is drawn on every quay.'],
      ['阿玛妮带着救人的渔家来作证。', 'Amani brings the rescuers to testify.'],
    ],
  },
  {
    id: 4,
    title: ['救船灯的铜锁完好，谁有钥匙？', 'No damage to the lamp lock. Who had a key?'],
    detail: ['铜仓边的锁匠说，只有港吏领过钥匙。', 'Only the clerk took a key, says the locksmith.'],
    survey: ['回声石拱下那把钥匙，刻着港吏的姓。', 'The key at Echo Arch bears the clerk’s name.'],
    escort: ['护航队的锁匠，只给港吏配过钥匙。', 'Our locksmith made a key for the clerk.'],
    trade: ['出岛铜锭货单背面，港吏签收了一把钥匙。', 'Dejima copper bill. Clerk signed for one key.'],
    actions: [
      ['拓下签名', 'Copy the record'],
      ['请锁匠作证', 'Call the locksmith'],
    ],
    results: [
      ['印泥未干，港吏已来买这张拓片。', 'The clerk tried to buy our ink copy.'],
      ['锁匠肯出庭了，条件是有人护送。', 'The locksmith will testify under escort.'],
    ],
  },
  {
    id: 3,
    title: ['每多一条船上礁，港吏多收一笔拖船费。', 'Each wreck earned the clerk a towing fee.'],
    detail: ['秋盆河畔的绸行，留着那一夜的十张拖船收据。', 'A silk shop on the Thu Bồn kept ten tow bills.'],
    survey: ['夜光水道的油纸包里，十张收据都开在那晚。', 'Ten bills from one night, found in Glow Channel.'],
    escort: ['拖船水手说，那晚收了十倍的钱。', 'The tug crew say fees rose tenfold.'],
    trade: ['我在你的货单背面，拓出了十倍的账。', 'Your invoice hides a tenfold towing charge.'],
    actions: [
      ['印出账本', 'Print the books'],
      ['保护账房', 'Guard the bookkeeper'],
    ],
    results: [
      ['十倍的拖船费，印上了每张船票。', 'Tickets now list the tenfold towing fee.'],
      ['账房把私账藏进了拉维的袖口。', 'The bookkeeper slips Ravi the real figures.'],
    ],
  },
];
const ordinary = [
  ['学徒想在茶碗底下刻一幅海图。', 'An apprentice wants a chart on a teacup.'],
  ['退潮后，礁石上多了几串小脚印。', 'Tiny footprints cover the reef at low tide.'],
  ['旧炮可以改成雾号，缺个试炮的人。', 'We need someone to test the new fog gun.'],
  ['一艘粮船赶不上集市了。', 'The grain ship will miss the market.'],
  ['船坞门口，学徒正试着弯第一根肋骨。', 'A pupil is bending her first timber rib.'],
  ['今晚两颗归航星会一起升起。', 'Both homecoming stars will rise tonight.'],
  ['最后一群病人也能自己走下船了。', 'Our last patients can walk ashore.'],
  ['新裁的白帆，能分给两条小渔船。', 'The new sail could fit two small skiffs.'],
];

function encounter(c, o) {
  const t = c.tales;
  if (!t.ending) {
    if (o.dest === 0 && t.clues.every(Boolean)) return { kind: 'hearing', id: 0 };
    if (o.dest > 0 && !t.clues[o.dest - 1]) return { kind: 'clue', id: evidence[o.dest - 1].id };
  } else {
    const job = jobs.findIndex((j, i) => {
      if (j.port !== o.dest || j.route !== o.route || t.jobs[i]) return false;
      const ship = aboard(c, i);
      return ship && j.qualifies(c, o, ship);
    });
    if (job >= 0) return { kind: 'job', id: job };
    const reply = jobs.findIndex((j, i) => t.jobs[i] && !t.replies[i] && j.reply === o.dest);
    if (reply >= 0) return { kind: 'reply', id: reply };
  }
  return { kind: 'port', id: [4, 6, 2, 5, 7, 0, 1, 3][o.event] };
}

import { localLetter } from './overseas.mjs';
export function letter(c, o, lang = c.lang) {
  if (o.dest >= 4) return localLetter({ ...c, lang }, o);
  const { id, kind } = encounter(c, o),
    L = local(lang),
    j = jobs[id],
    t = c.tales;
  const bonus = L(' · 信任+1', ' · Trust +1') + (c.xp[id] < 0 ? L(' 入队', ' & recruit') : '');
  const present = (headline, detail, actions) => ({
    id,
    headline,
    detail,
    left: L(...actions[0]) + L(' · +32银', ' · +32 S'),
    right: L(...actions[1]) + bonus,
  });
  const charter = [
    ['公开潮表 买价−2', 'Publish charts · Buy −2'],
    ['交领港人 探险+20', 'Pilots · Explore +20'],
  ];
  if (kind === 'hearing') {
    return present(
      L('港吏摘了红罩，骗船上礁收拖船费。', 'The clerk bared the lamp to cash in on wrecks.'),
      witnesses(t) >= 2
        ? L('船民出庭，港吏认罪。潮表交给谁？', 'The witnesses won. Who keeps the charts?')
        : L('账证俱全，港吏认罪。潮表交给谁？', 'The records proved it. Who keeps the charts?'),
      charter,
    );
  }
  if (kind === 'clue') {
    const q = evidence[o.dest - 1];
    const source =
      o.route === 1 && o.discovery
        ? q.survey
        : o.route === 2 && wonEscort(o)
          ? q.escort
          : o.route === 0 && c.cargo.some(Boolean)
            ? q.trade
            : q.detail;
    return present(L(...q.title), L(...source), !c.pact ? charter : q.actions);
  }
  if (kind === 'job') {
    let title = L(...j.title);
    if (id === 0 && t.ending === 2) title = L('领港人的碗底，竟是爹刻的旧潮表。', 'Father’s old chart on a pilot’s bowl!');
    if (id === 1 && t.ending === 1)
      title = L('潮表都公开了，塔上却没刻救人的姓名。', 'Charts for all. Still no names on the tower.');
    if (id === 2 && !o.prizes) title = L('捞起的炮模上，还有我刻的歪星。', 'My crooked star is on the salvaged mould!');
    return present(title, L(...j.detail), j.actions);
  }
  if (kind === 'reply')
    return present(L('上回那件事，有回音了。', 'News from our last venture.'), L(...j.answers[t.jobs[id] - 1]), [
      ['刊入船报', 'Print the news'],
      ['讲给学徒', 'Tell the pupils'],
    ]);
  return present(L(...ordinary[id]), storyLine({ ...c, port: o.dest }, lang), [
    ['先交货', 'Deliver first'],
    ['留下帮忙', 'Stay to help'],
  ]);
}

export function resolveStory(c, o, pick) {
  if (o.dest >= 4 || o.paid || o.dest === c.port || (pick !== 0 && pick !== 1)) return '';
  const { id, kind } = encounter(c, o),
    L = local(c.lang),
    t = c.tales;
  switch (kind) {
    case 'clue': {
      t.clues[o.dest - 1] = pick + 1;
      if (!c.pact)
        return pick
          ? L('领港人暂存潮表，召集证人。', 'Pilots keep the charts and summon witnesses.')
          : L('临时潮表印好，第一份证物也拓好了。', 'Charts in print. First proof copied.');
      return L(...evidence[o.dest - 1].results[pick]);
    }
    case 'hearing':
      c.pact = t.ending = pick + 1;
      return pick
        ? L('红灯复明，领港人护着小船过了浅滩。', 'Red restored. Pilots guide the skiffs home.')
        : L('红灯复明，石湖码头的茶摊也领到了潮表。', 'Red again. The Shihu tea stall has a tide table.');
    case 'job':
      t.jobs[id] = pick + 1;
      return L(...jobs[id].actions[pick]) + L(' · 去', ' · Visit ') + words(c.lang).ports[jobs[id].reply] + L('收回信', '');
    case 'reply':
      t.replies[id] = true;
      return L(...jobs[id].answers[t.jobs[id] - 1]);
    default:
      return pick
        ? L('留下一班人手，港里的事办妥了。', 'We stayed to lend a hand.')
        : L('赶上了交货钟，领到额外报酬。', 'We earned the early delivery bonus.');
  }
}
