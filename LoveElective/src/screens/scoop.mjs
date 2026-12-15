// The tide clock belongs to this stall and never consumes a campus time
// slot. Fish positions are in pond coordinates, so rotating keeps the beat.
import { SERIF } from '../engine/ui.mjs';
import { ellipse, rrect } from '../art/draw.mjs';

const tau = 2 * Math.PI;
const ivory='#fff5d8', foil='#f9cd8d';
const school=['#fc603f','#ffbd42','#ff913f','#ee5248','#ffc855','#f96b49'];
const lanes=[.26,.66,.42,.55,.77,.34];
const drift=[.09,.104,.12,.12,.074,.085];
const origins=[0,2.05,4.23,3.17,3.85,1.18];

export function current(i,t) {
  const phase=origins[i]+(i%2?-1:1)*t*(.45+i*.029);
  const second=[0,.16,Math.PI,.36,.13,4.1][i]+t*.93;
  const dx=.35*Math.cos(phase)*(i%2?-1:1)*(.45+i*.029);
  const dy=drift[i]*Math.cos(second)*.93;
  return { x:.5+.35*Math.sin(phase), y:lanes[i]+drift[i]*Math.sin(second), dx,dy };
}

export function castNet(shoal,x,y,radius) {
  let hit=-1, distance=radius;
  shoal.forEach((fish,i)=>{
    if (fish.caught) return;
    const d=Math.hypot(fish.x-x,fish.y-y);
    if(d<distance){hit=i;distance=d;}
  });
  if (hit>=0) shoal[hit].caught=true;
  return hit;
}

function brush(g, color, width, d) {
  g.strokeStyle=color;g.lineWidth=width;
  g.stroke(typeof d==='string'?new Path2D(d):d);
}

function wash(g, color, path) {
  g.fillStyle=color;g.fill(typeof path==='string'?new Path2D(path):path);
}

function fish(g,i,tail) {
  const hue=school[i];
  g.translate(tail?32:23,21);
  if (tail) {
    const silk=g.createLinearGradient(0,0,-30,0);
    silk.addColorStop(0,hue);silk.addColorStop(.55,hue+'ce');silk.addColorStop(1,'#fff7dc77');
    wash(g,silk,'M0 -3Q-24 -20 -31 -11Q-22 -12 -16 -2Q-21 -3 -25 1Q-13 3 -5 0Q-26 3 -28 17Q-19 9 -13 12Q-1 11 0 2Z');
    brush(g,'#fff0c999',.74,'M-1 0Q-14 -12 -29 -12M-1 1Q-15 4 -24 12M-3 1Q-8 8 -16 10');
    return;
  }
  for (const k of [1,-1]) {
    g.save();g.scale(1,k);
    wash(g,hue+'ce','M9 6Q7 18 -6 19Q0 13 -3 7Z');
    brush(g,'#fff3c7bb',.9,'M7 6Q7 13 -4 18');
    g.restore();
  }
  const scales=g.createLinearGradient(0,-13,0,11);
  scales.addColorStop(0,'#fffced');scales.addColorStop(.65,'#fee8c6');scales.addColorStop(1,'#f19766');
  const body=new Path2D('M-21 -2C-10 -3 -9 -12 5 -11C25 -11 24 10 6 11C-7 11 -12 2 -21 2Z');
  wash(g,scales,body);
  g.save();g.clip(body);
  wash(g,hue,'M-10 -13Q-4 -5 5 -3Q2 7 13 14L25 9L26 -16Z');
  wash(g,hue,ellipse(-14,0,7,6));
  wash(g,i%2?'#e05941':'#ec833a',ellipse(-3,4,3,2));
  brush(g,'#fff9daa8',1,'M-1 -10Q-3 -3 -9 -3M6 -8Q11 0 5 6');
  wash(g,'#ffffffb0',ellipse(11,-3,4,2));
  g.restore();
  for(const y of [-7,7]){
    wash(g,ivory,ellipse(14,y,2.8,2.7));wash(g,'#3c222c',ellipse(14,y,1.85,1.85));
  }
}

function water(g,x,y,w,h,r) {
  g.save();g.translate(x,y);
  const lake=g.createRadialGradient(.49*w,.37*h,15,w/2,h/2,Math.max(w,h)*.67);
  lake.addColorStop(0,'#3b939c');lake.addColorStop(.56,'#1c627d');lake.addColorStop(1,'#142d50');
  const pond=rrect(0,0,w,h,32);
  g.shadowColor='#070f26bd';g.shadowBlur=19;g.shadowOffsetY=12;
  wash(g,lake,pond);g.shadowColor='transparent';
  brush(g,'#6c3b36',17,pond);brush(g,'#b67751',11,pond);brush(g,'#efc383',2,pond);
  brush(g,'#ffdd9d80',1.2,rrect(8,8,w-16,h-16,25));
  g.clip(pond);
  for(let i=1;i<=47;i++){
    const cx=(i*.434%1)*w,cy=(i*.735%1)*h,rx=4+(i%5)*4;
    brush(g,'#cff6f524',1,ellipse(cx,cy,rx,rx*.5));
    if(i%5===0)wash(g,'#ffdfaa93',ellipse(cx+7,cy,2.4,1.1));
  }
  for(const [u,v,a,s] of [[.07,.04,.74,1],[.015,.13,1,.54],[.99,.9,3,1],[.93,.98,-2,.75],[.91,.01,1.9,.6]]){
    g.save();g.translate(u*w,v*h);g.rotate(a);g.scale(s,s);
    const leaf=new Path2D();leaf.arc(0,0,46,.25,tau-.26);leaf.lineTo(0,0);leaf.closePath();
    wash(g,'#28655c',leaf);brush(g,'#b3d097',1.1,leaf);
    for (let a=.45;a<tau-.3;a+=.42)brush(g,'#d5e7a83b',.9,'M0 0L'+Math.cos(a)*42+' '+Math.sin(a)*42);
    g.restore();
  }
  g.setLineDash([6,6]);brush(g,'#f7ebc287',1.8,ellipse(w/2,h/2,r,r));g.setLineDash([]);
  g.restore();
}

function hoop(g, colour) {
  g.translate(54,54);
  brush(g,'#673430',9,'M30 35L78 87');
  brush(g,colour,5,'M30 35L78 87');
  wash(g,'#fff7d169',ellipse(0,0,46,46));
  brush(g,colour,4,ellipse(0,0,47,47));
  brush(g,ivory,1,ellipse(0,0,43,43));
}

/** Three paper nets. Tap any swimming fish or time a cast at the centre. */
export async function scoop(game) {
  const { stage, ui, L }=game;
  const title=L(['燈下撈金魚','Lantern pond']);
  const panel=ui.panel({title,modal:true,res:1.5,layout:({w,h})=>({x:0,y:0,w,h})});
  const art=[];
  function sprite(w,h,draw,ox,oy,parent=panel.node) {
    const pic=stage.pic(parent);art.push(pic);
    const paper=stage.canvas(w,h,2,draw);
    pic.show(paper,paper.res);
    pic.node.anchorOffsetX=ox;pic.node.anchorOffsetY=oy;
    pic.node.touchEnabled=false;
    return pic.node;
  }
  const shoal=school.map((_,i)=>{
    const tail=sprite(36,42,g=>fish(g,i,true),32,21);
    const body=sprite(48,42,g=>fish(g,i,false),23,21);
    return {x:0,y:0,body,tail,caught:false};
  });
  const net=sprite(138,147,g=>hoop(g,foil),54,54);
  net.visible=false;
  return new Promise(resolve=>{
    let box, score=0, left=3, t=0, pulse, done=false;
    function close(){
      if(done)return;
      done=true;stop();
      for(const pic of art)pic.destroy();
      panel.close();resolve(score);
    }
    function aim(x,y) {
      if(done||!left||pulse)return;
      const hit=castNet(shoal,x,y,box.radius);
      left--;
      if(hit>=0)score++;
      pulse={time:t,x:x/box.w,y:y/box.h,hit};
      game.audio.play(hit>=0?'heart':'bad');
      panel.paint(draw);place();
    }
    function place(){
      const {x,y,w,h,scale,radius}=box;
      shoal.forEach((f,i)=>{
        if(f.caught&&pulse?.hit!==i){f.tail.visible=f.body.visible=false;return;}
        const c=current(i,t);
        const progress=f.caught ? Math.min(1,(t-pulse.time)/.55) : 0;
        const a=Math.atan2(c.dy*h,c.dx*w);
        f.x=(f.caught?pulse.x:c.x)*w;f.y=(f.caught?pulse.y:c.y)*h;
        const zoom=scale*(1+Math.sin(t*2.7+i)*.06)*(1+.4*progress);
        for (const [j,n] of [f.body,f.tail].entries()){
          n.x=x+f.x-j*17*Math.cos(a)*zoom;
          n.y=y+f.y-j*17*Math.sin(a)*zoom-progress*39;
          n.rotation=a*180/Math.PI+(j?Math.sin(t*10+i)*16:0);
          n.scaleX=n.scaleY=zoom;
          n.alpha=1-progress**3;
        }
      });
      if(pulse){
        net.visible=true;
        const k=Math.min(1,(t-pulse.time)/.55);
        net.x=x+pulse.x*w;net.y=y+pulse.y*h-(pulse.hit>=0?39:9)*k;
        net.scaleX=net.scaleY=radius/47*(.85+.22*Math.sin(Math.PI*k));
        net.alpha=1-k**3;
      } else net.visible=false;
    }

    function draw(p){
      const {g}=p,{w,h}=panel,portrait=stage.layout.portrait;
      const compact=!portrait && stage.canvasElement.clientHeight<510;
      const width=portrait?w-42:compact?857:790;
      const top=portrait?Math.max(158, h*.235):compact?167:174;
      const bottom=portrait?h-173:compact?h-154:h-166;
      const x=(w-width)/2;
      const scale=portrait?1.04:1.46;
      box={x,y:top,w:width,h:bottom-top,scale,radius:portrait?39:57};
      const header=top-(portrait?118:135);
      p.card(x-10,header,width+20,h-header-(portrait?14:20),{fill:'#141c38df',stroke:'#f5c5848a',r:17});
      const pad=portrait?8:26,label=portrait?17:compact?27:22;
      p.text(title,x+pad,header+(portrait?15:20),{color:ivory,size:portrait?27:39,weight:750,family:SERIF});
      p.text(L(['撈到','Caught'])+'  '+score+' / 3',x+width-pad,header+(portrait?20:30),
        {size:label,color:foil,weight:700,align:'right'});
      const hint=left===0 ? L(['收網了，帶著這份回憶走吧。','All done. Keep this little memory.'])
        :L(['點魚下網，或等牠游進圓圈再按下方按鈕。','Tap a fish, or wait for it to enter the ring and scoop.']);
      p.text(hint,x+pad,header+(portrait?60:80),{size:portrait?16:compact?24:21,color:'#f5f1ed',maxW:width-2*pad,lineH:portrait?21:26});
      water(g,x,top,width,bottom-top,box.radius);
      p.hit(x,top,width,bottom-top,aim,{hover:false,label:L(['水池','Fish pond'])});
      const high=portrait?55:compact?97:66;
      const y=h-high-(portrait?30:36);
      const msg= pulse ? pulse.hit>=0 ? L(['撈到了！','Got one!']) : L(['游走了…','Just missed…']) :
        L(['三張紙網，慢慢來。','Three nets. Take your time.']);
      const infoY=portrait?bottom+32:bottom+20;
      const tiny=compact?22:portrait?16:18;
      if(!compact){
        p.text(L(['紙網','Nets'])+'  '+left,x+pad,infoY,{size:tiny,color:foil,weight:700});
        p.text(msg,x+width-pad,infoY,{size:tiny,color:ivory,align:'right'});
      }
      const skip=portrait?92:compact?185:138;
      p.button(x+pad,y,width-2*pad-skip-12,high,
        (compact?L(['中央下網','Scoop'])+'  ·  '+left+'   '+msg:L(['在圓圈下網','Scoop the centre'])),
        ()=>aim(box.w/2,box.h/2),{kind:'primary',size:label,disabled:left===0});
      p.button(x+width-pad-skip,y,skip,high,L(['略過','Skip']),close,{kind:'dark',size:label});
      place();
    }
    const stop=stage.onTick(dt=>{
      if(done)return;
      t+=dt;
      if (pulse && t-pulse.time>.56) {
        if(!left){close();return;}
        pulse=null;
      }
      place();
    });
    panel.dismiss=close;
    panel.paint(draw);
  });
}
