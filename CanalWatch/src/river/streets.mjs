import { F, both, TAU, tint, workshop, put } from './workshop.mjs';
import { house, lantern, pennant, roof } from './architecture.mjs';
import { booth, jetty, bollards, court, tablet, stores, pagoda, tavern, parasol, strand, waterwheel } from './bank.mjs';
import { reeds } from './groves.mjs';

const tiles=[0x324f55,0x425662,0x6b7776,0x425c62,0x354954,0x706559,0x666962];

// Walk the rounded quay itself. This keeps the mooring posts on the stone edge
// even when the simulation takes a sharp turn in a single tick.
function along(row,side,step,visit) {
  let next=4;
  for(let i=1;i<row.length;i++) {
    const [ax,,az]=row[i-1](side),[bx,,bz]=row[i](side);
    const dx=bx-ax,dz=bz-az, len=Math.hypot(dx,dz);
    while(next<len) {
      const x=ax+next*dx/len,z=az+next*dz/len;
      if(x>-130 && x<1120) visit(x,z,Math.atan2(dz,dx)+(side>0?Math.PI:0));
      next+=step;
    }
    next-=len;
  }
}

function paving(m,x,z,w,d,angle,color=0xbba987,height=.144) {
  m.at(x,height,z,angle,()=>m.face(color,[-w/2,0,-d/2],[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],F.wall));
}
function cargoSteps(m,rand) {
  for(let j=0;j<6;j++)m.box(0xc3af8a,0,-.55-j*1.29,j*1.65,14,1.76,2,F.wall);
  for(const s of both) m.box(0x766553,s*8,-4,4,1.5,8.5,12,F.wall);
  m.at(11,.42,-6,0,()=>stores(m,rand,3));
}
function alley(m,w,d) {
  for(const s of both) {
    m.box(0x9c8b71,s*(w*.5-3),1.63,-d*.5,2.4,3.4,3);
    m.box(0x5c5044,s*(w*.5-3),3.51,-d*.5,3,.45,3.4);
  }
}

export function streets({scene,views,lighting,ground,town,detail,skyline,garden,paths,campaign,
  rand,water,road,row,contacts,berths,occupied,smoke,low}) {
  const reflected=workshop();
  reflected.lamps=town.lamps;
  const chapter=campaign?.chapter??-1;
  const wheel=[];
  function reserve(x,z,r,extra=0) {
    if(x+r>941 && x-r<981) return false;
    for(let i=0;i<occupied.length;i++) {
      const a=occupied[i];
      if((x-a[0])**2+(z-a[1])**2<(r+a[2])**2) return false;
    }
    if(water.nearest(x,z).distance<45+r+extra || road.nearest(x,z).distance<25+r) return false;
    if(x<-40 || x>1000) {
      const idx=x<0?0:-1;
      if(Math.abs(z-paths.water.at(idx)[1])<45+r || Math.abs(z-paths.road.at(idx)[1])<24+r) return false;
    }
    occupied.push([x,z,r]);
    return true;
  }
  function tree(x,z,size,kind,overWater=false) {
    garden.add(kind,x,z,size,rand()*TAU,overWater);
    contacts.push([x,z,size*39,size*39]);
    if(kind!==3) {
      for(let i=0;i<(low?2:3);i++){
        const a=i*TAU/3+rand(),r=rand()*6+3;
        garden.add(3,x+Math.sin(a)*r,z+Math.cos(a)*r,.46+.33*rand(),a);
      }
    }
  }
  // Distinct skylines keep the three patrols recognizable even with the HUD off.
  const [towerX,towerZ]=[[543,-2],[57,58],[873,59]][Math.max(0,chapter)];
  if(reserve(towerX,towerZ,35)) {
    paving(ground,towerX,towerZ,64,60,0);
    town.at(towerX,0,towerZ,0,()=>{court(town,63,58);pagoda(town,chapter===2?6:4);});
    contacts.push([towerX,towerZ,85,85]);
  }
  const inns=chapter===1 ? [[600,284,.18],[789,90,.18]] :
    chapter===2 ? [[110,345,-.16],[502,10,.12]] : [[60,318,-.04],[742,46,.21]];
  for(const [x,z,a] of inns) {
    if(!reserve(x,z,47)) continue;
    town.at(x,0,z,a,()=>tavern(town));
    paving(ground,x,z,100,73,a);
    contacts.push([x,z,120,96]);
    smoke.push([x+23,39,z-7]);
  }
  if(campaign) {
    const pos=campaign.canal[1];
    const count=chapter===1?2:1;
    for(let i=0;i<count;i++) {
      const x=pos[0]+(i===1?-5:5),z=pos[1]-22+i*36;
      const model=workshop();waterwheel(model);
      const mesh=put(scene,model.geometry(),lighting.solid,'Paddle wheel');
      mesh.setPosition(x,12.9,z);
      for(const t of both) {
        town.box(0x6e3d21,x+t*6,6.5,z,2.6,13,3.6);
        town.box(0x936444,x+t*6,13,z,3.2,1.8,6.3);
      }
      wheel.push(mesh);
    }
    const [x,z]=campaign.canal.at(-1);
    ground.box(0xb69972,x,.91,z-7,40,1.15,37,F.wall);
    for(const i of both)town.box(0x85735e,x+1,2,z-7+i*17,42,2.2,1.6,F.wall);
  }

  // Working wharves have different rhythms on opposite banks. Small details
  // are independent of the battle seed and cannot change the simulation.
  for(const side of both) {
    let number=side>0?0:3;
    along(row,side,27,(x,z,a)=>{
      const sx=Math.sin(a),cz=Math.cos(a);
      const k=number++;
      let busy=false;
      for(const item of occupied) {
        if(Math.hypot(x-item[0],z-item[1])<item[2]+6) {busy=true;break;}
      }
      if(!busy && x<923 && x>-46) {
        const X=x+sx*12,Z=z-cz*12;
        if(k%8===0) {
          reflected.at(x,.29,z,a,()=>jetty(reflected,rand));
          occupied.push([x,z,16]);
          berths.push({x:x-sx*19,z:z+cz*19,angle:a});
          contacts.push([x,z,44,35]);
        } else if(k%6===1) {
          reflected.at(x,.46,z,a,()=>cargoSteps(reflected,rand));
          occupied.push([x,z,14]);
        } else if(k%3===0 && reserve(X,Z,8)){
          tree(X,Z,.82+rand()*.34,0,true);
        } else if(k%3===1){
          reflected.at(x+sx*2,.63,z-cz*2,a,()=>{
            bollards(reflected,19);
            if(k%2){
              reflected.box(0x633428,-8,8,0,1.4,16,1.4);
              lantern(reflected,-8,14,0,1.81);
              reflected.lamps.at(-1).push(true);
            }
          });
        }
      }
      if(rand()<.72)ground.at(x-sx*4,-6,z+cz*4,a,()=>{
        const n=rand()>.52?4:2;
        for(let i=0;i<n;i++) {
          const X=i*3.61-4, Z=rand()*2;
          ground.beam(tint(0x999071,.67+rand()*.39),[X,-4,Z],[X+.82,rand()*5,Z],4.2,2.6,5);
        }
        if(rand()>.4) reeds(ground,rand,10);
      });
    });
  }
  // Shops cluster on short stretches of a single street. The quiet stretches
  // between them open a clear view to junctions, sluices and building plots.
  for(const side of both) {
    const start=side===1?33:58;
    for(let s=start;s<road.length-42;s+=132+rand()*49) {
      const n=chapter===1?5:2+Math.floor(rand()*3);
      for(let i=0;i<n;i++) {
        const p=road.at(s+i*25);
        const a=p.angle+(side===1?Math.PI:0),x=p.x+Math.sin(a)*39,z=p.y-Math.cos(a)*39;
        if(!reserve(x,z,12))continue;
        paving(ground,x,z,25,24,a,0xc7af82);
        contacts.push([x,z,33,29]);
        town.at(x,0,z,a,()=>{
          if(i===2 && n===4){
            parasol(town,9,0xc34527);
            town.at(0,0,4,0,()=>stores(town,rand,3),.64);
          } else booth(town,rand,i);
        });
      }
    }
  }

  const eaves=[0x6a4231,0x954425,0x855037,0x5b3c34];
  const doors=[];
  let counter=0;
  function shop(x,z,w,d,angle,rich=false,far=false) {
    const n=counter++, tall=rich || rand()<.28;
    const tile=tiles[Math.floor(rand()*tiles.length)];
    const trim=eaves[Math.floor(rand()*eaves.length)];
    const m=far?skyline:town;
    m.at(x,0,z,angle,()=>{
      if(far) {
        const y=tall?28:15;
        m.box(0xd2b18e,0,y/2,0,w,y,d);
        for(const side of both) {
          const z=(d/2+.11)*side;
          m.face(trim,[-w/2,2,z],[w/2,2,z],[w/2,y-1,z],[-w/2,y-1,z]);
          for(let k=-1;k<=1;k++){
            const x=w*k*.3,q=w*.09;
            m.face(0xd3b182,[x-q,y-11,z+.21*side],[x+q,y-11,z+.21*side],[x+q,y-5,z+.21*side],[x-q,y-5,z+.21*side],k===0?F.window:0);
          }
        }
        roof(m,y,w+8,d+8,12,tile,false);
        return;
      }
      house(m,w,d,tall?2:1,tile,trim,rich||(!low&&n%3===1));
      const a=w*.5,b=d*.5;
      if(n%4===1 && !rich) {
        court(m,w+12,d+17);
      } else {
        if(n%2===0) m.at(-a,0,b+5,0,()=>tablet(m,n%3));
        if(n%3===0)m.at(w*.26,0,b+6,0,()=>stores(m,rand,n%2?3:5),.77);
        else if(n%3===1) m.at(0,0,b+3,0,()=>alley(m,w,d));
      }
      if(n%5===0) smoke.push(m.point(-w*.24,tall?43:27,2));
      if(rich && n%2)m.at(0,0,b+7,0,()=>strand(m,w,5));
    });
    if(!far) {
      const r=(d+17)/2;
      doors.push([x-Math.sin(angle)*r,z+Math.cos(angle)*r]);
      contacts.push([x,z,w*2.17,d*2.52]);
      paving(ground,x,z,w+13,d+21,angle,n%2?0xaf9e82:0xc3b395);
    }
  }
  // Put the front doors parallel to the water. The next row follows the city
  // wall instead, leaving irregular stone alleys between front and rear courts.
  for(const side of both) {
    along(row,side,56,(x,z,a)=>{
      const d=31+rand()*5;
      const X=x+Math.sin(a)*d,Z=z-Math.cos(a)*d;
      if(X<0||X>920||!reserve(X,Z,25))return;
      const w=33+rand()*9;
      shop(X,Z,w,23,a,side<0 && rand()>.59);
    });
  }
  for (const side of both) {
    const left=-244,right=1260;
    for(let band=0;band<5;band++){
      const base=side<0?73-band*69:493+band*68;
      let x=left+rand()*53;
      while(x<right) {
        const count=1+Math.floor(rand()*4);
        const a=(rand()-.5)*.36;
        const z=base+rand()*21;
        const depth=21+rand()*13;
        for(let i=0;i<count;i++) {
          const w=32+rand()*25;
          const X=x+w*.5,Z=z+i*57*Math.sin(a);
          const far=Z< -93|| Z>633||X< -118 || X>1080;
          const angle=a+(i===0 && count>1 && rand()>.74?Math.PI*.5:0);
          if(reserve(X,Z,(w+11)*.5))shop(X,Z,w,depth,angle,!far && i===0 && rand()<.41,far);
          x+=w+13;
        }
        x+=11+rand()*30;
      }
    }
  }
  // Secondary courtyards, weeping willows, groups of evergreens and dry brush.
  for(let i=0;i<42;i++) {
    const x=rand()*973,z=rand()*462+39;
    if(reserve(x,z,22)) shop(x,z,29,19,rand()*.36-.18);
  }
  // Join thresholds along the block, and connect the block to the nearest
  // towpath or stone landing. No connector is ever allowed across open water.
  function footpath(x,z,X,Z,width) {
    const len=Math.hypot(x-X,z-Z);
    if(len>135 || len<3) return;
    for(let j=0;j<len;j+=11) {
      const a=x+(X-x)*j/len,b=z+(Z-z)*j/len;
      if(a>-40&&a<1000 && water.nearest(a,b).distance<45+width*.34) return;
    }
    paving(ground,(x+X)/2,(z+Z)/2,len+3,width,Math.atan2(Z-z,X-x),0xada48d,.082);
  }
  for(let i=0;i<doors.length;i++) {
    const [x,z]=doors[i];
    let best=109, id=-1;
    for(let j=0;j<i;j++) {
      const d=Math.hypot(x-doors[j][0],z-doors[j][1]);
      if(d<best) {best=d;id=j;}
    }
    if(id>=0)footpath(x,z,doors[id][0],doors[id][1],11);
    const W=water.nearest(x,z), R=road.nearest(x,z);
    const bank=W.distance-45<R.distance-22;
    const p=bank?water.at(W.s):road.at(R.s);
    const t=Math.min(1,(bank?49:21)/Math.max(1,Math.hypot(p.x-x,p.y-z)));
    footpath(x,z,p.x+(x-p.x)*t,p.y+(z-p.y)*t,9.5);
  }
  for(let i=0;i<365;i++) {
    const x=rand()*1260-145,z=rand()*845-158;
    const large=i<233;
    const kind=large?(rand()<.18?2:rand()<.21?0:1):3;
    if(!reserve(x,z,large?12:6))continue;
    const size=large?.81+rand()*.49:.75+rand()*.65;
    tree(x,z,size,kind);
  }
  for(let i=0;i<340;i++){
    const x=rand()*1250-120,z=rand()*702-99;
    if(!reserve(x,z,3))continue;
    ground.at(x,.21,z,rand()*TAU,()=>{
      if(rand()<.68)reeds(ground,rand,4+rand()*6);
      else for(let j=0;j<3;j++)ground.box(0x979065,j*3,.13,rand()*3,3.4,.75,1.82,F.wall);
    },.32+rand()*.35);
  }
  // Continue the waterway past both sides of the playable field on panoramic
  // displays. Distant storehouses use one gable and one facade at this scale.
  for(const side of both) {
    const z=paths.water.at(side<0?0:-1)[1];
    for(let j=0;j<6;j++){
      const x=side<0?-160-j*58:1048+j*58;
      const a=side*.12*Math.sin(j);
      for(const t of both){
        const Z=z+t*(86+Math.cos(j*6.99)*12);
        if(!reserve(x,Z,23))continue;
        shop(x,Z,39+j%3*4,24,a,false,true);
      }
      const Z=z+Math.sign(j%2-.5)*61;
      garden.add(1,x+25,Z,1.23,a);
      if(j%2===0) skyline.at(x,-1.4,z+31,.05,()=>{
        skyline.box(0x844d2f,0,-2,0,21,4.4,7);
        skyline.beam(0xb4895e,[-8,1,0],[4,1,0],3.48,3.48,7);
      });
    }
  }
  views.add(reflected,'Timber piers',true,'Wharf reflections');
  return wheel;
}
