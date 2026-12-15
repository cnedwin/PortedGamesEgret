const n = (zh, en) => ['n', zh, en];
const me = (zh, en) => ['me', zh, en];
const linxia = (expression, zh, en) => ['linxia', expression, zh, en];

// The checkpoint remembers the choice. No reward or time effect lives in this
// short scene; the simulation awards completion once after the story finishes.
export const FIRST_EVENING_SCRIPT = [
  ['music', 'bailu-zero-warm'],
  ['bg', 'gate'],
  ['in', 'linxia', 'smile'],
  // Marker: first-evening-lanterns
  n('櫻花道的路燈剛亮。林夏朝你晃了晃手機，碼錶還停在一整排零。', 'The lights come on along the cherry-tree walk. Lin Xia shows you the stopwatch on her phone, in no hurry to start.'),
  linxia('smile', '風好舒服喔。幫我計時一下？先說好，今天不用喊加油，更不准喊快一點。', 'It is a lovely breeze for a short run. Would you time me? You do not have to tell me to go faster.'),
  me('好啊。那今天想跑多快？', 'Sure. What kind of run are we doing?'),
  linxia('normal', '跑到一半，還能好好跟你講完一句話的速度。今天不跟碼錶比。', 'Slow enough to finish a sentence while running. I am not racing the clock tonight.'),
  ['pick', [
    {
      t: ['我在樹下等妳，妳喊開始我再按。', 'I will wait by this tree and start and stop the timer.'],
      then: [
        me('我就在這裡。準備好了再喊，不急。', 'I will be right here. Say when you are ready.'),
        n('繞了一圈，她笑著跑回同一盞路燈下。你按停碼錶，等她把氣喘勻。', 'She runs a short stretch and returns to the same pool of light with a smile. You stop the timer and give her a moment to catch her breath.'),
        linxia('smile', '還真的沒催我耶。有人在起點等我，原來跑起來這麼輕鬆。', 'You really did not rush me. Having someone waiting here takes the pressure off.'),
      ],
    },
    {
      t: ['先陪妳走一段，回來再計時。', 'Let us warm up with a short walk before I time you.'],
      then: [
        me('先散個步吧。等妳想跑了，我再回來幫妳按。', 'Let us walk a little first. When you feel like running, I will head back here and time you.'),
        n('你們並肩走過幾盞路燈。她轉了轉腳踝，回頭喊了聲「開始」，沒多久又輕快地跑回你身邊。', 'You pass a few lamps together while she loosens her ankles. Then she asks you to stay by the timer and sets off for an easy run, returning a little later.'),
        linxia('smile', '剛剛散步那段也算練習喔。下次我要是又急著往前衝，記得叫住我。', 'That slow walk counts as practice too. Next time I am in too much of a hurry, remind me to ease off.'),
      ],
    },
  ]],
  linxia('normal', '對了，叫我林夏就好。計時員，今天不用交成績單啦。', 'By the way, just call me Lin Xia. No report card required from the timekeeper tonight.'),
  me('那……下次還缺計時員嗎？', 'Will you need a timekeeper next time?'),
  linxia('smile', '缺啊。可是下次，就算沒帶碼錶，也可以來找我走走。', 'Of course. Though we could just take a walk together.'),
  n('她收起手機。你忽然發現，今晚誰也沒問那一圈跑了幾秒。', 'She puts the stopwatch away. No records needed breaking tonight, and now you have something to talk about next time.'),
];
