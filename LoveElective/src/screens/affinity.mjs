import { HEROINES } from '../data/cast.mjs';
import { closeness, levels, decide, confession } from '../romance.mjs';
import { pageHint } from '../partners.mjs';
import { mood } from '../bonds.mjs';
import { letter } from './letter.mjs';
import { playScript } from './story.mjs';

const prompts={
  together:['戀人日常','Our diary'],
  answer:['她想對我說…','Listen to her'],tell:['說出我的心意','Tell her how I feel'],
  confirm:['確認交往','Our relationship'],reconnect:['把話說開','Talk it over'],
};
export async function affinity(game,id) {
  const {state:s,L,world}=game, g=s.girls[id];
  while(!s.finale){
    const {stage,action,hint}=closeness(s,id);
    const rows=[];
    const label=prompts[action];
    if(label)rows.push([[action,L(label),'primary']]);
    rows.push([['class',L(['選修課表','Timetable'])],['cinema',L(['光影集','Films'])]]);
    rows.push([['plans',L(['她的日程','Her plans'])],['back',L(['回到心事','Back to Hearts'])]]);
    const title=L(HEROINES[id].name)+'  ·  '+L(levels[stage]);
    const log=g.heart?.diary;
    const body=action==='together' && log?.length ? (log.length===6?
      L(['未來的信到了。一起拆開來看吧。','Our letter from the future is here.']):
      L(pageHint(s,id)??['日記已寫了 '+log.length+' 頁，下一頁等著我們。',log.length+' / 6 pages. Ready for the next one.'])):
      action==='friend'?L(['我有了交往對象。今天，我們是朋友。','I’m seeing someone. We can still be friends.']):L(hint);
    const message=L(mood(s,id));
    const result=await letter(game,{tag:'OUR STORY     /     0'+(stage+1),title,caption:message,body,rows});
    if(result==='together'){
      const { partners }=await import('./partners.mjs');
      await partners(game,id);
      if(s.finale)return;
      await world.setScene(HEROINES[id].home,'dusk');
      await world.showActor(game.spec(id,'smile'),{x:368,enter:false});
      continue;
    }
    if(result==='cinema'){
      const { gallery }=await import('./gallery.mjs');
      await gallery(game,id);
      await world.setScene(HEROINES[id].home,'dusk');
      await world.showActor(game.spec(id,'smile'),{x:368,enter:false});
      continue;
    }
    if(result==='class'){
      const {openElectives}=await import('./electives.mjs');
      await openElectives(game);
      return;
    }
    if(result==='back'||result==='plans')return result;
    if(result!==action||!label)return;
    let choice;
    await world.hideActor();
    await world.setScene(HEROINES[id].home,'dusk');
    const seen=await playScript(game,confession(id,action,s),{girl:id,occasion:'date',
      exitLabel:L(['稍後再讀','Read later']),onPick:i=>{choice=i;}});
    if(seen.completed&&decide(s,id,action,choice)){
      game.save();
      game.audio.play('good');
    }
    await world.showActor(game.spec(id,'smile'),{x:368,enter:false});
    if(!seen.completed||action==='confirm'&&choice===1)return;
  }
}

export function togetherFinale(s,id) {
  return [['in',id,'smile'],['me','這裡人好多。還是妳先找到我。','You found me first, even in this crowd.'],
    [id,'shy',...(s.girls[id].heart.first==='her'?
      ['上次也是我先開口的。下一句，換你了。','I spoke first last time. Your turn.']:
      ['那天你對我說的那句話，今天我想再聽一次。','Tell me what you told me that day, one more time.'])],
    ['me','我喜歡妳。下學期、下下學期，我都想陪妳。','I like you. I want to be here next term and the one after.'],
    ['fx','heart'],[id,'joy',...['好。那就一起把這堂課修下去。','Yes. Let’s keep taking this course together.']]];
}
