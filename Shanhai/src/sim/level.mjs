import {ROOMS as prison,LINKS as cells,CHAIN} from './prison-map.mjs';
import {ROOMS as gates,LINKS as stars} from './palace-map.mjs';
import {ROOMS as marsh,LINKS as channels} from './marsh-map.mjs';
import {ROOMS as night,LINKS as ice,ICE_SPAN} from './night-map.mjs';
import {ROOMS as canyon,LINKS as trails} from './gorge-map.mjs';
import {ROOMS as city,LINKS as streets,STREETS,DIVERTED,OLD_LANE,PASSAGE} from './city-map.mjs';
import {ROOMS as falls,LINKS as rapids} from './falls-map.mjs';
import {ROOMS as palace,LINKS as bridges,PHANTOMS} from './mirror-map.mjs';
import {ROOMS as cavern,LINKS as passages} from './cavern-map.mjs';
// The painted floor, tactical map, navigation and movement all use these same circles and causeways.
// X east, Z south. The index of a room is stable in saved games.
export const ROOMS = [
  ['shore','登潮古岸','Tidefall',0,56,9],
  ['ruin','古城废墟','The Ruins',0,38,8],
  ['hub','青铜中庭','Bronze Court',0,20,10],
  ['altar','夺天祭坛','Sky Altar',0,-2,9],
  ['bridge','雷鸣长桥','Thunder Bridge',0,-18,5],
  ['kui','夔神殿','Temple of Kui',0,-38,14],
  ['drum','枯鼓台','Drum Terrace',19,38,7],
  ['dyke','潮堤','Old Dyke',40,40,7],
  ['turtle','青铜水闸','Floodgate',42,19,10],
  ['mill','水磨廊','Mill Court',21,19,6],
  ['well','藏玉井','Jade Well',30,56,6],
  ['river','地下暗河','Black Stream',-19,38,7],
  ['cave','回音窟','Echo Hollow',-40,38,7],
  ['fish','沉没宝库','Drowned Vault',-42,17,10],
  ['pool','白鱼池','White Pond',-21,19,6],
  ['treasury','海藏','Deep Hoard',-54,54,6],
  ['stairs','朝天阶','Sky Stairs',20,2,6],
  ['pines','风松台','Pine Terrace',40,1,6],
  ['wing','风雨高台','Storm Eyrie',42,-19,10],
  ['bell','听雨钟楼','Rain Belfry',21,-16,6],
  ['nest','云巢','Cloud Nest',39,-39,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));
export const LINKS = [
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [1,6],[6,7],[7,8],[8,9],[9,2],[6,9],[7,10],
  [1,11],[11,12],[12,13],[13,14],[14,2],[11,14],[12,15],
  [9,16],[16,17],[17,18],[18,19],[19,16],[18,20],[16,3],[8,17],
];
export const CORRIDOR = 3;
function graph(rooms,links){
  const neighbors=rooms.map(()=>[]);
  const roads=links.map(([a,b])=>{
    neighbors[a].push(b);
    neighbors[b].push(a);
    const {x,z}=rooms[a],dx=rooms[b].x-x,dz=rooms[b].z-z;
    return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)};
  });
  return {rooms,links,neighbors,roads};
}
const coast=graph(ROOMS,LINKS),grotto=graph(cavern,passages),mirror=graph(palace,bridges);
mirror.phantoms=PHANTOMS;
export const NEIGHBORS=coast.neighbors;
const burning=graph(city,streets),diverted=graph(city,DIVERTED),permanent=graph(city,STREETS);
burning.blocked=PASSAGE;
diverted.blocked=OLD_LANE;
const gaol=graph(prison,cells),breach=graph(prison,[...cells,CHAIN]);
gaol.blocked=CHAIN;
const thaw=graph(night,ice),frozen=graph(night,[...ice,ICE_SPAN]);
thaw.blocked=ICE_SPAN;
const iceLane=frozen.roads.at(-1);
export const coldCycle=s=>Math.floor((s.tick??0)/720)%2===1;
export function iceOpen(s){
  if(s.chapter!==10)return false;
  if(s.drained||coldCycle(s))return true;
  // A traveller already on the span keeps it frozen until reaching solid
  // ground. Derive this from saved coordinates, not an unsaved frame timer.
  const p=s.player;
  if(!p||!onRoad(iceLane,p.x,p.z,.48))return false;
  return !inside(thaw,p.x,p.z,.48);
}
const maps=[coast,coast,grotto,mirror,graph(canyon,trails),burning,graph(falls,rapids),
  gaol,graph(gates,stars),graph(marsh,channels),thaw];
export function terrain(s){
  if(s?.chapter===5){
    // Enemies have no mechanism state. Keep them on permanent lanes, so
    // changing the fire's path cannot strand a pursuer on a burning bridge.
    if(s.kind&&s.drained===undefined)return permanent;
    return s.drained?diverted:burning;
  }
  if(s?.chapter===7&&s.drained)return breach;
  if(s?.chapter===10&&iceOpen(s))return frozen;
  return maps[s?.chapter]??coast;
}
export const roomsFor=s=>terrain(s).rooms;

function onRoad(road,x,z,margin){
  const a=x-road.x,b=z-road.z;
  const t=(a*road.dx+b*road.dz)*road.inv;
  return t>=0 && t<=1 && (a-road.dx*t)**2+(b-road.dz*t)**2 <= (CORRIDOR-margin)**2;
}
function inside({rooms,roads},x,z,margin){
  for(const room of rooms) {
    if((room.x-x)**2+(room.z-z)**2 <= (room.r-margin)**2) return true;
  }
  for(const road of roads)if(onRoad(road,x,z,margin))return true;
  return false;
}
export function walkable(x,z,margin=0,s){
  return inside(terrain(s),x,z,margin);
}

export function canEnter(state,x,z,margin=.48) {
  if(!walkable(x,z,margin,state)) return false;
  if(state.power<0) return x>=14 || z>-11.5;
  if(state.phase) return x*x+(z+38)**2<=(14-margin)**2;
  return z<=6 && (z<-12 || Math.abs(x)<=9);
}

export function roomAt(x,z,s){
  let best=0,delta=Infinity;
  for(const [i,room] of roomsFor(s).entries()){
    const d=(room.x-x)**2+(room.z-z)**2;
    if(d<delta){delta=d;best=i;}
  }
  return best;
}

// Compass entries belong to a graph, not a chapter. Both fire layouts
// can coexist in replays and simultaneous local simulations.
const compasses=new WeakMap();
export function nextHop(from,to,s){
  const map=terrain(s);
  let hops=compasses.get(map);
  if(!hops){
    hops=map.rooms.map(()=>[]);
    compasses.set(map,hops);
  }
  return hops[from][to]??=(route(from,to,s)[1]??to);
}

// Shortest path on the fixed room graph. The first element is the source.
export function route(from,to,s){
  const {neighbors}=terrain(s);
  const queue=[[from]],seen=new Set([from]);
  for(const path of queue){
    const last=path.at(-1);
    if(last===to) return path;
    for(const next of neighbors[last]) if(!seen.has(next)){
      seen.add(next);
      queue.push([...path,next]);
    }
  }
  return [];
}
