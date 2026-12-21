// The line is measured in the local track frame, from 20 m before the apex
// to 32 m past it. Ten lateral offsets per bend keep even long laps bounded.
import { wrapAngle } from './track.mjs';

export const stations=[-20,-12,-6,0,7,12,17,22,27,32];

export function trackCorners(bends) {
  const turns=bends.map((b,i)=>({turn:i+1,side:b.direction,s:b.s,line:[],exit:null,release:null,clean:false}));
  let active=0;
  return {
    turns,
    sample(k,at,input,awarded) {
      for(let i=active;i<turns.length;i++) {
        const t=turns[i],d=k.total-t.s;
        if(d<stations[0])break;
        if(t.speed!==undefined)continue;
        while(t.line.length<stations.length && d>=stations[t.line.length]){
          t.line.push(Math.round(k.lateral/at.halfWidth*100));
        }
        if(d<0)continue;
        if(awarded && d>=7){t.clean=true;awarded=false;}
        if(k.drifting)t.drift=true;
        else if(t.drift && t.release===null)t.release=Math.round(d);
        const straight=!k.drifting && !input.brake && Math.abs(input.steer)<.31 && Math.abs(k.steer)<.31 &&
          Math.abs(wrapAngle(k.heading-Math.atan2(k.slip,k.speed)-at.heading))<.19;
        if(t.exit===null && d>=7 && straight)t.exit=Math.round(d);
        if(d>=32){
          t.speed=Math.max(0,Math.round(k.speed*3.6));
          active=i+1;
        }
      }
    }
  };
}

export function advice(t) {
  if(t.clean)return 'clean';
  if(t.line[3]*t.side<25)return 'wide';
  if(t.drift && (t.release===null || t.release>=32))return 'late';
  return t.exit===null?'unwind':'commit';
}

function complete(t) {
  return t && Array.isArray(t.line) && t.line.length===stations.length && t.line.every(Number.isFinite)
    && Number.isFinite(t.speed) && (Number.isFinite(t.exit)||t.exit===null);
}

// Older ghosts carry poses only. Recover their racing line and speed once,
// on the results screen. Heading is only a proxy for steering on those laps.
function legacyLine(track,record,bend,hz) {
  const trace=trackCorners([{s:bend.s,direction:bend.side}]),at={};
  const {poses,stride}=record;
  let total=0,s=0,hint=-1;
  for(let j=0;j<poses.length;j+=6){
    const x=poses[j]/100,z=poses[j+2]/100;
    track.locate(x,z,hint,at);
    total+=track.delta(s,at.s);s=at.s;hint=at.index;
    const speed=j?Math.hypot(x-poses[j-6]/100,z-poses[j-4]/100)*hz/stride:0;
    trace.sample({total,speed,heading:poses[j+3]/1000,slip:0,steer:0,lateral:at.lateral},at,{steer:0},false);
    if(complete(trace.turns[0]))return {...trace.turns[0],estimated:true};
  }
}

export function reviewTurn(turns,previous,track,hz){
  let review=null, worst=-Infinity;
  for(const turn of turns){
    if(!complete(turn))continue;
    const prior=previous?.turns?.[turn.turn-1];
    const best=complete(prior)&&prior.s===turn.s?prior:null;
    // Prefer losing speed to the ghost, then a missed exit or apex.
    const loss=(best?best.speed-turn.speed:0)+(turn.clean?0:14)+(turn.exit===null?8:0);
    if(loss>worst){
      review={current:turn,best,advice:advice(turn)};
      worst=loss;
    }
  }
  if(review&&previous&&!review.best) review.best=legacyLine(track,previous,review.current,hz)??null;
  return review;
}
