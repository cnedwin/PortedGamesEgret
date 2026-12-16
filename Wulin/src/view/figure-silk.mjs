// Loom chart in the last quarter of the shared 256px portrait atlas.
// One 32 x 32 cell per house. Reuse each chart on both halves of a
// divided skirt and on the corresponding mantle. Top row holds the weave.
const rosters=['shaolin','wudang','emei','huashan','gaibang','mingjiao',
  'kunlun','caobang','yaowang','chongsheng','quanzhen','tangmen'];

export function brocade(school){
  const i=rosters.indexOf(school);
  if(i<0)return ()=>undefined;
  const u=129.5+32*(i%4),v=161.5+32*Math.floor(i/4);
  return (x,y)=>[(u+x*29)/256,(v+y*29)/256];
}

const pi=Math.PI;
const stripe=(a,s=.9)=>Math.min(1,Math.max(0,s+.5-Math.abs(a)));
function stitch(index,x,y) {
  const r=Math.hypot(x,y),a=Math.atan2(x,y),d=Math.abs(x);
  switch(index){
    case 0: return Math.max(stripe(r-6),stripe(x*Math.sin(4*a),.48)*(r<6));
    case 1: return Math.max(stripe(r-7),stripe(Math.hypot(x,y-Math.sign(y)*3.5)-3.5)*(x*y>0),stripe(Math.hypot(x,Math.abs(y)-3.5),1.1));
    case 2: return stripe(r-4.8-2.9*Math.cos(a*5));
    case 3: return stripe(y-5+d*1.56)*Number(y>-6);
    case 4: return stripe(d+Math.abs(y)-6);
    case 5: return stripe(y-7+Math.abs(x+1.7*Math.sin(y*.42))*2.8)*Number(y>-7);
    case 6: return Math.max(stripe(Math.sin(a*3)*r,.58)*(r<8),stripe(r-5,.6));
    case 7: return stripe(y-3*Math.cos(x*.48))+stripe(y-3*Math.cos(x*.48)+4,.6);
    case 8: return Math.max(stripe(r-5.6+1.7*Math.cos(2*a)),stripe(y-x,.51)*(r<5));
    case 9: return stripe(r-5.4-2.5*Math.cos(3*a));
    case 10:return Math.max(stripe(r-6.6,.55),stripe(r-4.5,.55)*stripe(Math.sin(7*a)*r,1.1));
    case 11:return Math.max(stripe(r-6,.55),stripe(r-3),stripe(Math.sin(a*6)*r,.62)*(r>5&&r<9));
  }
}
export function dyeSilk(colour,surface){
  for(let y=128;y<256;y++)for(let x=128;x<256;x++){
    const at=(y*256+x)*4;
    let tone=247 + ((x*31 + y*11 + x*y)%7) - (y%3 ? 0 : 3);
    let shine=.04;
    if(y>=160){
      const i=Math.floor((x-128)/32)+4*Math.floor((y-160)/32);
      const u=x%32-15.5,v=y%32-15.5;
      const edge=Math.max(stripe(Math.abs(u)-13,.48),stripe(Math.abs(v)-12.6,.82));
      const mark=Math.max(0,Math.min(1,stitch(i,u,v)));
      const band=Math.cos(pi*u/7+Math.cos(v*.2)*.6);
      shine=Math.max(mark,edge);
      tone-=7*(1+band)+(1-shine)*(16+39*edge+28*Number(Math.hypot(u,v)<9));
    }
    colour[at]=tone;
    colour[at+1]=tone-shine*10;
    colour[at+2]=tone-shine*52;
    surface[at+1]=238-86*shine;
  }
}
