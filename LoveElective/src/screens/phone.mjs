import { unread } from '../bonds.mjs';
// The hero's phone: the seniors and how things stand with each, tasks,
// the bag, his own stats, and settings.
import { THEME, SERIF } from '../engine/ui.mjs';
import { rrect } from '../art/draw.mjs';
import { loadCampusScene, loadJournalArt } from '../art/campus-art.mjs';
import { invitationPortrait, paintProfile } from '../art/character-art.mjs';
import { pearl, champagne, mist, cameo, muse, starRule, journalSky, journalHeader } from '../art/journal.mjs';
import { drawItemIcon } from '../art/icons.mjs';
import { drawGarmentIcon } from '../art/garments.mjs';
import { drawMannequin } from '../art/figure.mjs';
import { HEROINES, HEROINE_IDS, STATS } from '../data/cast.mjs';
import { PLACES } from '../data/places.mjs';
import { GIFTS, SUPPLIES, CLOTHES, STYLES } from '../data/items.mjs';
import * as sim from '../sim.mjs';
import { BAILU_ZERO_TITLE, BAILU_ZERO_CLUES } from '../data/bailu-zero.mjs';
import { SOCIAL_IDS, SOCIAL_SCENES } from '../data/social-stories.mjs';
import { createInbox, whenAndWhere } from './inbox.mjs';
import {
  pocketNav, pocketGirls, pocketLetter, pocketInvites, pocketTasks, pocketBag, pocketMe, pocketSettings,
} from './portrait-journal.mjs';
import { nextMeeting } from '../messages.mjs';

// An introduction in the first person, before a name has been exchanged.
const MEETING_CLUES = {
  qingge: ['靠窗那一桌，總有個學姊把書籤留在同一頁。今天她對面的位子空著。','The girl by the window always leaves her bookmark on the same page. Today the seat across from her is free.'],
  linxia: ['操場上只剩一個人在跑。她經過我第三次，忽然回頭，倒著跑了兩步。','There’s one runner left. On her third lap past me she turns around and takes two steps backwards.'],
  wanqing: ['畫室的門沒關，門上夾著一張我睡著的速寫。她什麼時候畫的？','The art room is open. Pinned to the door is a sketch of me asleep. When did she draw it?'],
  xinglan: ['從樓梯間聽見一小段旋律。每次我跟著哼，她就故意升半音。','A tune drifts down the stairwell. Every time I hum along, she takes it up a half step.'],
  zhiwei: ['走廊上的小車繞了兩圈，停在我鞋邊。有人在門後小聲說：「抓到了。」','A little robot loops twice and stops at my shoe. Someone whispers from behind the door, “Got you.”'],
  tangmi: ['櫃檯多了一杯沒人點的拿鐵。奶泡上的小熊，跟我書包上的吊飾一模一樣。','No one ordered the extra latte at the counter. The bear on the foam looks just like the charm on my bag.'],
  bailu: ['頂樓那架望遠鏡旁多擺了一張椅子。椅背上貼著紙條：「給迷路的人。」','There’s a spare chair by the rooftop telescope. A note on the back says, “For anyone who got lost.”'],
};

const TABS = [
  ['girls', ['學姊', 'Seniors']],
  ['quests', ['任務', 'Tasks']],
  ['bag', ['背包', 'Bag']],
  ['me', ['我', 'Me']],
  ['system', ['設定', 'Settings']],
  ['letter', ['回信', 'Letters']],
  ['after', ['心事', 'Hearts']],
  ['social', ['邀約', 'Invites']],
];
const QUESTS_PER_PAGE = 4;

/** Open the phone on a tab. Resolves with 'quit' if the player returns to the title, otherwise undefined. */
export function openPhone(game, tab) {
  const { ui, stage, L } = game,
    s = game.state;
  return new Promise(resolve => {
    const panel = ui.panel({ layout: ({w,h}) => ({x:0,y:0,w,h}), res: 1.5, modal: true, track: '#515675', title: L(['遊戲手機','In-game phone']) });
    let closed=false;
    const close = result => {
      closed=true;
      panel.close();
      resolve(result);
    };
    panel.dismiss = () => close();
    const repaint = () => { if(!closed) panel.paint(paint); };
    const messages = createInbox(game, { close, repaint, openFirst: tab === 'messages' });
    const initialTab = tab ?? (messages.unread() ? 'messages' : 'girls');
    const view = { tab: initialTab === 'messages' && !messages.available ? 'girls' : initialTab, page: 0, confirm: false };
    view.girl = HEROINE_IDS.find(id => s.girls[id].met && nextMeeting(s,id)?.now)
      ?? HEROINE_IDS.find(id => nextMeeting(s,id,{at:HEROINES[id].home})?.now)
      ?? HEROINE_IDS.find(id => s.girls[id].met) ?? HEROINE_IDS[0];
    if (view.tab === 'messages') messages.open();

    function rewardText(r) {
      const parts = [];
      if (r.money) parts.push(`¥ ${r.money}`);
      for (const [k, n] of Object.entries(r.stats ?? {})) parts.push(`${L(STATS[k])} +${n}`);
      for (const [k, n] of Object.entries(r.items ?? {})) parts.push(`${L((GIFTS[k] ?? SUPPLIES[k]).name)} ×${n}`);
      if (r.aff) parts.push(`${L(HEROINES[r.aff[0]].name)} ♥ +${r.aff[1]}`);
      return parts.join('  ·  ');
    }

    function pageCount(count,limit) {
      const total=Math.max(1,Math.ceil(count/limit));
      // Keep the anchor item through both rotations, even when rows per page change.
      view.perPage=limit;
      view.page=Math.min(Math.floor((view.anchor ?? 0)/limit),total-1);
      return total;
    }
    function pageButtons(p,total,x,y) {
      if(total<=1)return;
      for(const direction of [-1,1]){
        const label=L(direction<0?['上一頁','Previous']:['下一頁','Next']);
        p.button(x+direction*128-56,y,112,54,label,()=>{
          view.anchor=((view.page+direction+total)%total)*view.perPage;
          repaint();
        },{size:17,kind:'dark'});
      }
      p.text((view.page+1)+' / '+total,x,y+15,{size:18,color:pearl,align:'center'});
    }

    const pageArt = new Map();
    const illustrations = { quests: 'tasks', bag: 'bag' };
    let invites, loadingInvites=false;
    const settingsActions = {
      language() {
        game.setLang(game.lang==='zh'?'en':'zh');
        repaint();
      },
      save() {
        const hadError=game.saveFailed;
        const saved=game.save();
        if(hadError || !saved) repaint();
        if(saved) game.toast(L(['已存檔','Saved']),'good');
      },
      quit() {
        if(!view.confirm){view.confirm=true;repaint();return;}
        if(game.save()) close('quit');
        else {view.confirm=false;repaint();}
      },
      sound() {
        game.audio.setMuted(!game.audio.muted);
        game.savePrefs();
        repaint();
      },
      buses: [['music',['配樂','Music']],['voice',['語音','Voice']],['effects',['音效','Effects']]],
      bus(id,options) {game.audio.setBus(id,options);repaint();},
    };
    function claim(q) {
      if(sim.claim(s,q.id)){
        game.audio.play('good');
        game.toast(L(q.name)+' · '+rewardText(q.reward),'good');
        game.save();
      }
      repaint();
    }
    function itemArt(p,id,x,y,size) {
      if(CLOTHES[id]){
        p.g.save();p.g.translate(x,y);
        drawGarmentIcon(p.g,id,size,null,drawMannequin);
        p.g.restore();
      } else drawItemIcon(p.g,(GIFTS[id]??SUPPLIES[id]).icon,x,y,size);
    }
    function use(id) {
      if(sim.useSupply(s,id)){
        const def=SUPPLIES[id];
        game.audio.play('good');
        game.toast(L(def.name)+' · '+L(def.desc),'good');
        game.save();
      }
      repaint();
    }
    function inviteDescription(status,q) {
      const detail=status.complete ? L(['聊過了 · '+q.topics.join('、'),'Topic · '+L(status.topic)]) : L(status.hint);
      const playable=!status.complete||status.followupAvailable;
      const label=q.followup==='done'?['已赴約','Fulfilled']:q.invitation?.accepted?['已約好','Planned']:['待回覆','Open invite'];
      const followup=status.complete?L(label)+' · '+L(status.invitation):'';
      const action=!status.complete ? q.playback?['繼續上次的邀約','Resume']:status.stage===0?['接受邀請','Accept invitation']:['穿好了，赴約','Dressed; meet her']
        : playable?['接續話題／赴約','Continue / meet']:['已完成邀約','Promise fulfilled'];
      return { detail, followup, playable, action };
    }
    const pages = {
      messages: messages.paint,
      social(p) {
        if (!invites && !loadingInvites) {
          loadingInvites=true;
          // Request the three paintings only when opening this page. An unfinished
          // decode must not steal focus from another tab or a closed journal.
          Promise.all(SOCIAL_IDS.map(async id=>{
            const event=SOCIAL_SCENES[id];
            const [art,figure]=await Promise.all([loadCampusScene(event.scene,'night'),invitationPortrait(event.lead,id)]);
            return {background:art?.painting,figure};
          })).then(art=>{
            invites=art;
            if (!panel.closed && view.tab==='social') repaint();
          });
        }
        if(stage.layout.portrait)return pocketInvites(p,game,invites,close,inviteDescription);
        const g=p.g;
        SOCIAL_IDS.forEach((id,i)=>{
          const status=sim.socialStatus(s,id), q=s.socialStories[id], x=46+i*405;
          const lead=HEROINES[status.lead], photo=invites?.[i];
          g.save();
          const frame=rrect(x,117,378,565,18);
          g.clip(frame);
          g.fillStyle='#202947';g.fill(frame);
          const bg=photo?.background;
          if(bg) {
            const width=380*bg.naturalWidth/bg.naturalHeight;
            g.drawImage(bg,x+189-width/2,117,width,380);
          }
          if(photo?.figure){
            const width=photo.figure.naturalWidth*400/photo.figure.naturalHeight;
            g.drawImage(photo.figure,x+189-width/2,132,width,400);
          } else paintProfile(g,status.lead,x+189,132,405);
          const fade=g.createLinearGradient(0,331,0,674);
          fade.addColorStop(0,'#10183400');
          fade.addColorStop(.33,'#13203ae8');
          fade.addColorStop(.57,'#172442');
          fade.addColorStop(1,'#26213b');
          g.fillStyle=fade;g.fillRect(x,331,378,352);
          g.restore();
          g.strokeStyle='#f3d6afa6';g.lineWidth=1.3;g.stroke(frame);
          g.strokeStyle='#ffe8cc6b';g.lineWidth=1;g.stroke(rrect(x+6,123,366,553,13));
          p.chip('0'+(i+1),x+19,136,{color:'#202441',ink:champagne,size:16,h:31});
          p.text(L(lead.name)+'  ·  '+L(status.venue),x+25,404,{size:17,color:champagne,weight:650});
          const name=L(status.name);
          p.text(name,x+25,438,{size:Math.min(26,Math.floor(26*329/p.measure(name,26,750,SERIF))),family:SERIF,weight:750,color:pearl});
          starRule(p,x+25,488,325);
          if(!status.unlocked){
            p.text(L(['邀約條件','How to unlock']),x+25,511,{size:18,color:champagne,weight:650});
            p.text(L(['讀完第二章，好感度達到 '+status.aff+'。','Finish chapter 2 with '+status.aff+' affection to receive her invitation.']),x+25,546,{size:18,color:pearl,maxW:324,lineH:25});
            const person=s.girls[status.lead];
            p.heart(x+35,632,9,'#ff92a4');
            p.bar(x+53,627,185,9,person.aff,status.aff,{color:'#ef9f9d'});
            p.text(person.aff+' / '+status.aff,x+348,617,{size:18,weight:650,color:pearl,align:'right'});
            return;
          }
          const {detail,followup,playable,action}=inviteDescription(status,q);
          p.text(detail,x+25,507,{size:17,color:pearl,maxW:329,lineH:22});
          if(followup)p.text(followup,x+25,553,{size:16,color:champagne,maxW:327,lineH:20});
          p.button(x+24,601,330,58,L(action),()=>close('social:'+id),{kind:'primary',size:19,disabled:!playable});
        });

      },
      letter(p) {
        if(stage.layout.portrait)return pocketLetter(p,game,close);
        const status=sim.bailuZeroStatus(s),q=s.bailuZero;
        muse(p,'bailu',HEROINES.bailu.color,323);
        p.sheet(589,126,645,547,{dark:true,accent:'#e49b99'});
        p.text(L(['白露特別篇','Bai Lu · Interlude']),630,162,{size:20,weight:600,color:champagne});
        p.text(L(BAILU_ZERO_TITLE),627,199,{size:35,family:SERIF,weight:750,color:pearl});
        starRule(p,630,263,554);
        if(!status.unlocked){
          p.text(L(['「你相信嗎？有人在好幾年前，就知道今晚的星空是什麼樣子。」','“Someone knew, years ago, exactly how the stars would look tonight. Can you believe it?”']),630,315,{size:25,maxW:528,lineH:40,color:pearl,family:SERIF});
          p.text(L(['讀完白露的第二章，就會收到她的回信。','Bai Lu’s reply arrives after her second chapter.']),630,516,{size:20,color:champagne,maxW:540});
        }else{
          const title=status.complete ? L(q.ending==='renew'?['已完成 · 第三個名字','Complete · The Third Name']:['已完成 · 不再等待的星光','Complete · Starlight Without Waiting']) : (status.stage+1)+'/5 · '+L(status.next.name);
          const note=status.complete ? L(q.distance==='close'?['你們問過彼此，才牽起手，一起走下頂樓。','You asked each other clearly and left the roof hand in hand.']:['你們保留舒服的距離，也替下次觀星留了一張椅子。','You kept a comfortable distance and saved a seat for next time.']) : L(status.next.hint);
          p.text(title,630,282,{size:22,color:champagne,weight:650});
          p.text(note,630,324,{size:19,color:pearl,maxW:548,lineH:26});
          p.text(L(['調查紀錄','Investigation notes']),630,402,{size:19,color:champagne,weight:650});
          (q.clues??[]).forEach((id,i)=>p.text('✓   '+L(BAILU_ZERO_CLUES[id]),630,437+i*30,{size:17,color:mist}));
          if(!q.clues?.length) p.text(L(['下次赴約時，會找到第一個線索。','The next appointment holds your first clue.']),630,437,{size:17,color:mist});
          if(!status.complete) p.button(629,540,556,57,L(q.playback?['從上次的對話繼續','Resume saved conversation']:['前往下一次約定','Go to next appointment']),()=>close('bailu-zero'),{kind:'primary',size:19});
        }
        p.text(L(['全員成年  ·  獨立存檔，不占用日常時段','Adult cast   ·   Separately tracked, no daily time spent']),630,620,{size:16,color:mist});
      },
      girls(p) {
        if(stage.layout.portrait)return pocketGirls(p,game,view,repaint,close,MEETING_CLUES);
        const id = view.girl, h = HEROINES[id], g = s.girls[id];
        const { g: art } = p;
        muse(p,id,h.color,403);
        HEROINE_IDS.forEach((other,i)=>{
          const def = HEROINES[other], y=110+i*82, on=other===id;
          const seen = s.girls[other].met;
          const next = nextMeeting(s,other,seen?{}:{at:def.home});
          art.fillStyle=p.gradient(18,221,on?'#983e62eb':'#16213cbe',on?'#94406673':'#1422420f');
          art.fill(rrect(18,y,217,72,34));
          cameo(art,other,57,y+36,28,def.color,on);
          const name = seen ? L(def.name) : L(PLACES[def.home].name);
          const status = next?.now ? L(['現在可見面','Available']) : seen ? L(sim.relationshipLabel(s,s.girls[other])) : L(['還沒見過面','Not met yet']);
          p.text(name,100,y+9,{size:Math.min(19,19*135/p.measure(name,19,700)),weight:700,color:pearl});
          p.text(status,100,y+38,{size:16,color:next?.now?champagne:mist});
          p.hit(18,y,215,72,()=>{ view.girl=other; repaint(); },{label:name+' · '+status,selected:on});
        });
        const meeting = nextMeeting(s,id,g.met ? {} : {at:h.home});
        p.sheet(662,123,580,544,{dark:true,accent:h.color});
        const title = g.met ? L(h.name) : L(PLACES[h.home].name);
        p.text(g.met ? L(h.role) : L(['相遇地點','Where to meet']),700,163,{size:19,weight:600,color:champagne});
        p.text(title,698,197,{size:39,family:SERIF,color:pearl,weight:750});
        starRule(p,700,267,496);
        if(g.met) {
          p.text(L(h.bio),700,287,{size:19,color:pearl,maxW:494,lineH:25});
          p.heart(710,392,10,'#ff9cab');
          p.text(L(sim.relationshipLabel(s,g)),731,376,{size:19,weight:700,color:pearl});
          p.bar(902,386,228,11,g.aff,100,{color:'#ed8896'});
          p.text(String(g.aff),1198,376,{align:'right',size:19,weight:700,color:champagne});
          p.text(L(['喜歡','Likes'])+'   '+h.likes.map(t=>L(STYLES[t])).join(' · '),700,420,{size:18,color:mist});
          const wish = sim.wishFor(s,id);
          if(wish&&meeting?.now) p.text('♥  '+game.wishText(wish),700,453,{size:17,maxW:495,color:'#ffb9b5'});
          const need=sim.chapterNeeds(s,id);
          let hint;
          if(!need) hint=L(['故事已讀完 · 星空祭見','Story complete · see you at the festival']);
          else if(need.affOk&&need.statOk) hint=L(['新故事','New story'])+'  ·  '+whenAndWhere(L,nextMeeting(s,id,{at:h.home}));
          else hint=L(['下一章','Next chapter'])+'   ♥ '+need.aff+(need.statNeed?' · '+L(STATS[need.stat])+' '+need.statNeed:'');
          p.text(hint,700,502,{size:18,maxW:496,color:champagne,lineH:23});
        } else {
          p.text(L(['還沒見過面','Not met yet']),700,294,{size:22,weight:650,color:pearl});
          p.text(L(MEETING_CLUES[id]),700,352,{size:22,color:pearl,lineH:34,maxW:487});
          p.text(L(['第一次見面','First meeting']),700,507,{size:17,color:champagne,weight:650});
        }
        starRule(p,700,550,496);
        p.text(whenAndWhere(L,meeting),700,577,{size:18,color:pearl,maxW:meeting?.now?220:493,lineH:24,weight:650});
        if (meeting?.now) {
          const action = g.met ? L(['去找','Visit '])+L(h.name) : L(['去看看','Visit']);
          p.button(924,567,278,70,action,()=>close('meet:'+id),{kind:'primary',size:22,accessibleName:action+' · '+L(PLACES[meeting.place].name)});
        }
      },

      quests(p) {
        const order={ready:0,open:1,done:2};
        const list=sim.visibleQuests(s).sort((a,b)=>order[a.state]-order[b.state]);
        const done=list.filter(x=>x.state==='done').length;
        const ready=list.filter(x=>x.state==='ready').length;
        const total=pageCount(list.length,stage.layout.portrait?3:QUESTS_PER_PAGE);
        if(stage.layout.portrait){
          pocketTasks(p,game,view,list,done,ready,rewardText,claim);
          return pageButtons(p,total,panel.w/2,panel.h-127);
        }
        const shade=p.g.createLinearGradient(0,440,0,720);
        shade.addColorStop(0,'#10183100');
        shade.addColorStop(.55,'#101831b8');
        shade.addColorStop(1,'#101831ef');
        p.g.fillStyle=shade;
        p.g.fillRect(0,440,1280,280);
        p.text(L(['學期目標','Term goals']),70,555,{family:SERIF,size:32,weight:700,color:pearl});
        starRule(p,72,612,303);
        p.text(L(['已完成','Completed'])+'  '+done+' / '+list.length+'    ·    '+L(['待領取','Ready'])+'  '+ready,72,632,{size:18,color:champagne});
        const start=view.page*QUESTS_PER_PAGE;
        p.sheet(440,112,794,567,{dark:true,accent:'#e0978b'});
        list.slice(start,start+QUESTS_PER_PAGE).forEach(({q,state},i)=>{
          const y=135+i*117, met=state==='done';
          if (q.girl) cameo(p.g,q.girl,509,y+47,30,HEROINES[q.girl].color,false);
          else {
            p.g.fillStyle=p.gradient(477,64,'#f6cea638','#fdbab306');
            p.g.fill(rrect(477,y+14,64,64,18));
            p.text(String(start+i+1).padStart(2,'0'),509,y+28,{family:SERIF,align:'center',size:26,weight:650,color:champagne});
          }
          p.text(L(q.name),570,y,{size:22,weight:700,color:met?mist:pearl});
          p.text(L(q.desc),570,y+34,{size:17,maxW:464,lineH:21,color:mist});
          p.text(L(['獎勵','Reward'])+'   '+rewardText(q.reward),570,y+78,{size:16,color:champagne,weight:600});
          if(state==='ready') p.button(1054,y+15,146,62,L(['領取獎勵','Claim']),()=>claim(q),{kind:'primary',size:18});
          else if(met) p.text(L(['已完成','Done']),1124,y+30,{color:'#a6e2d4',align:'center',size:19,weight:700});
          else {
            const {value,goal}=sim.questProgress(s,q.need);
            p.text(value+' / '+goal,1124,y+21,{align:'center',size:19,weight:650,color:pearl});
            p.bar(1060,y+58,128,9,value,goal,{color:'#dd8e9c'});
          }
          starRule(p,481,y+108,730);
        });
        pageButtons(p,total,834,609);
      },

      bag(p) {
        const ids=Object.keys(s.bag);
        if(stage.layout.portrait){
          const total=pageCount(ids.length,6);
          pocketBag(p,game,view,ids,itemArt,use);
          return pageButtons(p,total,panel.w/2,panel.h-127);
        }
        if(!ids.length) {
          p.sheet(615,208,573,346,{dark:true});
          p.text(L(['隨身背包','My bag']),660,257,{family:SERIF,color:pearl,size:30,weight:700});
          starRule(p,660,326,466);
          p.text(L(['背包還是空的。到商店街買點禮物和補給吧。','Your bag is empty. The shops on the street sell presents and supplies.']),660,362,{size:21,lineH:33,maxW:460,color:mist});
          return;
        }
        const total=pageCount(ids.length,12);
        p.sheet(91,117,1098,555,{dark:true,accent:'#bc8ca4'});
        p.text(L(['隨身背包','My bag']),135,142,{family:SERIF,color:pearl,size:24,weight:700});
        p.text('¥ '+s.money,1144,145,{size:19,weight:650,align:'right',color:champagne});
        const start=view.page*12;
        ids.slice(start,start+12).forEach((id,i)=>{
          const x=130+(i%6)*172,y=190+Math.floor(i/6)*202;
          const def=GIFTS[id]??SUPPLIES[id]??CLOTHES[id];
          p.card(x,y,157,188,{fill:'#fff3e5f5',stroke:'#d1ad8f',r:14,shadow:.08});
          itemArt(p,id,x+34,y+10,90);
          const name=L(def.name);
          p.text(name,x+78,y+99,{size:Math.min(17,17*144/p.measure(name,17,700)),weight:700,align:'center'});
          p.chip('×'+s.bag[id],x+104,y+8,{color:THEME.violet,size:14,h:23,padX:7});
          if(SUPPLIES[id]) p.button(x+16,y+131,125,47,L(['使用','Use']),()=>use(id),{kind:'primary',size:17,color:THEME.mint,accessibleName:L(['使用','Use'])+' · '+name});
          else p.text(L(['禮物','Present']),x+78,y+142,{size:17,color:THEME.rose,align:'center'});
        });
        pageButtons(p,total,640,602);
      },

      me(p) {
        if(stage.layout.portrait)return pocketMe(p,game);
        muse(p,'hero','#7ca4f1',255);
        p.sheet(475,114,758,565,{dark:true,accent:'#db9794'});
        p.text(L(['大一新生','First-year student']),514,154,{size:30,weight:700,color:pearl,family:SERIF});
        p.text('¥ '+s.money+'   ·   '+L(['體力','Energy'])+'  '+s.energy,1192,166,{size:20,weight:650,color:champagne,align:'right'});
        starRule(p,515,213,665);
        p.text(L(['個人能力','Attributes']),515,241,{size:21,weight:700,color:champagne});
        Object.keys(STATS).forEach((k,i)=>{
          const y=292+i*49, bonus=k==='charm'?sim.outfitCharm(s.hero.wear):0;
          p.text(L(STATS[k]),515,y,{size:18,color:pearl});
          p.bar(605,y+8,147,10,s.stats[k]+bonus,100,{color:['#9dceed','#9aebc7','#cdc2ff','#fdb0bd','#f3c793'][i]});
          p.text(String(s.stats[k])+(bonus?' +'+bonus:''),843,y,{size:18,weight:700,align:'right',color:pearl});
        });
        p.text(L(['今日穿搭','Current outfit']),895,241,{size:21,weight:700,color:champagne});
        const styles=Object.entries(sim.outfitStyles(s.hero.wear)).sort((a,b)=>b[1]-a[1]);
        styles.forEach(([tag,n],i)=>{
          const y=291+i*31;
          p.text(L(STYLES[tag]),895,y,{size:17,color:mist});
          p.bar(990,y+8,151,9,n,10,{color:'#e9b09e'});
          p.text(String(n),1187,y,{size:17,align:'right',color:pearl});
        });
        starRule(p,515,550,665);
        p.text([['date',['約會','Dates']],['gift',['送禮','Presents']],['work',['打工','Shifts']]].map(([k,t])=>L(t)+'  '+(s.counters[k]??0)).join('     ·     '),515,574,{size:19,weight:650,color:pearl});
        p.text(L(['到宿舍打開衣櫥就能換裝。魅力已含穿搭加成。','Visit the dorm to change. Charm includes your outfit bonus.']),515,622,{size:17,color:mist,maxW:671});
      },

      system(p) {
        if(stage.layout.portrait)return pocketSettings(p,game,view,settingsActions);
        p.sheet(86,133,515,527,{dark:true,accent:THEME.rose});
        p.sheet(623,133,572,527,{dark:true,accent:'#797dbb'});
        p.text(L(['學期與偏好','Term & preferences']),125,166,{size:26,family:SERIF,weight:700,color:pearl});
        p.text(L(['聆聽設定','Audio mix']),667,166,{size:26,family:SERIF,weight:700,color:pearl});
        starRule(p,126,221,431); starRule(p,668,221,486);
        p.button(125,246,434,64,game.lang==='zh'?'Switch to English':'切換為繁體中文',settingsActions.language,{size:20,kind:'dark'});
        p.button(125,329,434,64,L(['儲存進度','Save progress']),settingsActions.save,{size:20,kind:'primary'});
        p.button(125,412,434,64,view.confirm?L(['再按一次回到標題','Tap again to return to the title']):L(['存檔並回到標題','Save and return to the title']),settingsActions.quit,{kind:view.confirm?'primary':'dark',size:20,color:THEME.warn});
        p.text(L(game.saveFailed ? ['儲存失敗，請檢查瀏覽器的儲存空間後再試。','Save failed. Check browser storage and try again.']
          : ['每次行動後，都會自動存檔到這個瀏覽器。','The game saves to this browser automatically after every action.']),126,514,
          {size:18,weight:450,color:game.saveFailed?'#ffaeac':mist,maxW:421,lineH:27});
        p.text(L(['以新白鷺引擎製作','Built with Egret Rebuild']),127,600,{size:16,weight:500,color:champagne});
        p.button(666,246,486,64,game.audio.muted?L(['聲音：關','Sound: off']):L(['聲音：開','Sound: on']),settingsActions.sound,{size:20,kind:'dark'});
        const settings=game.audio.settings?.();
        if(!settings)return;
        settingsActions.buses.forEach(([bus,[zh,en]],i)=>{
          const y=330+i*98, value=settings[bus], percent=Math.round(value.volume*100)+'%';
          const change=options=>settingsActions.bus(bus,options);
          p.text(L([zh,en]),668,y,{size:18,weight:600,color:pearl});
          p.text(percent,947,y,{size:17,color:champagne,align:'right'});
          p.button(970,y+9,182,63,L(value.muted?['已靜音 · 開啟','Muted · enable']:['開啟中 · 靜音','Enabled · mute']),()=>change({muted:!value.muted}),
            {size:17,kind:value.muted?'primary':'dark',accessibleName:L(value.muted?['開啟'+zh,'Enable '+en]:['靜音'+zh,'Mute '+en])});
          for(const d of [-1,1]) {
            const a=d<0?['調低','Decrease ']:['調高','Increase '];
            p.button(d<0?664:894,y+29,56,52,d<0?'−':'+',()=>change({volume:Math.min(1,Math.max(0,value.volume+d*.1))}),
              {size:23,kind:'dark',accessibleName:L([a[0]+zh+'，目前 '+percent,a[1]+en+' volume, currently '+percent])});
          }
          p.bar(733,y+49,148,11,value.volume,1,{color:value.muted?'#938aaa':'#df8fa1'});
        });
      },
    };

    function paint(p) {
      const tab = view.tab;
      if (illustrations[tab] && !pageArt.has(tab)) {
        pageArt.set(tab, undefined);
        loadJournalArt(illustrations[tab]).then(image => {
          pageArt.set(tab, image ?? undefined);
          if (image && !panel.closed && view.tab === tab) repaint();
        });
      }
      if(!stage.layout.portrait) journalSky(p, pageArt.get(tab));
      const tabs = messages.available ? [...TABS, ['messages', ['訊息', 'Messages']]] : TABS;
      const counts = { after: unread(s).length, messages: messages.unread(), quests: sim.visibleQuests(s).filter(x => x.state === 'ready').length };
      const switchTo = id => {
        if (id==='after') { close('after'); return; }
        view.tab=id;
        if (id==='messages') messages.open();
        view.anchor=0;
        view.confirm=false;
        repaint();
        panel.view.focus(view.tabPart);
      };
      if(stage.layout.portrait) {
        pocketNav(p,game,tabs,view,switchTo,()=>close(),counts,pageArt.get(tab));
        p.g.save();
        p.g.clip(rrect(0,56,panel.w,panel.h-120,0));
        pages[tab](p);
        p.g.restore();
        return;
      }
      journalHeader(p,game,tabs,view.tab,switchTo,()=>close(),counts);
      view.tabPart = panel.controlBoxes[tabs.findIndex(([id])=>id===view.tab)].name;
      pages[view.tab](p);
    }

    repaint();
    if (view.tab!=='girls') panel.view.focus(view.tabPart);
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.21);
  });
}
