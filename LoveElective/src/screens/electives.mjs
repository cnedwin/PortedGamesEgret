import { SERIF } from '../engine/ui.mjs';
import { cameo, pearl, champagne, mist } from '../art/journal.mjs';
import { loadCampusScene } from '../art/campus-art.mjs';
import { paintProfile } from '../art/character-art.mjs';
import { ellipse, rrect, star } from '../art/draw.mjs';
import { HEROINES, STATS } from '../data/cast.mjs';
import { SLOTS_OF_DAY } from '../data/places.mjs';
import { COURSES, reels, briefs, filters, coffees, flavours, patterns, constellations } from '../data/electives.mjs';
import { attend, beatX, courseIds, enroll, evaluate, examples, frames, lessonStatus,
  melodies, predictions, project, recipes, relayX, rules, section, TUITION } from '../electives.mjs';
import { advance, applyEffect } from '../sim.mjs';

const ink = '#18233f', mint = '#9be6d5';
const names = {
  now: ['正課 · 好感再 +1','In session · +1 bond'],
  makeup: ['補課','Make-up'],
  tomorrow: ['明日再來','Next class tomorrow'],
  tired: ['請先休息','Rest first'],
  finished: ['翻閱共同作品','View our project'],
  over: ['學期已結束','Term ended'],
};
const caption = (p,text,x,y,size,color=pearl,align='left',family) =>
  p.text(text,x,y,{size,color,weight:700,align,family});
const sizes = game => {
  const tall=game.stage.layout.portrait, short=!tall && game.stage.canvasElement.clientHeight<510;
  return {tall,short,size:tall?16:short?25:20,head:tall?24:short?34:32,high:tall?54:short?104:68};
};

function openPanel(game,title) {
  return game.ui.panel({title,modal:true,res:1.5,layout:({w,h})=>({x:0,y:0,w,h})});
}

// The first screen is a plan. No seat is taken until both classes are confirmed.
function timetable(game) {
  const {state:s,L}=game;
  const title=L(['我的課表','Timetable']);
  const panel=openPanel(game,title), picked=[];
  return new Promise(resolve=>{
    const close=id=>{panel.close();resolve(id);};
    panel.dismiss=()=>close();
    function toggle(id) {
      if(picked.includes(id))picked.splice(picked.indexOf(id),1);
      else if(picked.length<2)picked.push(id);
      panel.paint(draw);
    }
    function submit(){
      if(!enroll(s,picked))return;
      game.save();
      game.audio.play('good');
      panel.paint(draw);
    }
    function draw(p){
      const {tall,short,size,head,high}=sizes(game);
      const {w,h}=panel,{g}=p;
      const enrolled=!!s.electives;
      const width=tall?w-18:short?1180:1060;
      const height=tall?Math.min(840,h-16):short?700:657;
      const x=(w-width)/2,y=(h-height)/2,pad=tall?14:short?20:27;
      const left=x+pad,inner=width-2*pad,bottom=y+height-pad;
      p.sheet(x,y,width,height,{dark:true});
      const top=y+pad;
      const main=enrolled?title:L(['這學期，和誰同桌？','Who’s at your desk?']);
      caption(p,main,left,top+2,head,pearl,'left',SERIF);
      caption(p,enrolled?'DAY '+s.day+'  ·  '+L(SLOTS_OF_DAY[s.slot].name):picked.length+' / 2',
        left+inner,top+(tall?6:8),size,champagne,'right');
      const dy=tall?39:53;
      const tip=enrolled?
        L(['每科每天一堂，可補課。三堂完成共同作品。','One per subject per day. Three make a joint project.']):
        L(['任選兩門，每門三堂。送出後不能改選。','Pick two classes, three lessons each. Choices are final.']);
      p.text(tip,left,top+dy,{size,color:mist,maxW:inner,lineH:size+4});

      if(!enrolled){
        const y0=top+(tall?89:short?91:102);
        const bottomY=bottom-high, rows=tall?7:4,gap=tall?5:short?7:10;
        const bh=(bottomY-y0-rows*gap)/rows;
        const bw=tall?inner:(inner-12)/2;
        courseIds.forEach((id,i)=>{
          const taken=picked.includes(id), locked=!taken&&picked.length===2;
          const rec=COURSES[id], girl=HEROINES[id];
          const slot=section({electives:picked.map(id=>({id}))},id);
          const by=y0+Math.floor(i/(tall?1:2))*(bh+gap),bx=tall?left:left+(i%2)*(bw+12);
          const r=Math.min(bh*.37,tall?29:39);
          const tx=bx+2*r+(tall?22:36),cy=by+bh/2;
          p.card(bx,by,bw,bh,{fill:taken?'#fae2bd':'#0d193bba',stroke:taken?'#fff4cc':'#a9b9df66',r:12});
          cameo(g,id,bx+r+(tall?10:16),cy,r,girl.color,taken);
          caption(p,L(rec.name),tx,cy-size-4,size+(tall?1:3),taken?ink:pearl);
          caption(p,L(girl.name)+'  ·  '+L(SLOTS_OF_DAY[slot].name),tx,cy+4,size,taken?'#754445':mist);
          const pin=bx+bw-(tall?24:37);
          g.fillStyle=taken?'#913c59':girl.color+'45';
          g.fill(ellipse(pin,cy,tall?14:22,tall?14:22));
          caption(p,taken?String(picked.indexOf(id)+1):locked?'·':'+',pin,cy-size*.58,size+1,pearl,'center');
          p.hit(bx,by,bw,bh,()=>toggle(id),{label:L(rec.name),selected:taken,disabled:locked});
        });
        if(!tall){
          const bx=left+bw+12, by=y0+(bh+gap)*3;
          for(let k=0;k<3;k++){
            const xx=bx+29+k*19,yy=by+bh/2;
            g.fillStyle=champagne;g.fill(star(xx,yy,k===1?12:7,3,4));
          }
          caption(p,L(['同時段的第二門會自動順延','Clashes move to the next slot']),bx+88,by+bh/2-size*.64,size,champagne);
        }
        const back=Math.round(inner*.29);
        p.button(left,bottomY,back,high,L(['返回','Back']),()=>close(),{kind:'dark',size});
        p.button(left+back+10,bottomY,inner-back-10,high,L(['確認這兩門','Confirm both']),submit,
          {kind:'primary',size,disabled:picked.length!==2 || s.finale});
        return;
      }

      const y0=top+(tall?89:101),gap=tall?10:17;
      const bh=tall?(bottom-high-y0-2*gap)/2:bottom-high-y0-gap,bw=tall?inner:(inner-gap)/2;
      s.electives.forEach(({id,log},i)=>{
        const rec=COURSES[id],girl=HEROINES[id],done=project(s,id),status=lessonStatus(s,id);
        const bx=left+(tall?0:i*(bw+gap)),by=y0+(tall?i*(bh+gap):0);
        g.save();g.clip(rrect(bx,by,bw,bh,14));
        g.fillStyle=girl.color;g.fillRect(bx,by,bw,bh);
        paintProfile(g,id,bx+bw*.84,by+6,tall?bh*1.23:bh);
        const fade=g.createLinearGradient(bx,by,bx+bw,by);
        fade.addColorStop(0,'#121730ff');fade.addColorStop(.53,'#121730dd');fade.addColorStop(.86,'#12173013');
        g.fillStyle=fade;g.fillRect(bx,by,bw,bh);
        g.restore();
        const xx=bx+(tall?13:21),yy=by+(tall?14:26);
        caption(p,L(SLOTS_OF_DAY[section(s,id)].name)+'   ·   '+log.length+'/3',xx,yy,size,champagne);
        caption(p,L(rec.name),xx,yy+(tall?27:46),tall?21:head,pearl,'left',SERIF);
        caption(p,L(girl.name),xx,yy+(tall?59:93),size,mist);
        const piece=L(done?done.title:rec.lessons[log.length].name);
        caption(p,piece,xx,yy+(tall?90:161),size,pearl);
        const bh1=tall?51:high,by1=by+bh-bh1-(tall?12:22);
        p.button(xx,by1,bw-2*(xx-bx),bh1,L(names[status]),()=>close(id),
          {size,kind:status==='now'?'primary':'dark',disabled:!['now','makeup','finished'].includes(status),
            accessibleName:L(rec.name)+' · '+L(names[status])});
      });
      const back=tall?98:204;
      const info=L(['每堂 1 時段 · 體力 −'+TUITION,'1 slot · −'+TUITION+' energy']);
      caption(p,info,left,bottom-high*.5-size*.60,size,champagne);
      p.button(left+inner-back,bottom-high,back,high,L(['返回','Back']),()=>close(),{kind:'dark',size});
    }
    panel.paint(draw);
  });
}

function assignment(id,i,L) {
  switch (id) {
    case 'qingge': return L(briefs[i]);
    case 'linxia': return L(['光點進入薄荷色區域就交棒，連續交棒三次。','Pass the baton in the mint zone. Make three handoffs.']);
    case 'wanqing': return L(['移動鏡頭並調整焦距，讓臉框吻合金色虛線。','Pan and zoom until the face frame fits the gold guide.']);
    case 'xinglan': return L(['光點到音符時按對應琴鍵。漏拍可以等下一輪。','Play the lit note at the dot. Missed it? Wait for the next loop.']);
    case 'zhiwei': return L(['選出必要條件，讓預測結果符合標記。多項需同時成立。','Pick required features to match the labels. All must hold.']);
    case 'tangmi': return L(coffees[i]);
    case 'bailu': return L(patterns[i]);
  }
}

function dots(g,x,y,w,h){
  for(let i=1;i<=75;i++){
    const xx=x+w*Math.abs(Math.sin(i*3.71)*8423.2%1);
    const yy=y+h*Math.abs(Math.cos(7.7*i)*2309.4%1);
    g.fillStyle=i%4?'#feeee78a':'#fffcd8';
    g.fill(ellipse(xx,yy,i%11?1:2,i%11?1:2));
  }
}

function photograph(g,art,x,y,w,h,offset=.5) {
  if(!art)return;
  const scale=Math.max(w/art.naturalWidth,h/art.naturalHeight);
  const sw=w/scale,sh=h/scale;
  g.drawImage(art,(art.naturalWidth-sw)*offset,(art.naturalHeight-sh)*.5,sw,sh,x,y,w,h);
}

function film(p,L,i,v,{x,y,w,h,size,art}){
  const {g}=p,dx=w/3;
  for(let j=0;j<3;j++){
    const a=x+j*dx,t=v[j],cx=a+dx/2;
    g.save();
    g.clip(rrect(a+4,y+15,dx-8,h-30,5));
    const sky=g.createLinearGradient(0,y,0,y+h);
    sky.addColorStop(0,'#2d4777');sky.addColorStop(1,['#d48070','#637bab','#e4b68b'][i]);
    g.fillStyle=sky;g.fillRect(a,y,dx,h);
    photograph(g,art,a,y,dx,h,.2+.25*j);
    g.fillStyle=t===undefined?'#161d3fc9':'#141b3033';
    g.fillRect(a,y,dx,h);
    if(t===undefined) {
      g.globalAlpha=.44;
      paintProfile(g,j===0?'hero':'qingge',cx,y+22,Math.min(h*1.84,dx*2.16));
      g.globalAlpha=1;
      g.fillStyle='#131f3ddf';g.fill(ellipse(cx,y+h*.5,size*1.51,size*1.48));
    }
    if(i===1) {
      g.strokeStyle='#d6efff88';g.lineWidth=1;
      for(let k=0;k<20;k++){
        const px=a+dx*(k*.718%1),py=y+h*(k*.419%1);
        g.beginPath();g.moveTo(px,py);g.lineTo(px-4,py+15);g.stroke();
      }
    }else dots(g,a,y,dx,h);
    if(t!==undefined) {
      paintProfile(g,['qingge','hero','qingge'][t],cx,y+23,Math.min(h*1.8,dx*2.6));
      g.fillStyle='#111833da';g.fillRect(a,y+h-2*size-18,dx,2*size+8);
    }
    g.restore();
    caption(p,t===undefined?'0'+(j+1):L(reels[i][t]),cx,
      t===undefined?y+h/2-size*.6:y+h-size*1.6-16,size,t===undefined?mist:pearl,'center');
    g.fillStyle='#efe1b7';
    for(let k=8;k<dx-7;k+=14)for(const yy of [y+5,y+h-10])g.fillRect(a+k,yy,7,5);
  }
}

function lens(p,L,v,i,{x,y,w,h,size}){
  const {g}=p;
  const zoom = n => Math.min(h,w)*(.12+.078*n);
  const cx = n => x+w*(.3+n*.2), cy=y+h*.41;
  const r=zoom(v[1]),target=zoom(frames[i][1]),tx=cx(frames[i][0]);
  g.save();g.clip(rrect(x,y,w,h,12));
  const sky=g.createLinearGradient(x,y,x+w,y+h);
  sky.addColorStop(0,'#e39c88');sky.addColorStop(.7,'#fde1bb');sky.addColorStop(1,'#7ca894');
  g.fillStyle=sky;g.fillRect(x,y,w,h);
  for(let k=0;k<15;k++){
    g.fillStyle='#fff9d74a';g.fill(ellipse(x+w*(k*.783%1),y+h*(k*.61%1),9+k,9+k));
  }
  paintProfile(g,'wanqing',cx(v[0]),cy-r*1.56,r*7.7);
  g.lineWidth=1;g.strokeStyle='#fff7ea80';
  for(let k=1;k<=2;k++){g.strokeRect(x-1,y-1,k*w/3+1,h+2);g.strokeRect(x-1,y-1,w+2,k*h/3+1);}
  g.lineWidth=3;g.strokeStyle=ink;g.strokeRect(cx(v[0])-r,cy-r,2*r,2*r);
  g.setLineDash([7,4]);g.strokeStyle='#ffda70';g.strokeRect(tx-target,cy-target,2*target,2*target);
  g.restore();
  const match=v.every((n,j)=>n===frames[i][j]);
  p.card(x+9,y+h-size*2-9,w-18,size*2,{r:9,fill:'#15223bec'});
  const range=['35 mm','50 mm','85 mm'][v[1]];
  caption(p,range+'   ·   '+(match?L(['已對焦','In focus']):L(['調整構圖','Reframe'])),x+w/2,y+h-size*1.60-9,size,match?mint:pearl,'center');
}

function predict(p,L,i,mask,{x,y,w,h,size}){
  const rows=examples[i], expected=predictions(i,rules[i]), tags=predictions(i,mask);
  const dy=(h-12)/5;
  for(const [k,str] of [...filters,[ '標記','Label' ],['預測','Test']].entries()){
    const cx=x+w*(k+.5)/5;
    caption(p,L(str),cx,y+6+dy*.5-size*.58,size,k<3?mist:champagne,'center');
    rows.forEach((row,j)=>{
      const on=k<3?row&(4>>k):k===3?expected[j]:tags[j];
      const cy=y+6+dy*(j+1.5);
      if(k===0&&j%2===0){p.g.fillStyle='#fff9eb10';p.g.fillRect(x,cy-dy/2,w,dy);}
      const hue=k===4?expected[j]===tags[j]?mint:'#ffa98f':on?pearl:'#c5bbd8';
      caption(p,on?'✓':'–',cx,cy-size*.68,size+4,hue,'center');
    });
  }
}

function latte(p,L,v,i,{x,y,w,h,size}){
  const {g}=p;
  const parts=recipes[i].reduce((a,b)=>a+b), bowls=v.reduce((a,b)=>a+b);
  const width=Math.min(w*.38,h*.83),height=h*.72;
  const left=x+w*.25-width*.5, bottom=y+h*.88;
  const cup=rrect(left,bottom-height,width,height,17);
  g.save();
  g.strokeStyle=champagne;g.lineWidth=3;g.stroke(cup);g.clip(cup);
  const colors=['#b26743','#fff0cc','#edad57'];
  let top=bottom;
  v.forEach((n,k)=>{
    const dh=height*n/parts;
    g.fillStyle=colors[k];g.fillRect(left,top-dh,width,dh);top-=dh;
    g.fillStyle='#fff1c338';g.fillRect(left+width*.14,bottom-height,width*.07,height);
  });
  for(let k=1;k<parts;k++){g.fillStyle='#fff4dc';g.fillRect(left,bottom-height*k/parts,width*.19,2);}
  g.restore();
  g.fillStyle=ink;g.fill(ellipse(x+w*.25,y+h*.52,size*1.7,size*1.42));
  caption(p,bowls+' / '+parts,x+w*.25,y+h*.52-size*.64,size,pearl,'center');
  v.forEach((n,k)=>{
    const yy=y+h*(.2+.25*k);
    g.fillStyle=colors[k];g.fill(ellipse(x+w*.54,yy+size*.56,size*.39,size*.39));
    caption(p,L(flavours[k]),x+w*.6,yy,size);
    caption(p,String(n),x+w*.91,yy,size,champagne,'right');
  });
}

const stars = [
  [[.11,.29],[.22,.41],[.32,.44],[.44,.56],[.51,.78],[.78,.71],[.85,.44]],
  [[.18,.28],[.47,.85],[.83,.37]],
  [[.15,.25],[.31,.72],[.49,.34],[.67,.72],[.83,.28]],
];
function chart(p,i,selected,{x,y,w,h}){
  const {g}=p;
  dots(g,x+4,y+4,w-8,h-8);
  const path=new Path2D();
  const line=k=>{
    const list=stars[k];
    list.forEach(([a,b],j)=>j?path.lineTo(x+a*w,y+b*h):path.moveTo(x+a*w,y+b*h));
    if(k===0)path.lineTo(x+list[3][0]*w,y+list[3][1]*h);
    if(k===1)path.closePath();
  };
  if(selected>=0){
    line(selected);
    g.strokeStyle=selected===i?mint:'#efa1ab';g.lineWidth=2;g.stroke(path);
  }
  for(const [a,b] of stars[i]){
    const cx=x+a*w,cy=y+b*h;
    g.fillStyle='#8ab8fd44';g.fill(ellipse(cx,cy,11,11));
    g.fillStyle=pearl;g.fill(star(cx,cy,10,3.7,4));
  }
}

function tempo(p,L,id,i,v,{x,y,w,h,size}){
  const {g}=p,run=id==='linxia', total=run?3:4;
  const a=x+16,b=y+h*.48,d=w-32;
  if(run){
    for(let k=0;k<4;k++){
      g.fillStyle='#884353';g.fillRect(a,b-33+k*17,d,15);
    }
    g.fillStyle='#78dcc094';g.fillRect(a+d*.33,b-42,d*.34,84);
    caption(p,L(['交棒區','Pass zone']),a+d/2,b-size*1.4-45,size,mint,'center');
  }else{
    const dy=Math.min(49,h*.147);
    for(let k=-2;k<=2;k++){g.fillStyle='#b4bde550';g.fillRect(a,b+k*dy/2,d,1);}
    melodies[i].forEach((note,j)=>{
      const xx=a+(j+.5)*d/4,yy=b+(note?-1:1)*dy*.5;
      const hot=j===v.length;
      g.fillStyle=hot?champagne:mist;
      g.fill(ellipse(xx,yy,size*.81,size*.77));
      caption(p,note?'B':'A',xx,yy-size*.63,size,ink,'center');
      if(hot){g.lineWidth=2;g.strokeStyle=champagne;g.stroke(ellipse(xx,yy,size,size));}
    });
  }
  for(let j=0;j<total;j++){
    const xx=a+d*.5+(j-(total-1)/2)*size*1.73,yy=y+h*.85;
    const hit=run?Math.abs(v[j]-.5)<=.17:v[j]?.key===melodies[i][j]&&Math.abs(v[j].x*4-j-.5)<.36;
    g.fillStyle=j<v.length?hit?mint:'#ffac9e':'#465578';
    g.fill(ellipse(xx,yy,size*.69,size*.69));
    caption(p,j>=v.length?String(j+1):hit?'✓':'×',xx,yy-size*.58,size-1,ink,'center');
  }
  return {x:a,y:b,w:d,high:(run?93:Math.max(92,h*.35))};
}

// Only the timing needle is animated. The engine retains the board and all
// semantic controls between taps, including an orientation change.
function exercise(game,id,i,art) {
  const {L,stage,audio}=game, rec=COURSES[id], part=rec.lessons[i];
  const panel=openPanel(game,L(part.name)), timed=id==='linxia'||id==='xinglan';
  const marker=timed?stage.pic(panel.node):null;
  if(marker){
    const strip=stage.canvas(20,104,2,g=>{
      g.fillStyle='#fff4c3';g.fillRect(8,9,4,88);
      g.fill(star(10,9,9,4.8,4));
      g.fill(star(10,96,8,4.2,4));
    });
    marker.show(strip,strip.res);
    marker.node.anchorOffsetX=10;marker.node.anchorOffsetY=52;
    marker.node.touchEnabled=false;
  }
  let t=0,track,v,ready=false;
  const now=()=>id==='linxia'?relayX(i,t):beatX(i,t);
  function reset(){
    v=id==='wanqing'?[1,1]:id==='zhiwei'?0:id==='tangmi'?[0,0,0]:id==='bailu'?-1:[];
    t=0;
  }
  function move(){
    if(!marker||!track)return;
    const node=marker.node;
    node.visible=!ready;node.x=track.x+track.w*now();node.y=track.y;node.scaleY=track.high/104;
  }
  const stop=marker?stage.onTick(dt=>{t+=dt;move();}):null;
  reset();
  return new Promise(resolve=>{
    function close(result){
      if(panel.closed)return;
      stop?.();marker?.destroy();
      panel.close();resolve(result);
    }
    panel.dismiss=()=>close();
    function action(k){
      if(id==='qingge')v.push(k);
      if(id==='linxia')v.push(now());
      if(id==='wanqing') {
        if(k===1)v[1]=(v[1]+1)%3;
        else v[0]=Math.max(0,Math.min(2,v[0]+k-1));
      }
      if(id==='xinglan') {v.push({key:k,x:now()});audio.play(k?'tap':'page');}
      if(id==='zhiwei')v^=4>>k;
      if(id==='tangmi')v[k]++;
      if(id==='bailu')v=k;
      panel.paint(draw);
    }
    function draw(p){
      const {tall,short,size,head,high}=sizes(game);
      const {w,h}=panel;
      const width=tall?w-18:short?821:670;
      const height=tall?Math.min(615,Math.max(483,h*.695)):short?700:614;
      const x=tall?9:w-width-28,y=tall?h-height-10:(h-height)/2,pad=tall?16:short?21:26;
      const xx=x+pad,yy=y+pad,inner=width-2*pad;
      const footer=y+height-pad-high;
      const controlY=footer-high-12;
      if(tall) {
        // On a compact display the normal dialogue framing would leave only
        // her fringe above the exercise. Give her a dedicated portrait band.
        const {g}=p;
        g.save();
        g.fillStyle=ink;g.fillRect(0,0,w,h);
        photograph(g,art,0,0,w,h);
        const wash=g.createLinearGradient(0,0,0,y+8);
        wash.addColorStop(0,'#101d390d');wash.addColorStop(.65,'#121d350a');wash.addColorStop(1,'#1116349c');
        g.fillStyle=wash;g.fillRect(0,0,w,h);
        paintProfile(g,id,w/2,4,(y-4)*1.86);
        g.restore();
      }
      p.sheet(x,y,width,height,{dark:true});
      caption(p,L(part.name),xx,yy+1,head,pearl,'left',SERIF);
      caption(p,(i+1)+' / 3',xx+inner,yy+(tall?5:8),size,champagne,'right');
      const label=L(HEROINES[id].name)+' · '+L(rec.name);
      caption(p,label,xx,yy+(tall?37:46),size,champagne);
      const textY=yy+(tall?73:88);
      p.text(assignment(id,i,L),xx,textY,{size,color:pearl,maxW:inner,lineH:size+6});
      const top=textY+(size+6)*(tall?3:2)+10;
      const area={x:xx,y:top,w:inner,h:controlY-top-13,size,art};
      p.card(xx,top,inner,area.h,{fill:'#0a1531',stroke:'#8390bb',r:12});
      if(art && !['wanqing','qingge'].includes(id)){
        const {g}=p;
        g.save();g.clip(rrect(xx,top,inner,area.h,12));
        g.globalAlpha=id==='zhiwei' ? .14 : id==='bailu' ? .29 : .23;
        photograph(g,art,xx,top,inner,area.h);
        g.restore();
      }
      let items;
      const disabled=[],selected=[];
      switch(id){
        case 'qingge':
          ready=v.length===3;
          film(p,L,i,v,area);
          items=reels[i];disabled.push(...v);
          break;
        case 'linxia':
        case 'xinglan':
          ready=v.length===(id==='linxia'?3:4);
          track=tempo(p,L,id,i,v,area);
          move();
          items=id==='linxia'?[['交棒','Pass']]:[['琴鍵 A','Play A'],['琴鍵 B','Play B']];
          if(ready)disabled.push(0,1);
          break;
        case 'wanqing':
          ready=true;
          lens(p,L,v,i,area);
          items=[['向左','Left'],['換鏡頭','Zoom'],['向右','Right']];
          if(v[0]===0)disabled.push(0);
          if(v[0]===2)disabled.push(2);
          break;
        case 'zhiwei':
          ready=!!v;
          predict(p,L,i,v,area);
          items=filters;
          items.forEach((_,k)=>{if(v&(4>>k))selected.push(k);});
          break;
        case 'tangmi':
          ready=v.reduce((a,b)=>a+b)===recipes[i].reduce((a,b)=>a+b);
          latte(p,L,v,i,area);
          items=flavours;if(ready)disabled.push(0,1,2);
          break;
        case 'bailu':
          ready=v>=0;
          chart(p,i,v,area);
          items=constellations;selected.push(v);
          break;
      }
      const gap=tall?7:12,bw=(inner-gap*(items.length-1))/items.length;
      items.forEach((item,k)=>p.button(xx+k*(bw+gap),controlY,bw,high,L(item),()=>action(k),
        {size,kind:selected.includes(k)?'primary':'plain',disabled:disabled.includes(k),
          ...(id==='bailu'||id==='zhiwei'?{selected:selected.includes(k)}:{})}));
      const back=inner*.232;
      p.button(xx,footer,back,high,L(['返回','Back']),()=>close(),{size,kind:'dark'});
      p.button(xx+back+gap,footer,back,high,L(['重試','Reset']),()=>{reset();panel.paint(draw);},{size,kind:'dark'});
      const finish=id==='wanqing'?L(['拍下照片','Take photo']):L(['交作業','Hand in']);
      p.button(xx+2*(back+gap),footer,inner-2*(back+gap),high,finish,
        ()=>close(evaluate(id,i,v)),{size,kind:'primary',disabled:!ready});
    }
    panel.paint(draw);
  });
}

function dialogue(game,id,i,score,receipt=null,review=false) {
  const {L,state:s}=game;
  const rec=COURSES[id],girl=HEROINES[id],book=s.electives.find(row=>row.id===id);
  const panel=openPanel(game,L(girl.name));
  return new Promise(resolve=>{
    const close=answer=>{panel.close();resolve(answer);};
    panel.dismiss=()=>close();
    function draw(p){
      const lesson=rec.lessons[i];
      const {tall,short,size,high,head}=sizes(game);
      const {w,h}=panel;
      const finished=!!receipt?.project||review;
      const width=tall?w-18:short?800:629;
      const height=review?(tall?423:short?622:515):receipt?(tall?295:short?451:352):tall?345:short?511:414;
      const x=tall?9:w-width-32,y=tall?h-height-12:(h-height)/2;
      const pad=tall?17:short?24:28;
      const xx=x+pad,inner=width-2*pad,bottom=y+height-pad,yy=y+pad;
      p.sheet(x,y,width,height,{dark:true});
      if(review){
        const item=project(s,id),line=book.log[i];
        caption(p,L(item.title),xx,yy,head,pearl,'left',SERIF);
        caption(p,L(['共同作品','Portfolio'])+'   ·   '+L(girl.name)+'    ★ '+item.stars+'/9',
          xx,yy+(tall?36:52),size,champagne);
        const mid=yy+(tall?73:102);
        const bw=(inner-16)/3;
        book.log.forEach((log,k)=>p.button(xx+(bw+8)*k,mid,bw,high,'DAY '+log.day,()=>{i=k;panel.paint(draw);},
          {kind:i===k?'primary':'dark',selected:i===k,size}));
        const top=mid+high+18;
        caption(p,L(lesson.name),xx,top,size,champagne);
        caption(p,'★'.repeat(line.score)+'☆'.repeat(3-line.score),xx+inner,top,size,champagne,'right');
        const step=tall?47:short?61:58;
        const lineH=size+4;
        [lesson.question,lesson.answers[line.answer],lesson.replies[line.answer]].forEach((text,j)=>{
          p.text((j===1?'› ':'')+L(text),xx,top+size+13+step*j,{size,color:j===1?mint:pearl,lineH,maxW:inner});
        });
        p.button(xx,bottom-high,inner,high,L(['回到課表','Timetable']),close,{kind:'dark',size});
        return;
      }
      caption(p,L(girl.name),xx,yy+2,head,pearl,'left',SERIF);
      caption(p,'★'.repeat(score)+'☆'.repeat(3-score),xx+inner,yy+6,size+3,champagne,'right');
      const line=receipt?lesson.replies[receipt.answer]:lesson.question;
      const textTop=yy+(tall?48:62);
      p.text(L(line),xx,textTop,{size:size+2,color:pearl,maxW:inner,lineH:size+10,weight:600});
      const action=bottom-high;
      if(receipt){
        const gain=L(STATS[receipt.stat])+' +'+receipt.gain+'    ·    '+L(['好感','Bond'])+' +'+receipt.aff;
        caption(p,gain,xx,action-(tall?48:61),size,mint);
        const detail=finished?L(['共同作品','Portfolio'])+' · '+L(receipt.project.title):
          L(['作業進度','Progress'])+'  '+(i+1)+'/3';
        caption(p,detail,xx,action-(tall?85:110),size,champagne);
        p.button(xx,action,inner,high,L(['下課','Leave class']),close,{size,kind:'primary'});
      }else{
        const cost=L(['回答後下課 · 1 時段 · 體力 −'+TUITION,'Answer to finish · 1 slot · −'+TUITION+' energy']);
        caption(p,cost,xx,action-high-(tall?49:57),size,champagne);
        lesson.answers.forEach((answer,j)=>p.button(xx,action+(j-1)*(high+11),inner,high,L(answer),()=>close(j),
          {size,kind:j?'dark':'primary'}));
      }
    }
    panel.paint(draw);
  });
}

export async function openElectives(game) {
  const {world,state:s}=game;
  for(;;){
    await world.hideActor();
    await world.setScene('classroom',SLOTS_OF_DAY[s.slot].light);
    const id=await timetable(game);
    if(!id)return;
    const rec=COURSES[id];
    const index=s.electives.find(row=>row.id===id).log.length;
    await world.setScene(rec.scene,id==='bailu'?'night':SLOTS_OF_DAY[s.slot].light);
    await world.showActor(game.spec(id,'smile'),{x:253,enter:false});
    if(index===3) {
      await dialogue(game,id,0,0,null,true);
      continue;
    }
    const art=await loadCampusScene(rec.scene,world.light);
    const score=await exercise(game,id,index,art?.painting);
    if(score===undefined)continue;
    const answer=await dialogue(game,id,index,score);
    if(answer===undefined)continue;
    const receipt=attend(s,id,index,score,answer,{applyEffect,advance});
    if(!receipt)continue;
    game.save();
    game.audio.play(receipt.project?'heart':'good');
    await dialogue(game,id,index,score,receipt);
    await world.hideActor();
    return;
  }
}
