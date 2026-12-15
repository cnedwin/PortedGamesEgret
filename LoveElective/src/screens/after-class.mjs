import { affinity } from './affinity.mjs';
import { closeness } from '../romance.mjs';
import { meetPage } from './meet.mjs';
import { HEROINES, HEROINE_IDS } from '../data/cast.mjs';
import { NOTES } from '../data/close-notes.mjs';
import { SERIF } from '../engine/ui.mjs';
import { cameo, champagne, pearl, mist } from '../art/journal.mjs';
import { ellipse } from '../art/draw.mjs';
import { unread, mood, thread, respond } from '../bonds.mjs';
import { hook, headings, threadScript } from '../story/after-class.mjs';
import { playScript } from './story.mjs';

function desk(game, id) {
  const { ui, L, state:s } = game;
  const profile = HEROINES[id], type = thread(s,id), waiting = unread(s);
  const met = s.girls[id].met;
  return new Promise(resolve => {
    const panel = ui.panel({ modal: true, title:L(['放學以後','After class']), res:1.6,
      layout: ({ w,h }) => ({x:0,y:0,w,h}) });
    function end(action) { panel.close(); resolve(action); }
    panel.dismiss = () => end('close');
    panel.paint(p=>{
      const { w,h }=panel,{g}=p, tall=game.stage.layout.portrait;
      const compact=!tall && game.stage.canvasElement.clientHeight < 510;
      const x=tall?10:compact?535:673, width=tall?w-20:compact?720:552;
      const y=tall?h-289:compact?154:192, bh=tall?277:compact?546:474;
      const band=g.createLinearGradient(0,0,0,135);
      band.addColorStop(0,'#141830db'); band.addColorStop(1,'#14183000');
      g.fillStyle=band; g.fillRect(0,0,w,135);
      p.text(L(['放學以後','After class']),tall?18:54,tall?15:35,{size:tall?23:36,weight:700,family:SERIF,color:pearl});
      if(!tall)p.text('C L O S E   F R I E N D S     /     '+String(s.day).padStart(2,'0'),55,91,{size:15,weight:650,color:champagne});
      p.button(compact?337:w-(tall?82:131),tall?7:compact?20:22,tall?74:compact?146:92,compact?100:50,L(['離開','Leave']),()=>end('close'),{kind:'dark',size:17});
      const top=tall?64:compact?20:98, span=width/7;
      p.card(x,top,span*7,tall?56:compact?109:76,{fill:'#111832df',stroke:'#efcf996b',r:18});
      HEROINE_IDS.forEach((who,index)=>{
        const cx=x+(index+.5)*span,cy=top+(tall?28:compact?54:38),rad=tall?18:compact?29:24;
        cameo(g,who,cx,cy,rad,HEROINES[who].color,who===id);
        if(waiting.includes(who)){
          g.fillStyle='#f86a82';g.fill(ellipse(cx+rad-3,cy-rad+3,5.5,5.5));
        }
        p.hit(cx-span/2+1,top+1,span-2,tall?54:compact?107:74,()=>end(who),{label:L(HEROINES[who].name),selected:who===id});
      });
      if(met) p.button(tall?14:compact?33:54,tall?134:compact?158:124,tall?141:compact?222:178,tall?50:compact?100:55,L(['她的日程','Her plans']),()=>end('plans'),{kind:'dark',size:tall?16:compact?26:19});
      if(met) {
        const state=closeness(s,id);
        p.button(tall?w-144:compact?33:54,tall?134:compact?270:192,tall?130:compact?222:178,tall?50:compact?100:55,
          L(['我們的故事','Our story']),()=>end('heart'),{kind:['answer','confirm','together','reconnect'].includes(state.action)?'primary':'dark',size:tall?16:compact?26:19});
      }
      p.sheet(x,y,width,bh,{dark:true});
      const pad=tall?16:31, left=x+pad, inner=width-2*pad;
      p.text(L(profile.name),left,y+(tall?16:29),{size:tall?21:30,color:pearl,weight:750,family:SERIF});
      p.text(L(headings[type]),left+inner,y+(tall?19:37),{size:tall?15:19,color:champagne,weight:700,align:'right'});
      g.fillStyle='#f6d4a445'; g.fillRect(left,y+(tall?49:88),inner,1);
      const lead=y+(tall?59:112);
      const teaser = type==='secret' ? ['這句話只想讓你聽見。你那邊，現在方便嗎？','I only want you to hear this. Is now a good time?']
        : type==='call' ? ['她打來了。螢幕上的名字亮了又暗，電話還沒掛。','Her name lights up the screen. She’s still on the line.']
        : hook(s,id,type);
      p.text(L(teaser),left,lead,{size:tall?16:22,maxW:inner,color:pearl,lineH:tall?22:34,weight:600});
      p.text(L(met?mood(s,id):profile.name),left,y+(tall?133:231),{size:tall?14:17,maxW:inner,color:mist,lineH:tall?18:26});
      const canReply=waiting.includes(id), canHear=Boolean(NOTES[id][type] || (type==='quiet' && s.girls[id].bond?.secret));
      const label=canReply ? (type==='post'?['回覆動態','Reply to post']:type==='call'?['接聽來電','Answer call']:['聽她說','Listen to her'])
        : type==='meet'?['回校園認識她','Meet on campus']:type==='promised'?['選個地點赴約','Plan our outing']:canHear?['重聽悄悄話','Replay secret']:['回校園繼續相處','Back to campus'];
      const row=y+bh-(tall?117:compact?233:170), high=tall?50:compact?102:64;
      p.button(left,row,inner,high,L(label),()=>end(canReply?'reply':type==='promised'?'trip':canHear?'listen':'close'),{kind:'primary',size:tall?17:compact?28:21});
      const half=(inner-10)/2;
      p.button(left,row+high+7,half,high,L(type==='promised'?['看她的動態','View post']:['一起出遊','Go out']),()=>end(type==='promised'?'post':'trip'),{kind:'dark',size:tall?16:compact?26:19,disabled:!met});
      p.button(left+half+10,row+high+7,half,high,L(['雙人合照','Photo booth']),()=>end('photo'),{kind:'dark',size:tall?16:compact?26:19,disabled:!met});
    });
    panel.view.focus(panel.controlBoxes[HEROINE_IDS.indexOf(id)+1].name);
  });
}

export async function afterClass(game, initial, plans=false) {
  const { state:s, world, audio }=game;
  let id=initial || unread(s)[0] || s.partner || HEROINE_IDS.find(key=>s.girls[key].met) || HEROINE_IDS[0];
  game.hideHud();
  try {
    for (;;) {
      const type=thread(s,id), place=HEROINES[id].home;
      await world.setScene(place,'dusk');
      await world.showActor(game.spec(id,['missed','jealous'].includes(type)?'sad':'smile'),{x:368,enter:false});
      audio.setMusic('heart-'+id);
      if (NOTES[id][type]) audio.prefetchVoice?.('heart-'+id+'-'+type);
      await game.fadeIn(.18);
      const action=plans?'plans':await desk(game,id);
      plans=false;
      if(action==='heart') { plans=(await affinity(game,id))==='plans'; if(s.finale)break; continue; }
      if(action==='plans') { await meetPage(game,id); if(s.finale)break; continue; }
      if (action==='close') break;
      if (HEROINE_IDS.includes(action)) { id=action; continue; }
      if (action==='post') {
        await playScript(game,[['voice','heart-'+id+'-post'],[id,'smile',...NOTES[id].post]],{girl:id});
      } else if (action==='reply' || action==='listen') {
        let choice;
        const script=action==='reply'?threadScript(s,id,type):[['voice','heart-'+id+'-secret'],[id,'shy',...NOTES[id].secret]];
        await world.showActor(game.spec(id,'smile'),{x:640,enter:false});
        const result=await playScript(game,script,{girl:id,occasion:'call',exitLabel:game.L(['稍後再讀','Read later']),
          onPick:i=>{choice=i;}});
        if (result.completed && respond(s,id,type,choice)) {
          game.save(); audio.play('good');
        }
      } else if (action==='trip') {
        await world.hideActor();
        const { goOut }=await import('./outings.mjs');
        await goOut(game,id);
        if(s.finale) break;
      } else if (action==='photo') {
        await world.hideActor();
        const { openSouvenir }=await import('./souvenir.mjs');
        await openSouvenir(game,id,place);
      }
    }
  } finally {
    audio.stopVoice?.();
    audio.setMusic('campus');
    await game.fadeOut(.2);
    await world.hideActor();
  }
}
