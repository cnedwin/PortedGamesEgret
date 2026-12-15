import { triangulateShape3D } from '@egret/engine/world3d';
import { streetViews } from './visibility.mjs';
import { streets } from './streets.mjs';
import { groves } from './groves.mjs';
import { PATHS, PLOTS, GATES } from '../sim/data.mjs';
import { WAYS, makePath } from '../sim/world.mjs';
import { F, both, tint, workshop, random, put } from './workshop.mjs';
import { house, bridge, sluice, shutter, pennant, plot, lantern, roof } from './architecture.mjs';

// Round each elbow with a quadratic tangent to the two adjoining straight reaches.
export function channel(points, width, radius=58) {
  const spine=[points[0]];
  for(let i=1;i<points.length-1;i++) {
    const [x,z]=points[i];
    function towards([a,b]) {
      const k=Math.min(.46,radius/Math.hypot(a-x,b-z));
      return [x+(a-x)*k,z+(b-z)*k];
    }
    const [a,b]=towards(points[i-1]), [c,d]=towards(points[i+1]);
    for(let j=0;j<=8;j++) {
      const t=j/8, u=1-t;
      spine.push([a*u*u+2*u*t*x+c*t*t,b*u*u+2*u*t*z+d*t*t]);
    }
  }
  spine.push(points.at(-1));
  return spine.map(([x,z],i)=>{
    const [a,b]=spine[i?i-1:i], [c,d]=spine[i+1]??spine[i];
    const k=width/Math.hypot(c-a,d-b);
    return (edge,height=0) => [x+(b-d)*k*edge,height,z+(c-a)*k*edge,edge];
  });
}
function strip(m,row,a,b,y,h,color,f=0) {
  for(let i=1;i<row.length;i++) m.face(color,row[i-1](a,y),row[i](a,y),row[i](b,h),row[i-1](b,h),f);
}
function shore(m,row,side) {
  const contour=row.map(v=>{const [x,,z]=v(side);return [x,z];});
  contour.push([3500,side*3200],[-2500,side*3200]);
  const {vertices,indices}=triangulateShape3D(contour);
  const p=vertices.map(([x,z])=>[x,0,z]);
  for(let i=0;i<indices.length;i+=3) m.tri(0xc1b477,p[indices[i]],p[indices[i+1]],p[indices[i+2]],F.land);
  strip(m,row,side,.91*side,0,-8,0x947859,F.wall);
  strip(m,row,.91*side,.72*side,-8,-12,0x705e48);
  strip(m,row,.97*side,1.14*side,.72,.72,0xbaa685,F.wall);
  strip(m,row,.97*side,.97*side,.72,-3,0x8c8167,F.wall);
  strip(m,row,1.14*side,1.14*side,.72,-.1,0x947f60);
}
function extend(path) {
  return [[-2500,path[0][1]],...path,[3500,path.at(-1)[1]]];
}
function battlements(m,water,road) {
  for(const [a,b] of [[-550,water-39],[water+39,road-22],[road+22,1110]]) {
    if(b<=a) continue;
    m.box(0x847b6b,0,13,(a+b)*.5,32,30,b-a,F.wall);
    m.box(0xbaa580,0,28,(a+b)*.5,34,3,b-a,F.wall);
    for(let z=a+6;z<b;z+=11) for(const s of both) m.box(0x948e79,s*14.5,31,z,5,6,6,F.wall);
  }
  for(const z of [water,road]) m.at(0,0,z,Math.PI*.5,()=>{
    const w=z===road?53:92;
    m.box(0x907458,0,26,0,w,10,33,F.wall,true);
    m.box(0xdcb87a,0,31,0,w+3,2,34);
    m.at(0,32,0,0,()=>house(m,w*.81,30,1,0x245056,0x953722));
    for(const side of both) {
      pennant(m,side*(w/2-3),29,7,1.22);
      lantern(m,side*w*.34,23,18,2.9);
    }
  });
}
function quay(m,level) {
  for(let i=-6;i<=6;i++) m.box(i%2?0x986643:0xba885f,i*4,1,4,3.82,2,27);
  for(const s of both) for (const t of both) m.beam(0x645040,[s*23,-11,4+t*12],[s*23,4,4+t*12],1.7,1.7,6);
  m.at(0,1,-10,0,()=>house(m,33,19,level===3?2:1,0x276569));
  for(const s of both) {
    pennant(m,s*22,3,14,.92,0x0c978e);
    for(let i=0;i<1+level;i++) m.box(0xd3a566,s*16,3.9+4*i,7,6,3.8,5);
  }
}
function hills(m,rand) {
  for (let row=0;row<3;row++) {
    for(let i=-4;i<14;i++) {
      const x=i*163+rand()*55,z=-(320+row*195+rand()*65), r=135+rand()*97, h=75+rand()*118+row*41;
      const c=tint(0x548779,.84+rand()*.24);
      m.beam(c,[x,-4,z],[x+26,h,z],r,28,8,F.hill);
      m.beam(c,[x+26,h,z],[x+37,h+17,z],29,0,8,F.hill);
    }
  }
}
function gatehouse(m,anchor) {
  m.at(anchor.x,0,anchor.y,anchor.angle,()=>sluice(m));
}
function spillway(ground,water,canal) {
  const course=makePath(canal), pos=course.at(60);
  const mouth=course.at(48);
  const row=channel([[mouth.x,mouth.y],...canal.slice(1)],11,23);
  strip(ground,row,-1,1,.35,.35,0x456962,F.wall);
  for(const s of both) {
    strip(ground,row,s,s*1.37,2.3,2.3,0xb4a68f,F.wall);
    strip(ground,row,s,s,2.3,0,0x6e6458,F.wall);
    strip(ground,row,1.37*s,1.37*s,2.3,0,0x78694d,F.wall);
  }
  ground.at(pos.x,0,pos.y,pos.angle,()=>{
    for(const s of both) ground.box(0xa3371b,0,6,s*11,4,12,4);
    ground.box(0x774235,0,12,0,6,2,28);
    ground.at(0,0,0,Math.PI/2,()=>roof(ground,13,32,11,6,0x31505d));
  });
  strip(water,row,-1,1,.58,.58,0x358992,F.water);
}

export function buildDistrict(scene,lighting,world,low) {
  const paths=world?.paths??PATHS,plots=world?.plots??PLOTS, ways=world?.ways??WAYS, gates=world?.gates??GATES;
  const {water,road}=ways, campaign=world?.campaign;
  const rand=random(799+123*(campaign?.chapter??0)), lamps=[], smoke=[];
  const views=streetViews(scene,lighting);
  const garden=groves(scene,lighting,low,views);
  const ground=workshop(), river=workshop(), town=workshop(), detail=workshop(), skyline=workshop();
  detail.lamps=town.lamps=lamps;
  const row=channel(extend(paths.water),46), street=channel(extend(paths.road),23,39);
  for(const side of both) {
    shore(ground,row,side);
    strip(ground,street,side,side*1.11,.18,.18,0xcab185,F.wall);
  }
  ground.face(0x29666f,[-3000,-180,-2000],[3200,-180,-2000],[3200,-180,2000],[-3000,-180,2000],F.bed);
  strip(ground,street,-1,1,.28,.28,0xe1bc85,F.road);
  strip(river,row,-1,1,0,0,0x3d9c9f,F.water);
  const waterMesh=put(scene,river.geometry(),lighting.river,'Bian canal',false);
  waterMesh.renderOrder=-2;
  const flood=workshop();
  let floodMesh;
  if(campaign) {
    const bypass=workshop();
    spillway(ground,bypass,campaign.canal);
    put(scene,bypass.geometry(),lighting.river,'Relief canal',false);
    const [a,b]=campaign.flood;
    const extent=[];
    for(let i=0;i<=22;i++) {
      const p=road.at(a+(b-a)*i/22);
      extent.push([p.x,p.y]);
    }
    strip(flood,channel(extent,26,8),-1,1,.7,.7,0x5fa4a3,F.water);
    floodMesh=put(scene,flood.geometry(),lighting.river,'Overrun towpath',false);
  }
  hills(skyline,rand);
  detail.at(960,0,0,0,()=>battlements(detail,paths.water.at(-1)[1],paths.road.at(-1)[1]));
  const occupied=[], contacts=[], berths=[], docks=[];
  function setDock(level) {
    for(let i=0;i<docks.length;i++) docks[i].visible=i===level-1;
  }
  for(const [x,z] of plots) {
    ground.at(x,0,z,0,()=>plot(ground));
    occupied.push([x,z,32]); contacts.push([x,z,61,55]);
  }
  const bridgeS=water.nearest(campaign?[184,133,163][campaign.chapter]:188,paths.water[1][1]).s;
  const center=water.at(bridgeS);
  detail.at(center.x,0,center.y,center.angle,()=>bridge(detail));
  for(const side of both) occupied.push([center.x-Math.sin(center.angle)*side*68,center.y+Math.cos(center.angle)*side*68,21]);
  const boards=gates.map(gate=>{
    const anchor=water.at(gate.at);
    gatehouse(detail,anchor);
    for(const s of both) occupied.push([anchor.x-Math.sin(anchor.angle)*s*46,anchor.y+Math.cos(anchor.angle)*s*46,18]);
    const b=workshop(); shutter(b);
    const mesh=put(scene,b.geometry(),lighting.solid,'Sluice '+gate.name);
    mesh.setPosition(anchor.x,-26,anchor.y).setRotation(0,-anchor.angle,0);
    return mesh;
  });
  if(campaign) {
    const {x,y}=campaign.dock;
    for(let level=1;level<=3;level++) {
      const dock=workshop();
      if(level===1) dock.lamps=lamps;
      dock.at(x,0,y,campaign.chapter===1?Math.PI:0,()=>quay(dock,level));
      docks.push(put(scene,dock.geometry(),lighting.solid,'Grain office '+level));
    }
    occupied.push([x,y,34]);
    const channel=makePath(campaign.canal);
    for(let i=15;i<channel.length;i+=24){
      const p=channel.at(i);
      occupied.push([p.x,p.y,15]);
    }
  }
  const wheels=streets({scene,views,lighting,ground,town,detail,skyline,garden,paths,campaign,rand,
    water,road,row,contacts,berths,occupied,smoke,low});
  garden.build();
  views.add(ground,'Quays and towpath',false);
  views.add(town,'Shopfronts and gardens');
  views.add(skyline,'City silhouette',false);
  views.add(detail,'Rainbow bridge and walls',true,'Bridge reflection');
  return {views,waterMesh,wheels,boards,floodMesh,center,lamps,smoke,ways,contacts,berths,setDock,gates:gates.map(g=>water.at(g.at))};
}
