import {createRun,buildCourse,tick} from '../src/sim/world.mjs';
export function guide(s,lane=-1){
 const here=s.tiles[s.standing],ids=s.course.rows[s.row+1];if(!ids)return {};
 const to=s.tiles[lane===1?ids.at(-1):ids[0]];
 const edge=here?s.z-(here.z-here.d/2):Infinity;
 const target=here?.stamp&&!here.taken&&edge>1.6?here:to;
 const offset=target.x-s.x;
 return {forward:1,side:Math.max(-1,Math.min(1,offset*1.34-s.vx*.115)),jump:s.grounded&&edge<=1.18&&s.row!==0,held:true};
}
export function ride(i,lane){
 const s=createRun(buildCourse(i));for(let k=0;k<60*150&&s.mode==='play';k++)tick(s,guide(s,lane));return s;
}
