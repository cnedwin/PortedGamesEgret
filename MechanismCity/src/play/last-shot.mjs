import { english, tr } from '../language.mjs';
// Keep the measured path, independent of both preview projection and save data.
// One fixed step per point. Retain only the short arc around closest approach.
const endpoint=r=>({x:r.weight.body.x,y:r.weight.body.y-r.top-4});
export function sameRope(record,r){
  if(!record||!r||r.cut)return false;
  const end=endpoint(r);
  return record.ax===r.x&&record.ay===r.y&&Math.hypot(record.bx-end.x,record.by-end.y)<2;
}
export function createShotLog(){
  let last,flight;
  return {
    start({angle,power}){
      flight={angle,power,points:[],gap:Infinity};
    },
    point(body,r){
      if(!flight||!r||r.cut)return;
      const {x,y}=body,end=endpoint(r);
      const dx=end.x-r.x,dy=end.y-r.y;
      const t=Math.max(0,Math.min(1,((x-r.x)*dx+(y-r.y)*dy)/(dx*dx+dy*dy||1)));
      const ex=x-r.x-t*dx,ey=y-r.y-t*dy,gap=Math.hypot(ex,ey);
      if(gap<flight.gap){
        Object.assign(flight,{ax:r.x,ay:r.y,bx:end.x,by:end.y,ex,ey,gap,x,y,at:flight.points.length});
      }
      flight.points.push({x,y});
    },
    clear(){last=flight=undefined;},
    finish(){
      if(!flight)return;
      const {points,at,...closest}=flight;
      if(at!==undefined){
        const near=[];
        for(let i=at;i>=0;i--)if(!near.length||Math.hypot(points[i].x-near[0].x,points[i].y-near[0].y)>32){
          near.unshift(points[i]);
          if(near.length===6)break;
        }
        let previous=points[at];
        for(let i=at+1;i<points.length;i++)if(Math.hypot(points[i].x-previous.x,points[i].y-previous.y)>32){
          previous=points[i];near.push(previous);
          if(near.length===11)break;
        }
        last={...closest,points:near};
      }
      flight=undefined;
    },
    get last(){return last;}
  };
}
export function missNote(record){
  const {angle,power,ex,ey,gap}=record;
  const side=Math.abs(ey)>Math.abs(ex)?(ey<0?tr('偏高', 'high'):tr('偏低', 'low')):(ex<0?tr('偏左', 'left'):tr('偏右', 'right'));
  if (english) return `Last shot ${Math.round(-angle)}° / ${Math.round(power)} · ${Math.round(gap)} ${side} · Hollow dots show your last shot`;
  return '上发 '+Math.round(-angle)+'° / '+Math.round(power)+' · 最近处'+side+' '+Math.round(gap)+' · 空心为旧迹';
}
