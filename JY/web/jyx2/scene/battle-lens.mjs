import { tacticalFocus } from '../../board-viewport.mjs';

const smooth = u => (u = Math.min(1,Math.max(0,u)), u*u*(3-2*u));
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const blend = (a,b,w) => a+(b-a)*w;
const live = role => !role.dead && role.hp !== 0;

// Composition is in board pixels, before CSS fitting. A pose is measured
// from its floor seal to the top of its health gauge, not just its origin.
export function createBattleLens(width,height,scale) {
  const project = (x,y) => [(x-y)*18*scale,(x+y)*9*scale];
  let last, start, turn, tracked, previousState;
  return function compose(state,lens,options,reduced,cursor) {
    const { frame, presentation, roles } = state;
    const cast = presentation.attackMotion;
    const actor = state.turn ?? presentation.focus;
    const animated = options.animate && !reduced;
    const w=lens.width, h=lens.height, portrait=h>w*1.22, compact=w>h*1.84;
    const reset=previousState!==state || !last || frame<last.frame;
    if(reset) { start=frame; tracked=turn=undefined; }
    previousState=state;
    if (actor!==turn) { turn=actor; tracked=state.target; }
    const target=cast?.aim ?? tracked;
    const focus=roles.filter(role=>live(role) || (cast && role.alpha>.08));
    const count=focus.length;
    const preferred=(count<=2 ? (portrait?2.47:1.91) : count<=4 ? 1.52 : count<=7 ? 1.21 : count<=12 ? 1.04 : .94);
    const manual=options.zoom;
    const opening=animated && !state.selection ? 1-smooth((frame-start)/33) : 0;
    const stroke=animated && cast?.aim ? smooth(cast.progress/cast.impactAt)*smooth((1-cast.progress)/.56) : 0;
    const finalBlow=animated && cast && (state.remainingEnemies===0 || !focus.some(r=>live(r)&&!r.side));
    const close=finalBlow ? Math.max(stroke,smooth((cast.progress-cast.impactAt)*4)) : stroke;
    // A lower lens on contact is confined to committed attacks, never input.
    const pitch=1-.19*close;
    const top=portrait ? .162 : w/h>2.8 ? .256 : compact ? .274 : .226;
    const bottom=portrait ? .708 : compact ? .717 : .764;
    const available=h*(bottom-top);
    const midpoint=h*((top+bottom)/2-.5);
    const halfW=w*(portrait ? .409 : .397);
    // A five-person melee can fit in three tiles. Give a tight group the
    // same portrait scale as a duel, subject to the actual visible bounds.
    const size = portrait && count <= 6 ? Math.max(preferred, 2.42) : preferred;
    const goal=size*(1-.19*opening+close*(finalBlow ? .29 : .16));
    const bounds = points => {
      let left=Infinity,right=-Infinity,hi=Infinity,lo=-Infinity;
      for(const r of points){
        const [px,py]=project(r.x,r.y);
        left=Math.min(left,px-18*scale);right=Math.max(right,px+18*scale);
        hi=Math.min(hi,py*pitch-(60+4*close)*scale);lo=Math.max(lo,py*pitch+(r===actor && state.canAct ? 28 : 11)*scale);
      }
      return {x:(left+right)/2,y:(lo+hi)/2,fit:Math.min(2*halfW/(right-left), available/(lo-hi))};
    };
    // In a crowd, favour the acting pair. Do not pull back to a dot just to
    // include a distant idle unit. Players can still zoom out deliberately.
    const all=bounds(focus.length ? focus : [actor]);
    const pair=bounds(target ? [actor,target] : [actor]);
    const preferAll = count<=6 && all.fit>=Math.min(.74,preferred*.53) && manual<=1;
    const frameAll=preferAll ? 1-close : 0;
    const base = count>6 && !cast && !state.canAct
      ? tacticalFocus(state,project,width,height,lens,preferred) : null;
    let x=blend(base?.x ?? pair.x,all.x,frameAll);
    let y=blend(base ? base.y-24*scale : pair.y,all.y,frameAll);
    const limit=blend(pair.fit,all.fit,frameAll);
    const zoom=clamp(Math.min(goal,limit*(1+close*.13))*manual,.5,3.24);
    y-=midpoint/zoom;
    const next={x,y,zoom,pitch,frame,w,h,animated,manual};
    if(!reset && animated && last.animated && last.w===w && last.h===h && manual===last.manual &&
      !state.selection && !state.canAct && state.result===null && frame!==last.frame) {
      const t=1-Math.exp(-Math.max(frame-last.frame,1)*(cast?.aim ? .34 : .22));
      next.x=blend(last.x,x,t);next.y=blend(last.y,y,t);next.zoom=blend(last.zoom,zoom,t);
    }
    if (cursor && state.selection) {
      const [cx,cy]=project(cursor.x,cursor.y);
      const dx=halfW/zoom, dy=available*.43/zoom;
      next.x=clamp(next.x,cx-dx,cx+dx);
      next.y=clamp(next.y,cy-dy-midpoint/zoom,cy+dy-midpoint/zoom);
    }
    last=next;
    return next;
  };
}
