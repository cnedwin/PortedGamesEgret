import { stops, trips } from '../data/trips.mjs';
import { CAPSULES } from '../data/items.mjs';
import { SERIF } from '../engine/ui.mjs';
import { pearl, champagne, mist } from '../art/journal.mjs';
import { forecast, obstacle, passport, outingStory, finishTrip } from '../outings.mjs';
import { playScript } from './story.mjs';
import { openWardrobe } from './wardrobe.mjs';

const weather = { rain:['雷陣雨 · 校門','Rain · Gate'],cloud:['多雲 · 咖啡廳','Clouds · Café'],clear:['放晴 · 操場','Sun · Track'] };

function choose(game,id,key,receipt) {
  const {state:s,L,ui,stage}=game, t=trips[key], book=passport(s,id);
  const label=L(t.name), reason=obstacle(s,id,key);
  return new Promise(resolve=>{
    const panel=ui.panel({layout:({w,h})=>({w,h,x:0,y:0}),title:L(['出遊手冊','Excursions']),modal:true,res:1.5});
    game.world.tripPreview=!receipt;
    function end(k){game.world.tripPreview=false;panel.close();resolve(k);}
    panel.dismiss=()=>end('back');
    panel.paint(p=>{
      const {w,h}=panel, tall=stage.layout.portrait, compact=!tall && stage.canvasElement.clientHeight<510;
      const width=tall?w-20:compact?886:589, x=tall?10:w-width-38, bh=receipt?(tall?216:320):tall?472:compact?684:619;
      const y=tall?h-bh-11:(h-bh)/2, pad=tall?15:25, left=x+pad,bot=y+bh-pad, inner=width-pad*2;
      if(tall&&!receipt){
        const edge=p.g.createLinearGradient(0,y-68,0,y);
        edge.addColorStop(0,'#171c3600');edge.addColorStop(1,'#171c36');
        p.g.fillStyle=edge;p.g.fillRect(0,y-68,w,h-y+68);
      }
      p.sheet(x,y,width,bh,{dark:true});
      const txt=(v,top,size,color=pearl,weight=600)=>p.text(v,left,y+top,{color,size,weight,maxW:inner});
      if(receipt){
        txt((receipt.extra?'✦  ':'')+label,tall?14:22,tall?22:32,champagne);
        txt(L(receipt.first?['相約紀念  ·  領巾與胸針已收進兩人的衣櫥','New scarf for you, brooch for her.']:['已蓋上新的日期戳記','The stamp now bears today’s date.']),tall?55:94,tall?16:22);
        txt(L(receipt.extra?['收藏了特別回憶','Secret moment collected']:['再訪時試試同系列的穿搭','Return in matching outfits for a secret scene.']),tall?108:156,tall?14:19,mist);
        const half=(inner-10)/2, high=tall?54:compact?100:68;
        p.button(left,bot-high,half,high,L(['雙人合照','Photo booth']),()=>end('photo'),{kind:'primary'});
        p.button(left+half+10,bot-high,half,high,L(['收好紀念','Finish']),()=>end('back'),{kind:'dark'});
        return;
      }
      txt(L(['出遊手冊','Excursions'])+'    '+Object.keys(book).length+' / 8',tall?12:20,tall?21:compact?27:28,champagne);
      p.text(L(weather[forecast(s)]),left+inner,y+(tall?17:27),{size:tall?14:compact?23:18,color:pearl,align:'right'});
      const gap=tall?6:8, cols=compact?4:2, col=(inner-gap*(cols-1))/cols, rh=tall?50:compact?107:59;
      stops.forEach((name,j)=>{
        const trip=trips[name], record=book[name];
        const bx=left+j%cols*(col+gap), by=y+(tall?52:compact?75:77)+Math.floor(j/cols)*(rh+gap);
        p.button(bx,by,col,rh,(record?.extra?'✦ ':record?'✓ ':'')+L(trip.name),()=>end(name),
          {size:tall?16:compact?23:20,kind:name===key?'primary':'dark',selected:name===key,accessibleName:L(trip.name)});
      });
      const high=tall?50:compact?102:65, line=bot-2*high-8;
      txt(label+'   /   '+L(['一時段','1 slot'])+'   −12 '+L(['體力','energy'])+'   ¥'+t.cost,
        line-y-(tall?74:compact?126:99),tall?16:compact?25:20);
      const [zh,en]=CAPSULES[t.motif];
      const clue=L([`雙人穿搭「${zh}」可觸發特別回憶`,`Match the ${en} set for a secret moment.`]);
      txt(reason?L(reason):clue,line-y-(tall?41:compact?73:58),tall?15:compact?23:18,reason?'#ffbcbd':mist);
      const half=(inner-10)/2, size=tall?16:compact?25:20;
      p.button(left,line,half,high,L(['我的穿搭','My outfit']),()=>end('hero'),{kind:'dark',size});
      p.button(left+half+10,line,half,high,L(['她的穿搭','Her outfit']),()=>end('lead'),{kind:'dark',size});
      p.button(left,bot-high,inner*.33,high,L(['返回','Back']),()=>end('back'),{size});
      p.button(left+inner*.33+8,bot-high,inner*.67-8,high,L(['一起出發','Let’s go']),()=>end('go'),{kind:'primary',disabled:!!reason,size});
    });
    if (!receipt) panel.view.focus(panel.controlBoxes[stops.indexOf(key)].name);
  });
}

export async function goOut(game,id) {
  const {state:s, world}=game;
  let key=stops.find(k=>!passport(s,id)[k] && !obstacle(s,id,k)) || 'lanterns';
  for (;;) {
    const trip=trips[key];
    await world.setScene(key,trip.light);
    const answer=await choose(game,id,key);
    if(answer==='back') return;
    if(stops.includes(answer)){key=answer;continue;}
    if(answer==='lead'||answer==='hero'){
      await openWardrobe(game,answer==='lead'?id:'hero',{invited:true,tab:'acc'});
      await world.hideActor();
      continue;
    }
    if(answer==='go') break;
  }
  const score=key==='lanterns'?await (await import('./scoop.mjs')).scoop(game):0;
  const {script}=outingStory(s,id,key,score);
  let choice;
  const {completed}=await playScript(game,script,{girl:id,occasion:'date',exitLabel:game.L(['返回','Back']),onPick:i=>{choice=i;}});
  if(!completed)return;
  const day=s.day, receipt=finishTrip(s,id,key,choice,score);
  if(!receipt)return;
  game.save();
  game.audio.play('good');
  const action=await choose(game,id,key,receipt);
  if(action==='photo'){
    const {openSouvenir}=await import('./souvenir.mjs');
    await openSouvenir(game,id,{scene:key,light:trips[key].light,day,occasion:'date'});
  }
}
