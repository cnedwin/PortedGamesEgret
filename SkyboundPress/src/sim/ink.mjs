import {VERSES} from '../i18n.mjs';
// Flat runs are deliberately interleaved with stepping stones. A seam belongs
// to its receiving row. Keep both sides stationary, including their height.
export function causeways(chapter,tier,last,forks){
 const seams=new Set([1]);
 const [a,b]=forks;
 const runs=[[3,7],[10,12],[15,16],[a+6,a+11],[b-8,b-4],[b-2,b-1],
   [b+6,b+11],[b+14,last-7]];
 for(const [from,to] of runs)for(let n=from;n<=to;n++){
  if(n>=last-6||forks.some(f=>n>=f&&n<=f+5))continue;
  if(n>7&&chapter===1&&n%8===6)continue;
  if(n>7&&chapter===2&&(n%9===1||n%9===0))continue;
  if(tier>1&&n>16&&n%11===0)continue;
  seams.add(n);
 }
 return seams;
}

// All coordinates are local to a plate, so moving type and its cues agree.
export function inlay(course){
 const {tiles,rows,index}=course;
 const beads=[],wells=[];
 function bead(t,x,y,z){
  const p={id:beads.length,tile:t.id,x,y,z};
  beads.push(p);t.drops.push(p);
 }
 let previousSide=0,previousRow=-4,sequence=0;
 for(const t of tiles){
  t.drops=[];
  if(t.row===0||t.kind==='finish'||t.kind==='checkpoint'||t.stamp)continue;
  // At each fork the two physical projections share a collectible slot.
  // Runners can complete the ledger on either route, including after a fall.
  if(t.fork){
   bead(t,-1.85,.72,-t.d*.5+1.4);
   t.drops.push({...t.drops[0],x:1.85});
   continue;
  }
  if(t.lane){
   const a=tiles[rows[t.row][0]];
   if(t===a)bead(t,0,.76,.14);
   else t.drops.push({...a.drops[0],tile:t.id});
   continue;
  }
  const after=tiles[rows[t.row+1][0]];
  const clear=t.seam&&after.seam&&t.row>=4;
  // Teach with a half-width obstacle first. The path of droplets then crosses
  // to the other flank. Every hit only costs momentum, never a life.
  if(clear&&t.row-previousRow>=2){
   const sign=(sequence+index)%2===0?-1:1;
   const wide=sequence%3===2;
   const offset=sign*t.w*(wide?.078:.18);
   const well={id:wells.length,tile:t.id,x:offset,z:-.4,w:t.w*(wide?.418:.32),h:wide?.91:.77,d:1.3};
   t.well=well;wells.push(well);
   const side=-sign*t.w*.267;
   for(let k=0;k<3;k++)bead(t,side,.68,t.d*(.29-.29*k));
   previousSide=side;previousRow=t.row;sequence++;
  }else if(t.seam&&after.seam){
   const dir=(sequence+index)%2===0?1:-1;
   const x=t.row-previousRow===1?previousSide:0;
   bead(t,x*.75,.65,t.d*.28);bead(t,dir*t.w*.115,.68,-t.d*.2);
  }else if(!after.seam&&after.kind!=='finish'&&!after.lane&&t.row%3!==0){
   // The first arc starts on the take-off lip and peaks over the actual gap.
   const front=-t.d*.5;
   const dx=(after.x-t.x)*.34;
   if(t.row===1||t.row%4===0){
    bead(t,0,.72,front+1.38);bead(t,dx,1.52,front-.06);bead(t,dx*2,1.98,front-1.36);
   }else bead(t,0,.69,front+1.2);
  }else if(t.row%2===0)bead(t,0,.76,.45);
 }
 // Inkstones and their type never move relative to one another. Their
 // slots survive a checkpoint retry, even after the wing has been spent.
 const verse=VERSES[index];
 [0,4,wells.length-3].forEach((first,line)=>{
  for(let i=0;i<3;i++){
   const slot=line*3+i;
   Object.assign(wells[first+i],{slot,glyph:verse[slot]});
  }
 });
 return Object.assign(course,{beads,wells,revision:2});
}

export function inkContact(s,note){
 if(s.mode!=='play'||!s.started)return;
 const near=s.course.rows;
 for(let row=Math.max(s.row-1,0);row<Math.min(s.row+3,near.length);row++){
  for(const id of near[row]){
   const t=s.tiles[id];
   if(!t.active||!t.visible)continue;
   const dx=s.x-t.x,dz=s.z-t.z,feet=s.y-t.y;
   const w=t.well;
   if(w?.glyph&&!(s.glyphs&(1<<w.slot))&&feet>=.96&&feet<=2.62&&
      Math.abs(dx-w.x)<.9&&Math.abs(dz-w.z)<.79){
    s.glyphs|=1<<w.slot;s.events.push('glyph');
    const line=7<<(w.slot-w.slot%3);
    if((s.glyphs&line)===line){s.verses++;s.wings++;note(s,'verse',1.85);}
   }
   if(w&&!s.spent.has(w.id)&&feet>=-.15&&feet<w.h-.05&&Math.abs(dx-w.x)<w.w*.5+.205&&Math.abs(dz-w.z)<w.d*.5+.16){
    s.spent.add(w.id);s.bump=w.id;s.bumpAge=0;s.combo=0;s.draft=0;s.sticky=.49;s.vz*=.56;note(s,'snag',.67);
   }
   for(const p of t.drops){
    if(s.collected.has(p.id)||Math.abs(dz-p.z)>.58||Math.abs(dx-p.x)>.81||
     feet>p.y+.16||feet+1.48<p.y)continue;
    s.collected.add(p.id);s.beads=s.collected.size;
    s.beadPulse=1;s.lastDrop=p.id;s.events.push('bead');
    if(s.beads%6===0){
     s.draft=2.7;
     if(s.notice<=0)note(s,'draft',.82);else s.events.push('draft');
    }
   }
  }
 }
}
