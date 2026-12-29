import { makeShip } from './naval.mjs';

// All positions use the same metre grid as the helm. An escort near a
// different port still settles via that port's normal freight ledger.
export const reefs = Object.freeze([
  {x:-8,z:-31,r:5}, {x:20,z:-55,r:6}, {x:-23,z:-101,r:6}, {x:8,z:-113,r:4},
]);
export function muster(v,lang='zh',style=0) {
  const first=v.ships.findIndex(s=>s.enemy);
  if(first<1) throw new Error('Strait requires an escort passage');
  v.ships.length=first;
  v.strait={style,hits:0,salvos:0,manual:0,rakes:0};
  v.strait.manualHits = 0;
  v.requireClear = style === 0;
  if (style === 1) v.strait.rescue = { x:-10, z:-78, near:false, saved:false, at:null, progress:0 };
  v.reefs=reefs;
  v.goal.z=-180;
  if(v.weather) v.weather.channelLength=180;
  v.wind=0.61;
  const name=(zh,en)=>lang==='en'?en:zh;
  const add=(role,kind,title,x,z,hp,volley,delay,mods=[])=>{
    const s=makeShip({kind,name:title,mods},v.ships.length,Math.sign(x));
    v.ships.push(Object.assign(s,{x,z,role,hp,maxHp:hp,volley,left:delay,right:delay,
      yaw:role==='hunter'?0:Math.PI,speed:role==='hunter'?1.4:0,sail:0.55}));
  };
  add('hunter','sloop',name('飞鲨','Kitefin'),22,-12,46,9,5);
  add('line','galleon',name('焚潮号','Ember Tide'),-19,-65,92+23*(first-1),13,6,['heavy']);
  add('guard','brig',name('赤隼','Merlin'),16,-86,46+10*(first-1),9,7);
  if (style === 1) {
    // The escort was scattered. The enemy frigate guards the far exit.
    Object.assign(v.ships[first+1], { x:21, z:-113, yaw:0 });
    Object.assign(v.ships[first+2], { x:-24, z:-143 });
  }
  if (style === 2) {
    v.ships[first+2].elite = true;
    v.ships[first+2].z = -133;
  }
}
