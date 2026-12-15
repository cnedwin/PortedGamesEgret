import { DAYS_IN_TERM } from '../data/places.mjs';
import { TOGETHER } from '../data/together.mjs';
import { advance } from '../sim.mjs';
import { pageDay, diary, nextDate, plans, celebrate, chapterScript, comingHome, homes, direction } from '../partners.mjs';
import { HEROINES } from '../data/cast.mjs';
import { letter } from './letter.mjs';
import { playScript } from './story.mjs';

function souvenirs(log,L) {
  if(!log.length)return L(['想像一下，十年後的我們會記得今天的什麼？','Ten years from now, what will we remember of today?']);
  return log.map(({answer},i)=>L(plans[i][answer])).join('  ·  ');
}

// An album is a separate rehearsal of the six decisions. No time or inventory
// from the active term is borrowed, even when it is still open behind the album.
export async function partners(game,id,album=false) {
  const {world,L}=game;
  const source=album?game.memoryScenes.read('future-'+id):game.state;
  if(!source)return;
  if(album) {
    source.partner=id;
    source.finale=false;
    source.girls[id].heart={step:'partners',day:1,diary:[]};
  }
  const runner=album?{...game,state:source,spec:(who,expr)=>game.spec(who,expr,source),
    save(){},set storyStatus(v){game.storyStatus=v;}}:game;
  const scenes=TOGETHER[id];
  const music='heart-'+id;
  const name=L(HEROINES[id].name);
  game.audio.setMusic(music);
  try{
    for(;;){
      const log=diary(source,id),n=log.length;
      const next=album?(n<6?n:'complete'):nextDate(source,id);
      if(next==='locked')break;
      const done=next==='complete',waiting=next==='waiting';
      await world.hideActor();
      await world.setScene('room-'+(done?direction(log):0),'day');
      const rows=[];
      if(!waiting)rows.push([['play',done?L(['讀未來的信','Read our letter']):L(['一起去','Go together']),'primary']]);
      if(n)rows.push([['recap',L(['重溫上一幕','Last scene'])],['back',L(['收好日記','Close diary'])]]);
      else rows.push([['back',L(['收好日記','Close diary'])]]);
      const title=done?L(homes[direction(log)]):L(scenes[n].title);
      const caption=waiting&&pageDay(source,id)>DAYS_IN_TERM?L(['畢業後，光影集還有番外。','More in Films after graduation.']):
        waiting?L(['下一頁  ·  第 '+pageDay(source,id)+' 天','Next page  ·  Day '+pageDay(source,id)]):
        done?L(['六件小事，拼成了我們的家。','Six little things make a home.']):
        album?L(['番外重演 · 離開即重置','Encore · resets on exit']):L(['共度一個時段 · 每天一次','One time slot · once per day']);
      const result=await letter(game,{tag:name+'    ·    '+n+' / 6',title,caption,body:souvenirs(log,L),rows});
      if(result==='back')break;
      const recap=result==='recap';
      let answer;
      const index=recap?n-1:n;
      const script=!recap&&done?comingHome(source,id):chapterScript(scenes[index],id,log.slice(0,index));
      const seen=await playScript(runner,script,{
        girl:id,occasion:done&&!recap?'future':'date',
        onPick:i=>{answer=i;},exitLabel:L(['回到日記','Return to diary']),
        reader:game.memoryScenes.track('together-'+id+'-'+index),
      });
      if(!seen.completed||recap||done)continue;
      if(album && [0,1].includes(answer))log.push({day:n+1,answer});
      if(!album&&celebrate(source,id,index,answer,advance)){
        game.save();
        game.audio.play('good');
        if(source.finale)break;
      }
    }
  }finally{
    if(album)game.audio.setMusic('campus');
    await world.hideActor();
  }
}
