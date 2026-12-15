import { HEROINE_IDS } from './data/cast.mjs';
import { bond, thread, remember } from './bonds.mjs';
import { plan } from './life.mjs';

export const levels = [
  ['初識','Acquainted'],['熟悉','Familiar'],['在意','Curious'],['曖昧','Drawn together'],
  ['試探','Testing the waters'],['確認心意','Mutual feelings'],['戀人','Partners'],
];

// Giving a promise priority makes an apology more valuable than another present.
export function closeness(s,id) {
  const g=s.girls[id], b=bond(s,id), step=g.heart?.step;
  const kept=plan(s,id)?.status==='met'||b.kept;
  const conflict=plan(s,id)?.status==='missed'||['missed','jealous'].includes(thread(s,id));
  const mutual=kept && b.called && (b.secret || b.week || b.repaired) && b.trust+b.ease+b.reliance>=6;
  const ready=g.aff>=55 && g.chapter>=2 && !conflict && mutual;
  const stage=s.partner===id?6:step==='mutual'?5:ready||step==='waiting'?4:
    g.aff>=35&&(b.together||b.spark>=4)?3:g.aff>=20||b.called?2:g.aff>=10||b.reply!==undefined?1:0;
  const initiates=ready&&(!g.heart?.asked)&&(g.meeting?.early||b.callReply===1||b.spark>=6);
  const action=!g.met||s.finale?'locked':conflict?'repair':s.partner===id?'together':s.partner?'friend':
    step==='mutual'?'confirm':step==='waiting'?(s.day>g.heart.day?'reconnect':'pause'):
    initiates?'answer':g.aff>=35&&g.chapter>=2?'tell':'grow';
  const hint=conflict?['把沒說完的話說清楚，再談我們。','Talk through the misunderstanding first.']:
    stage===6?['找個空檔，安排第一次正式約會吧。','Find some time for a date together.']:
    stage===5?['兩個人都想點頭的時候，再往前走。','Take the next step when you both feel ready.']:
    action==='pause'?['讓她想一晚。明天再聊吧。','Sleep on it. Talk again tomorrow.']:
    action==='reconnect'?['昨天沒能說完的話，今天可以繼續了。','You can finish yesterday’s conversation.']:
    !kept?['留一個時段給她，答應的事要做到。','Make time to keep a promise to her.']:
    !b.called?['回到心事，聽聽她打來的電話。','Answer her call under Hearts.']:
    !mutual?['聊聊她的心事，給她說出秘密的時間。','Listen to her. Give her time to share a secret.']:
    !ready?['再多相處一點，聽完第二章的故事。','Spend more time together and finish chapter two.']:
    initiates?['她好像有話想對你說。','She has something to tell you.']:
    ['也許今天，能換你先開口。','Maybe you can say it first.'];
  return {stage,ready,action,hint,initiates};
}
export function normalizeLove(s){
  for(const id of HEROINE_IDS){
    const g=s.girls[id], r=g.heart;
    if(r&&(!['waiting','open','mutual','partners'].includes(r.step)||!Number.isInteger(r.day)||r.day>s.day||r.day<1))delete g.heart;
  }
  if(!HEROINE_IDS.includes(s.partner)||s.girls[s.partner]?.heart?.step!=='partners')delete s.partner;
}
export function decide(s,id,action,choice) {
  if(![0,1].includes(choice)||!HEROINE_IDS.includes(id))return false;
  const current=closeness(s,id);
  if(current.action!==action||!['tell','answer','confirm','reconnect'].includes(action))return false;
  const g=s.girls[id], old=g.heart??{};
  if(action==='confirm'){
    if(choice===1)return false;
    s.partner=id;
    g.heart={...old,step:'partners',day:s.day};
  }else if(action==='reconnect'){
    g.heart={...old,step:'open',day:s.day,reconnected:true};
    remember(s,id,choice?'space':'listen');
    g.bond.repaired=s.day;
  }else{
    const accepted=current.ready && (action==='tell'||choice===0);
    g.heart={...old,asked:true,first:old.first??(action==='tell'?'me':'her'),reply:choice,
      step:accepted?'mutual':'waiting',day:s.day};
    if(accepted)remember(s,id,choice?'listen':'closer');
  }
  return true;
}
export function confession(id,action,s) {
  const b=bond(s,id);
  const [image,answer]=lines[id];
  const linesFor=action==='confirm'?
    [[id,'shy','那我以後介紹你的時候，可以說「我男朋友」嗎？','Can I introduce you as my boyfriend?'],
     ['pick',[{t:['好。這次我們正式交往。','Yes. Let’s be a couple.'],then:[['fx','heart'],[id,'joy',...answer]]},
       {t:['給我一點時間。','I need a little time.'],then:[[id,'smile','好啊，等你也準備好了再說。','Sure. Let’s talk when you’re ready.']]}]]]:
    action==='reconnect'?
    [[id,'normal','昨天的事，我想了一整晚。我們不用急著把今天變成答案。','I thought about yesterday all night. Today doesn’t have to be an answer.'],
     ['pick',[{t:['上次太急了，我想聽妳說。','I rushed things. I’d like to listen.'],then:[[id,'smile','那，再陪我走一段路。','Then walk with me a little longer.']]},
       {t:['我們可以慢慢來。','We have time.'],then:[[id,'smile','謝謝你讓我自己選擇。','Thank you for letting me choose.']]}]]]:
    action==='answer'?
    [[id,'shy',...image],[id,'shy','我喜歡你。剛才說了那麼多，其實就這四個字。','I like you. That’s all I wanted to say.'],
     ['pick',[{t:['我也是。可以牽妳的手嗎？','I like you too. May I take your hand?'],then:[['fx','heart'],[id,'joy','嗯。你手心也在冒汗耶。','Yes. Your palms are sweaty too.']]},
      {t:['我還沒想清楚，能等我一下嗎？','I’m not sure yet. Can I think it over?'],then:[[id,'normal','可以。只是，別假裝今天沒發生過。','Okay. Just don’t pretend today never happened.']]}]]]:
    [['pick',[
      {t:['我喜歡妳。想跟妳一起走下去。','I like you. I want to stay by your side.']},
      {t:['下次我想用男朋友的身分來接妳。','I’d like to be your boyfriend.']}]],
     ...(closeness(s,id).ready?[[id,'shy',...image],['fx','heart'],[id,'joy','其實，我也喜歡你。','I like you too.']]:
      [[id,'sad','我還沒有準備好。可以不要把每次見面都當成在等一個答案嗎？','I’m not ready. Can we meet without waiting for an answer every time?']])];
  return [['in',id,'normal'],...(action==='answer'&&b.called?[[id,'smile',...(b.callReply===1?
    ['那天你說願意聽。這次，不准我說到一半就逃走喔。','You said you’d listen. Don’t let me run away halfway.']:
    ['你說我開口就有空。現在，可以借我一分鐘嗎？','You said you always had time for me. May I borrow a minute?'])]]:[]),...linesFor];
}
const lines={
  qingge:[['我改了三次行事曆。每次，都想在星期三晚上填上你的名字。','Three revisions to my planner. Every time I wrote your name on Wednesday night.'],['那個星期三，從今天起不用再找理由了。','No more excuses for our Wednesdays.']],
  linxia:[['明明沒有在跑，心跳怎麼會這麼快？','I’m standing still. Why is my heart racing?'],['好，回去的路不比速度，牽好喔。','No race home. Hold on tight.']],
  wanqing:[['我想畫你十年後的樣子。要在旁邊，才能畫得像。','I want to draw you ten years from now. I’ll need to be there.'],['明天那張，我把自己也畫進去。','Tomorrow I’ll draw myself beside you.']],
  xinglan:[['新歌最後一句，每次看到你，我就唱不下去。','I lose the last line every time I see you.'],['以後安可曲，只留給你。','The encore’s yours.']],
  zhiwei:[['推演過很多次，還是得當面跟你說。','So many simulations, but this has to be in person.'],['嗯，我想牽手。這次換我主動。','My turn to take your hand.']],
  tangmi:[['每次都多洗一個杯子。因為希望你會來。','I always wash an extra cup. I hope you’ll come.'],['兩個人的那一桌，今天不打烊。','Our table stays open tonight.']],
  bailu:[['一顆星有多遠我都會算。可是，你跟我之間呢？','I can measure any star’s distance. What about the space between us?'],['往這邊一點。兩個人看剛剛好。','A little closer. Now we can both see.']],
};
