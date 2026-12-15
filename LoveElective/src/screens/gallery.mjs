import { HEROINE_IDS, HEROINES } from '../data/cast.mjs';
import { highlights } from '../data/highlights.mjs';
import { loadJournalArt, paintPhoneSky } from '../art/campus-art.mjs';
import { SERIF } from '../engine/ui.mjs';
import { conditions, filmId } from '../cinema.mjs';
import { replayMemoryScene } from './memory-replay.mjs';

const gold='#f8d99c',paper='#fff3df',muted='#c3cde6';
const wrap=(i,n)=> (i+n)%n;

function picture(g,art,index,x,y,w,h,open) {
  if(!art)return;
  const fw=art.naturalWidth/2, fh=art.naturalHeight/4;
  const scale=Math.max(w/(fw-12),h/(fh-12));
  g.save();
  g.beginPath();
  g.roundRect(x,y,w,h,10);
  g.clip();
  g.drawImage(art,(index%2+.5)*fw-w/scale/2, (Math.floor(index/2)+.5)*fh-h/scale/2,
    w/scale,h/scale,x,y,w,h);
  const fade=g.createLinearGradient(x,y,x,y+h);
  fade.addColorStop(0,open?'#0a102411':'#101a30be');
  fade.addColorStop(.48,open?'#08102500':'#111a30da');
  fade.addColorStop(1,'#090f22fe');
  g.fillStyle=fade;
  g.fillRect(x,y,w,h);
  g.restore();
}

function contactSheet(game,id,art) {
  const {ui,L,memoryScenes:book,stage}=game;
  const films=highlights[id];
  const count=films.filter((_,i)=>book.contains(filmId(id,i))).length;
  return new Promise(resolve=>{
    const panel=ui.panel({title:L(['光影集','Films']),modal:true,res:1.5,layout:({w,h})=>({x:0,y:0,w,h})});
    const end=v=>{panel.close();resolve(v);};
    panel.dismiss=()=>end('back');
    panel.paint(p=>{
      const {w,h}=panel, tall=stage.layout.portrait;
      const short=!tall && stage.canvasElement.clientHeight<514;
      const g=p.g, margin=tall?14:short?35:61;
      g.fillStyle='#0c142a';
      g.fillRect(0,0,w,h);
      paintPhoneSky(g);
      g.fillStyle='#09102dba';
      g.fillRect(0,0,w,h);
      const line=(t,x,y,size,color,limit,more={})=>{
        p.text(t,x,y,{size:Math.min(size,Math.floor(size*limit/Math.max(1,p.measure(t,size,700)))),
          color,weight:700,...more});
      };
      line(L(['拾光  /  光影集','MEMORY  /  FILMS']),margin,tall?16:26,tall?14:22,gold,w*.48);
      const n=HEROINE_IDS.indexOf(id);
      const top=tall?51:short?61:68, btn=tall?50:short?96:60;
      const opts={size:tall?18:short?34:24,kind:'dark'};
      p.button(margin,top,btn,btn,'‹',()=>end(-1),{...opts,accessibleName:L(['上一位','Previous senior'])});
      p.button(w-margin-btn,top,btn,btn,'›',()=>end(1),{...opts,accessibleName:L(['下一位','Next senior'])});
      line(L(HEROINES[id].name)+'    '+count+' / 8',w/2,top+btn*.17,tall?23:short?40:32,paper,w-2*(btn+margin+8),{family:SERIF,align:'center'});
      const gap=tall?9:16, cols=tall?2:4;
      const bw=(w-margin*2-(cols-1)*gap)/cols, start=top+btn+gap*1.3;
      const foot=h-btn-(tall?13:20), rows=8/cols;
      const rh=(foot-gap-start-gap*(rows-1))/rows;
      films.forEach((entry,i)=>{
        const x=margin+(i%cols)*(bw+gap), y=start+Math.floor(i/cols)*(rh+gap);
        const key=filmId(id,i), open=book.contains(key), label=L(open?entry.title:conditions[i]);
        p.card(x,y,bw,rh,{r:12,fill:'#15253d',stroke:open?'#f1c982':'#51627e'});
        picture(g,art,i,x+2,y+2,bw-4,rh-4,open);
        p.card(x+9,y+8,tall?34:50,tall?22:32,{r:7,fill:'#09152dd0',stroke:'#b0b7c455'});
        line((open?'▶ ':'')+'0'+(i+1),x+(tall?26:34),y+10,tall?12:18,open?gold:muted,btn*.72,{align:'center'});
        line(label,x+bw/2,y+rh-(tall?31:short?50:42),tall?16:short?28:22,open?paper:muted,bw-16,{align:'center'});
        if(open)p.hit(x,y,bw,rh,()=>end(key),{label:L(['重溫','Replay'])+' · '+label});
      });
      if(book.contains('future-'+id)){
        p.button(margin,foot,tall?178:short?362:278,btn,L(['番外 · 戀人日常','Encore · Our diary']),()=>end('encore'),
          {...opts,kind:'primary',size:tall?16:short?27:22});
      }else line('0'+(n+1)+' / 07     '+L(['回放不影響學期','Replay keeps your save']),margin,foot+btn*.31,
        tall?14:short?23:18,muted,w*.55);
      p.button(w-margin-(tall?126:224),foot,tall?126:224,btn,L(['收起相簿','Close films']),()=>end('back'),opts);
    });
  });
}

export async function gallery(game,initial) {
  if(initial && !game.memoryScenes.collect(game.state))game.toast(game.L(['相簿儲存失敗','Album unavailable']),'bad');
  let index=Math.max(0,HEROINE_IDS.indexOf(initial));
  const track=initial?'heart-'+initial:'campus';
  for(;;) {
    const id=HEROINE_IDS[index];
    const art=await loadJournalArt('film-'+id);
    const result=await contactSheet(game,id,art);
    if(result==='back')break;
    if(typeof result==='number')index=wrap(index+result,HEROINE_IDS.length);
    else if(result==='encore'){
      const { partners } = await import('./partners.mjs');
      await partners(game,id,true);
      game.audio.setMusic(track);
    }else {
      await replayMemoryScene(game,result);
      game.audio.setMusic(track);
    }
  }
}
