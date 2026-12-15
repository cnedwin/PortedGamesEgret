// The forty seals follow the profile bit order. Keep the names, tactics
// and rewards behind the very same lock in the canvas and the semantic tree.
import {realms,numerals,recorded as found,sealCount} from '../sim/realms.mjs';
import {colors} from './realms.mjs';
import {roomsFor} from '../sim/level.mjs';
import {caveBeasts} from '../sim/cavern.mjs';
import {mirrorBeasts} from '../sim/mirror.mjs';
import {circle,ring,diamond,line,rect,poly,plaque,rule,ink,gold,dim,pale} from './ornament.mjs';

const species=['turtle','fish','wing','kui'],rooms=[8,13,18,5];
const coast=[['旋龟','Whorl Shell'],['赤鱬','Crimson Ru'],['蠃鱼','Wingfin'],['夔','Kui']];
const names=[...coast,...species.map(k=>caveBeasts[k]),...species.map(k=>mirrorBeasts[k])];
for(const r of realms.slice(3))for(const kind of species)names.push(r.beasts[kind]);
const notes=[
  [
    ['重踏时退到红圈外。','三道裂隙张开，沿缝隙近身。','开东侧水闸，降低神殿水位。'],
    ['Back away from the stomp.','Slip between the three fissures.','Drain the temple at the sluice.']
  ],[
    ['三道落雷排成一线。','纵身越过雷阵，贴身避开外环。','西南海藏开启，可取玄雷玦。'],
    ['Cross the row of three bolts.','Stay inside the next ring.','Find Storm Jade in Deep Hoard.']
  ],[
    ['侧闪避开直线冲袭。','四道雷依次落下，跟在雷后走。','击败后可提前察觉落雷。'],
    ['Sidestep the straight rush.','Follow behind the four strikes.','See storm warnings sooner.']
  ],[
    ['雷环之间留有空隙。','精闪落雷，在雷池内反击。','夔心可让精闪震开近敌。'],
    ['Wait between the thunder rings.','Dodge a bolt and counter in its pool.','Heart of Kui adds a shockwave.']
  ],[
    ['侧闪避开撕咬。','残血时扫尾，等外环过去再追。','落下镇潭闸，可止住副声。'],
    ['Step aside as its jaws snap.','Wait for the second tail sweep.','Close the gate to still undertow.']
  ],[
    ['涟漪和水环交替出现。','击中一拍后，留力避开余响。','封玉龛内藏着鸣泉灵珠。'],
    ['Ripples alternate with rings.','Save a dash for the echo.','Find the Chime Pearl in Reliquary.']
  ],[
    ['听见啼声，侧身躲开正面。','余响斜掠两翼，等它离开。','击败后可提前察觉伏击。'],
    ['Sidestep as the owl cries.','Let the diagonal echoes pass.','Spot incoming ambushes sooner.']
  ],[
    ['水纹收紧，蛊雕即将破水。','精闪后反击可截断余响。','沉音珏让反击缩短雷震冷却。'],
    ['Dodge as the ripples close in.','Counter to silence the echoes.','Echo Jade speeds Surge on counters.']
  ],[
    ['双壁袭来时，先站在中央。','半血后中路有回击，及时横移。','点亮照妖灯，可减少假影。'],
    ['Wait between the twin walls.','At half health, leave the centre.','Light the lamp for fewer illusions.']
  ],[
    ['看水中倒影，辨出真身。','灵环随后扩开，沿内侧切入。','藏春坞的秘藏可得两份镜砂。'],
    ['Dodge the reflected mask.','Slip inside the ring that follows.','Secret Spring  ·  Glass ×2']
  ],[
    ['霞羽从两侧交替扫来。','看准扇面转向，从尾端绕过。','击败后可提前察觉幻影。'],
    ['Watch which way the fan turns.','Move behind each sweeping feather.','Spot illusions sooner.']
  ],[
    ['水镜映出真身。','精闪真影一击，趁破绽反攻。','镜心佩让首击缩短闪避冷却。'],
    ['Watch for a face in the water.','A perfect dodge exposes the Fox.','Mirrorheart  ·  First hit cuts Dash CD.']
  ]
];

const lessons=[
  ['冲锋成线，向两侧让开。','Step aside from the charge.','先离开脚下的震区。','Leave the marked epicenter.','避开首轮后继续走位。','Keep moving after its first pass.','击石声响起，横穿扑击线。','Cross the pounce line at the clack.'],
  ['后撤避开炉心爆燃。','Retreat from the erupting kiln.','沿火舌边缘移动。','Skirt the spreading flame.','火线封路，斜穿逼近。','Cross the fire trail at an angle.','横穿蔓延火线，勿顺火而退。','Cross the blaze, never run with it.'],
  ['水环锁住原地，贴近内圈。','Move inside the ring.','两道水线交叉，错步通过。','Stagger your steps past both waves.','雨点落下前离开原位。','Keep out of the marked downpour.','合飞掀起巨浪，分洪可拆招。','Divide the streams to split the flock.'],
  ['近身时当心环身重击。','Back out before the ground slam.','狼吻直扑，绕至侧后。','Flank its straight lunge.','展开双翼时保持横移。','Strafe when its wings spread.','诱它撞碎骨桩，再近身追击。','Lead it into a pillar, then strike.'],
  ['落星锁在原位，别停步。','Keep moving past the falling star.','穿过金环，贴身反击。','Cross the ring and strike inside.','鹤羽连落，绕开交点。','Circle the crossing feathers.','观察尾部动作，循九宫避让。','Watch its tails for a safe square.'],
  ['向侧面闪过毒牙。','Sidestep the venomous bite.','不要退回上一个毒圈。','Stay clear of the last pool.','错开毒雾横扫的方向。','Step across the line of mist.','留意九首吐息的先后。','Read the order of the nine heads.'],
  ['寒气环身，及时退开。','Back off before the frost spreads.','白昼火线落下前侧闪。','Dodge across the sunlit trail.','离开暗环的边缘。','Stay off the night ring.','日月轮转，留意龙息变向。','Read the breath as the day turns.']
];
for(const [i,r] of realms.slice(3).entries())for(let k=0;k<4;k++){
  notes.push([0,1].map(lang=>[lessons[i][2*k+lang],
    [r.gate[lang?'en':'name'],lang?'Open the sealed cache.':'解开本章秘藏的封印。',lang?'See danger earlier.':'看破后续招式，预警提前。',lang?'Use Surge on the second path.':'选择驭技后，雷震可断连。'][k],
    [lang?'Seek the mechanism nearby.':'机关就在守卫附近。',lang?'Track it on the map.':'在舆图中追踪第二处秘藏。',lang?'Open its chest for an inscription.':'开箱选一枚本局铭纹。',lang?'Pact  ·  '+r.sign[1]:r.sign[0]+' · '+r.sign[3]][k]
  ]));
}
const recorded=(s,i)=>found(s.profile,i);
function account(s,i,en){
  const row=i>>2,order=i%4,open=recorded(s,i);
  const site=roomsFor({chapter:row+1})[rooms[order]];
  const title=open?names[i][+en]:en?'Unrecorded':'尚未收录';
  const text=open?notes[i][+en]:en?
    ['Find this silhouette at the site.','Defeat the beast to reveal its seal.','The record lasts across expeditions.']:
    ['循地名与剪影寻访异兽。','击败后点亮兽印，解读招式。','一经收录，跨越各章永久保留。'];
  return {open,title,text,location:en?site.en:site.name};
}
export function bestiaryName(s,index,en){
  const {title,location,text}=account(s,index,en),realm=realms[index>>2];
  return [index+1,en?realm.en:realm.name,title,location,...text].join(' · ');
}

// Bilateral bronze cuts keep the outline recognizable at thumbnail scale.
// Lost entries have the same outer silhouette, without inlay or gilt.
function seal(g,i,x,y,r,open){
  const c=open?colors[i>>2]:0x4c646e,detail=r>44,k=r/22;
  const coords=(d,p)=>p.map((v,j)=>j%2?y+k*v:x+d*k*v);
  const fill=(d,t,...p)=>poly(g,t,1,...coords(d,p));
  const gem=(u,v,size,t)=>diamond(g,x+u*k,y+v*k,k*size,t);
  const stroke=(d,t,...p)=>line(g,t,Math.max(1,k*.96),.92,...coords(d,p));
  const tip=open?pale:c;
  if(i>=12){
    const chapter=(i>>2)+1,kind=i%4;
    const wings=kind===2||kind===3&&[5,6,7].includes(chapter);
    const crown=kind===3;
    if(crown&&(chapter===9||chapter===8||chapter===4)){
      const half=chapter===4?2:4;
      for(let j=-half;j<=half;j++){
        const a=1.4*j/half,u=19*Math.sin(a),v=-20*Math.cos(a);
        fill(1,c,0,9,u-2,v+6,u,v,u+2,v+4);
        if(chapter===9)gem(u,v,2.7,c);
      }
    }
    for(const d of [-1,1]){
      if(wings){
        for(let n=0;n<(chapter%3)+3;n++){
          const u=21-n*1.45,v=-15+n*5;
          fill(d,c,2,5+n,u-9,v+4,u,v,u-5,v+7,4,11+n);
        }
      }else if(kind===0||chapter===10){
        fill(d,c,0,11,10,13,20,-6,11,1,13,-17+chapter%4,5,-6);
        if(open)stroke(d,ink,16,0,8,4,9,-8);
      }else if(kind===1)fill(d,c,1,20,11,10,19,-10,13,-7,17,-17,6,-8,2,2);
      fill(d,ink,0,-11,11,-7,9,10,0,17);
      fill(d,c,0,-9,9,-5,7,8,0,15);
      if(open){
        fill(d,ink,1,4,8,-2,6,4,1,6);
        if(detail)stroke(d,pale,1,-3,6,-6,9,-5);
      }
    }
    if(crown&&chapter===4)fill(1,c,-2,-4,0,-22,3,-4);
    if(crown&&chapter===10){circle(g,x,y-12*k,6*k,c);circle(g,x+2*k,y-14*k,4*k,ink)}
    if(crown&&chapter===6){gem(-8,-12,4,c);gem(8,-12,4,c)}
    if(open){gem(0,-3,3,tip);gem(0,10,1.9,ink)}
    return;
  }
  if(i===11){
    // The nine brushes of the fox spread behind a folded mask.
    for(let j=-4;j<=4;j++){
      const a=j*.356,u=Math.sin(a),v=-Math.cos(a),len=20+(j%2?0:2);
      fill(1,c,0,5,u*14+v*2.62,v*14+2-u*2.62,u*len+.83,v*len+2,u*14-v*2.62,v*14+2+u*2.62);
      if(open&&detail)gem(u*15,v*15+2,1.29,pale);
    }
    fill(1,ink,0,21,-13,8,-12,-8,0,-1,12,-8,13,8);
    for(const d of [-1,1]){
      fill(d,c,0,16,10,6,10,-3,4,2,0,2);
      if(open)fill(d,ink,1,8,8,5,6,8);
    }
    if(open)gem(0,3,2.4,pale);
    return;
  }
  for(const d of [-1,1]){
    const f=(...p)=>fill(d,c,...p);
    const cut=(...p)=>{if(open)fill(d,ink,...p)};
    const edge=(...p)=>{if(open&&detail)stroke(d,pale,...p)};
    switch(i){
      case 0: // Whorled shell and paired river fins
        f(0,-15,10,-11,15,0,10,11,0,17);
        f(9,-6,19,-13,19,-6,14,-2);
        f(9,7,20,10,15,14,8,11);
        cut(0,-11,8,-7,10,3,0,12,0,8,6,2,4,-6);
        edge(2,-14,10,-10,13,-3);
        break;
      case 1: // Gills, whiskers and a forked tail
        f(0,-19,8,-11,9,1,3,8,12,17,3,15,0,12);
        f(7,-5,20,-9,16,1,8,7);
        cut(1,-8,7,-11,6,-6);
        edge(14,-3,10,1,8,2);
        break;
      case 2: // Flying fish
        f(0,-16,6,-7,3,7,10,16,0,13);
        f(3,-5,21,-15,17,-5,6,0,20,-3,14,5,3,8);
        cut(0,-3,3,-5,2,5);
        edge(7,-4,16,-10);
        break;
      case 3: // Ram's horns, drum and one thunder foot
        f(0,-10,11,-5,17,-8,16,-14,9,-16,15,-18,21,-12,19,-4,10,1,8,9,0,11);
        cut(2,1,11,-4,8,2,3,4);
        f(0,8,4,9,3,16,6,19,0,19);
        edge(2,9,6,7,7,5);
        if(open)gem(d*16,6,3,gold);
        break;
      case 4: // Ridged scutes narrowing into the long jaws
        f(0,-15,5,-19,7,-14,14,-16,13,-8,20,-6,11,3,5,5,4,18,0,20);
        cut(1,-8,12,-4,8,-1,4,-2);
        cut(0,8,4,9,3,11,0,10);
        edge(2,4,3,14);
        break;
      case 5: // The pearl rests in the crook of two fins
        f(0,15,11,9,16,0,13,-10,19,-14,18,2,13,13,0,19);
        f(0,14,4,7,10,4,16,-3,14,8,6,14);
        edge(3,16,12,11,16,4);
        break;
      case 6: // Owl's eye discs
        f(0,-10,9,-12,17,-18,15,-6,19,2,13,10,0,17);
        if(open){
          circle(g,x+d*7*k,y-2*k,6*k,ink);
          ring(g,x+d*7*k,y-2*k,4*k,pale,.93,1.22*k);
          gem(7*d,-2,1.7,c);
        }
        edge(4,10,11,8,15,4);
        break;
      case 7: // A single horn above lacquered, hooked wings
        f(0,-22,4,-9,10,-3,7,8,0,16);
        f(6,-3,20,-14,18,-5,12,1,21,-3,15,6,9,8,13,11,6,12);
        cut(1,1,9,-3,4,3);
        edge(10,-1,17,-8);
        break;
      case 8: // Shards of mirror armour
        f(0,-19,12,-11,8,-6,17,-9,21,-2,13,5,16,9,0,19);
        cut(0,-14,10,-1,0,14,0,8,6,-1);
        cut(11,1,18,-3,13,3);
        edge(2,15,10,9);
        break;
      case 9: // Moon comb and long veil
        f(0,-15,5,-8,12,-15,9,-4,20,-11,16,-1,10,2,16,15,5,9,0,16);
        cut(0,11,6,4,7,-3,0,-5);
        edge(9,4,12,11);
        break;
      case 10: // Long wing streamers around a phoenix crest
        f(0,-21,6,-12,2,-6,4,0,7,13,0,20);
        f(3,0,16,-17,18,-10,10,0,21,-7,15,5,9,7,13,14,5,9);
        cut(0,10,2,4,0,0);
        edge(8,5,14,0,16,-2);
        break;
    }
  }
  if(i===5){
    circle(g,x,y-k*4,k*8,c);
    if(open){circle(g,x-1.5*k,y-5.5*k,5.7*k,pale);gem(1,-14,2.2,pale)}
  }else if(i===9){
    circle(g,x,y-12*k,5*k,c);
    if(open)circle(g,x+1.5*k,y-14*k,3.7*k,ink);
  }
  if(open)gem(0,[0,-13,-8,-6,-10,9,6,-6,-1,1,-9][i],detail?2.5:2,tip);
}

function medallion(g,id,x,y,r,open,focus){
  const c=colors[id>>2],large=r>54;
  circle(g,x,y,r,ink);
  ring(g,x,y,r,focus?gold:c,focus?1:open?.66:.26,focus?2.1:1.15);
  if(focus||open)ring(g,x,y,r-4,c,focus?.64:.23);
  if(focus){
    for(const d of [-1,1]){
      diamond(g,x+d*r,y,large?8:4.4,gold);diamond(g,x+d*r,y,large?4:2,ink);
    }
  }
  if(large){
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a),len=j%4?3:8;
      line(g,c,1.23,.52,x+dx*(r-13),y+dy*(r-13),x+dx*(r-13+len),y+dy*(r-13+len));
    }
    ring(g,x,y,r-14,c,.33);
    circle(g,x,y,r-15,c,open?.059:.021);
  }
  seal(g,id,x,y,r*(large?.724:.809),open);
}

export function drawBestiary(vm,{g,w,h,en,label,button,orb,area}){
  const {s,entry:id}=vm;
  const portrait=w<940;
  const width=Math.min(w-42,portrait?780:1000);
  const height=portrait?Math.min(h-44,968):578;
  const x=w/2,y=h/2,left=x-width/2,top=y-height/2;
  const total=sealCount(s.profile),c=colors[id>>2],first=Math.floor(id/12)*3;
  const last=Math.min(first+3,realms.length);
  rect(g,-480,-760,w+960,h+1520,0x010912,.76);
  plaque(g,x,y,width,height);
  label('ledger',en?'Bestiary':'山  海  录',x,top+48,36,gold);
  label('recorded',(en?'Seals  ':'已收录  ')+total+' / 40',left+33,top+49,17,total===40?gold:pale,{align:'left'});
  if(first>0)button('bookPrev',en?'Prev':'上卷',x-134,top+46,90,false,45);
  if(last<realms.length)button('bookNext',en?'Next':'下卷',x+134,top+46,90,false,45);
  orb('back','close',left+width-48,top+48,22);
  rule(g,x,top+86,width*.415);
  const gridX=left+35,gridW=portrait?width-70:width*.50;
  const rowH=portrait?(height-367)/3:(height-130)/3;
  const step=gridW/4;
  for(let row=first;row<last;row++){
    const labelY=top+121+(row-first)*rowH,cy=labelY+.48*rowH;
    const realm=realms[row],color=colors[row];
    const title=numerals[row]+'   ·   '+(en?realm.en:realm.name);
    label('codex-volume'+row,title,gridX+8,labelY,19,color,{align:'left'});
    line(g,color,1,.37,gridX+gridW*.48,labelY,gridX+gridW-15,labelY);
    for(let i=0;i<4;i++){
      const n=4*row+i,px=gridX+(i+.5)*step,focus=id===n;
      const live=recorded(s,n);
      const r=Math.min(46,rowH*.244);
      if(focus){
        const sx=step*.435,sy=.36*rowH;
        rect(g,px-sx,cy-sy+7,sx*2,sy*2,color,.075);
        for(const d of [-1,1]){
          line(g,gold,1.1,.9,px+d*sx,cy-sy+17,px+d*sx,cy-sy+7,px+d*(sx-13),cy-sy+7);
          line(g,gold,1.1,.9,px+d*sx,cy+sy-3,px+d*sx,cy+sy+7,px+d*(sx-13),cy+sy+7);
        }
      }
      medallion(g,n,px,cy,r,live,focus);
      const caption=live?names[n][+en]:String(n+1).padStart(2,'0');
      label('seal-caption'+n,caption,px,cy+r+15,en?15:17,focus?gold:live?pale:dim);
      area('entry'+n,px,cy+7,step-5,rowH*.76);
    }
  }

  if(first===9){
    const bx=gridX+gridW/2,by=top+110+rowH*1.57;
    label('seal-end',s.profile.nightClears?(en?'Daybreak':'十域重明'):(en?'The last night':'钟山之夜'),bx,by,26,gold);
    rule(g,bx,by+29,100);
    label('seal-tally',(en?'Realms cleared  ':'踏破神域  ')+realms.filter((_,k)=>Math.floor((s.profile.codex??0)/16**k)%16>=8).length+' / 10',bx,by+65,19,pale);
    for(let i=0;i<10;i++)diamond(g,bx+(i-4.5)*29,by+107,8,recorded(s,4*i+3)?colors[i]:dim);
  }
  // On short landscapes the specimen sits over its notes. On narrow phones
  // it moves to their left, preserving four full-width targets in every row.
  const {open,title,location,text}=account(s,id,en);
  const dx=portrait?x+98:left+width*.767;
  const dy=portrait?top+height-143:y;
  if(portrait)rule(g,x,dy-109,width*.403);
  else{
    const divide=gridX+gridW+10;
    line(g,gold,1.1,.34,divide,top+113,divide,top+height-47);
    diamond(g,divide,y+30,5,gold);
  }
  medallion(g,id,portrait?left+133:dx,portrait?dy:dy-91,portrait?86:87,open,true);
  const nameY=dy+(portrait?-73:32);
  label('codex-name',title,dx,nameY,en?28:31,open?c:pale);
  label('codex-site',(en?'Habitat  ·  ':'出没  ·  ')+location,dx,nameY+37,19,dim);
  rule(g,dx,nameY+62,portrait?161:143);
  label('codex-tip',text[0],dx,nameY+91,en?18:20,pale);
  label('codex-tip2',text[1],dx,nameY+121,en?18:20,pale);
  label('codex-link',text[2],dx,nameY+167,en?18:20,open?c:dim);
}
