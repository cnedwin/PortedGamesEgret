import {realms,realmTitle,unlocked,cleared,bits,pact,sealCount,numerals} from '../sim/realms.mjs';
import {markCount,marks} from '../sim/conquest.mjs';
import {words} from '../i18n.mjs';
import {circle,ring,rect,line,diamond,poly,plaque,rule,gold,pale,ink,cyan,dim} from './ornament.mjs';

export const colors=[0xf0bc71,0x74e6d7,0xff9b9c,0xe5a16a,0xff8059,0x84d2ff,0xd9c3a3,0xffde7b,0x8ee992,0xc4a7ff];
export function emblem(g,x,y,n,open,done){
  const c=open?colors[n-1]:0x506b74;
  circle(g,x,y,30,ink);ring(g,x,y,29,c,.7);
  for(let i=0;i<8;i++){
    const a=i*Math.PI*.25,dx=Math.cos(a),dy=Math.sin(a);
    line(g,c,1.6,i%2?.46:.95,x+22*dx,y+22*dy,x+28*dx,y+28*dy);
  }
  if(done)diamond(g,x,y+28,5,gold);
  if(!open){
    ring(g,x,y-5,7,c,1,2);
    rect(g,x-10,y-5,20,15,c);
    diamond(g,x,y+2,3,ink);return;
  }
  if(n===1)poly(g,c,1,x+4,y-17,x-12,y+3,x-3,y+2,x-6,y+18,x+12,y-4,x+4,y-4);
  if(n===2||n===6)for(const d of [-1,1])for(let j=0;j<3;j++){
    const u=x+d*(17-j*3),v=y-11+j*7;
    poly(g,c,1-j*.2,x+d*2,y+3+j*5,u,v,u,v+6,x+d*4,y+10+j*3);
    if(n===6)line(g,c,1.3,.84,x+d*8,v+4,x+d*14,v+9);
  }
  if(n===3||n===4){
    const m=n===3?4:2;
    for(let j=-m;j<=m;j++){
      const a=j*1.5/m;
      poly(g,c,.95,x,y+9,x-3+Math.sin(a)*12,y-10*Math.cos(a),x+Math.sin(a)*19,y-18*Math.cos(a),x+3+Math.sin(a)*12,y-10*Math.cos(a));
    }
    diamond(g,x,y+6,9,ink);diamond(g,x,y+7,6,c);
  }
  if(n===5){
    poly(g,c,1,x,y-18,x+10,y-2,x+12,y-9,x+15,y+5,x,y+17,x-14,y+5,x-9,y-8,x-6,y);
    diamond(g,x,y+8,6,ink);
  }
  if(n===7)for(const d of [-1,1]){
    poly(g,c,1,x,y+9,x+d*8,y-2,x+d*17,y-16,x+d*15,y+1,x+d*6,y+10,x,y+16);
    diamond(g,x+d*5,y-9,4,c);
  }
  if(n===8)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)diamond(g,x+j*10,y+k*10,4,c);
  if(n===9)for(let j=-2;j<=2;j++){
    const u=x+7*j,v=y-14+2*Math.abs(j);
    line(g,c,2,.95,x,y+16,u,y,u-2,v);diamond(g,u-2,v,3.5,c);
  }
  if(n===10){circle(g,x,y,16,c);circle(g,x+5,y-5,13,ink);diamond(g,x+6,y-5,4,c)}
}
export function chart(vm,{g,w,h,en,label,button,orb,area}){
  const {s}=vm,p=s.profile,tr=k=>words(k,en),x=w/2,y=h/2;
  const width=Math.min(990,w-40),left=x-width/2,right=x+width/2;
  rect(g,-450,-950,w+900,h+1900,0x020c12,.74);
  if(vm.panel==='switchRealm'){
    plaque(g,x,y,width,396);
    label('confirmRealm',tr('switchRealm'),x,y-125,29,gold);
    label('newRealm',realmTitle(vm.destination,en),x,y-50,24,cyan);
    label('forfeit',tr('reroute'),x,y+10,18,pale);
    button('back',tr('back'),x-125,y+113,201);
    button('travel',tr('travel'),x+125,y+113,201,true);
    return;
  }
  const H=Math.min(765,h-34),top=y-H/2;
  plaque(g,x,y,width,H);
  orb('back','close',right-44,top+44);
  button('bestiary',tr('bestiary')+'  '+sealCount(p)+'/40',left+127,top+47,201,false,48);
  if(p.nightClears)button('conquest',tr('conquest')+'  '+markCount(p)+'/30',right-199,top+47,205,false,48);
  label('realmTitle',tr('realmSelect'),x,top+47,31,gold);
  rule(g,x,top+80,157);
  const cap=unlocked(p),rowH=(H-156)/5,cw=(width-70)/2;
  realms.forEach((r,i)=>{
    const n=i+1,open=n<=cap,cy=top+97+(i%5+.5)*rowH,cx=x+(i<5?-1:1)*(cw+12)/2;
    const resume=vm.hasSave&&n===(s.chapter??1),count=cleared(p,n),quick=!count&&open;
    const c=open?colors[i]:dim,start=cx-cw/2;
    plaque(g,cx,cy,cw,rowH-7);
    if(resume||quick)line(g,c,3,.94,start+9,cy-21,start+9,cy+21);
    emblem(g,start+48,cy,n,open,count>0);
    const detail=!open?tr('routeLocked'):n===1?(en?'Depth ':'还雷 ')+Math.min(3,1+p.clears):n===2?
      (en?'Pearls ':'灵珠 ')+bits(p.pearls??0)+'/3':n===3?tr('glass')+' '+(p.dust??0):
      (en?'Shards ':'契片 ')+pact(p,n).count+'/3';
    label('realmName'+n,numerals[i]+'   '+(en?r.en:r.name),start+91,cy-16,en?19:23,c,{align:'left'});
    label('realmDetail'+n,detail,start+91,cy+14,16,dim,{align:'left'});
    if(p.nightClears){
      const mask=marks(p,n);
      for(let k=0;k<3;k++){
        const x=cx+cw/2-63+19*k,dy=cy-15;
        diamond(g,x,dy,6,mask&(1<<k)?gold:0x536875);
        if(!(mask&(1<<k)))diamond(g,x,dy,4,ink);
      }
    }
    if(open){
      const access=resume?tr('resumeShort'):count?(en?'Clears ':'通关 ')+count:tr('routeReady');
      label('access'+n,access+'  ›',cx+cw/2-19,cy+14,16,resume||quick?gold:cyan,{align:'right'});
      area('realm'+n,cx,cy,cw,rowH-3);
    }
  });
  const end=!!p.nightClears;
  label('carry',tr(end?'journeyComplete':'routeCarry'),x,top+H-33,17,end?gold:dim);
}

// Each pact can be previewed before it drops. Equipping one never consumes a
// shard. Fragments are one-time rewards indexed by their original cache.
export function drawPacts(vm,{g,w,h,en,label,orb,area}){
  const p=vm.s.profile,x=w/2,y=h/2,W=Math.min(954,w-40),H=Math.min(748,h-34),left=x-W/2,top=y-H/2;
  rect(g,-450,-950,w+900,h+1900,0x020c12,.75);
  plaque(g,x,y,W,H);orb('back','close',left+W-43,top+43);
  label('pacts',words('pacts',en),x,top+46,30,gold);
  rule(g,x,top+78,136);
  label('pactTip',words('pactTip',en),x,top+106,en?16:18,pale);
  const pitch=(H-158)/4,card=(W-73)/2;
  for(let i=0;i<8;i++){
    const n=i+4,cx=x+(i%2?1:-1)*(card+15)/2,cy=top+129+(Math.floor(i/2)+.5)*pitch;
    const start=cx-card/2;
    if(n>realms.length){
      label('collected',words('fragments',en),cx,cy-14,18,dim);
      const total=realms.slice(3).reduce((acc,_,k)=>acc+pact(p,k+4).count,0);
      label('fragment-count',total+'  /  21',cx,cy+15,24,cyan);continue;
    }
    const m=pact(p,n),r=realms[n-1],c=colors[n-1];
    plaque(g,cx,cy,card,pitch-10,m.active);
    emblem(g,start+46,cy-6,n,m.open,false);
    for(let j=0;j<3;j++)diamond(g,start+29+j*17,cy+30,5,j<m.count?gold:0x536875);
    label('pact'+n,en?m.en:m.name,start+90,cy-19,21,m.active?pale:c,{align:'left'});
    const info=(en?m.detail:m.desc)+'  +'+m.bonus;
    label('pactBuff'+n,info,start+90,cy+16,en?16:18,m.active?pale:dim,{align:'left'});
    const right=cx+card/2-18;
    label('pactState'+n,m.open?words(m.active?'bound':'bind',en):en?r.foe:r.boss,right,cy-19,en?15:17,m.open?gold:dim,{align:'right'});
    if(m.open)area('pact'+n,cx,cy,card,pitch-4);
  }
}
