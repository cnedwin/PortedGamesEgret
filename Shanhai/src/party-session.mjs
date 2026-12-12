// Server example matching the EGS step/view contract. The caller authenticates
// seats, commits candidates and keeps private state outside the client.
import {createParty,stepParty} from './sim/party.mjs';

function step(state,input,ctx){
  if(typeof ctx?.seq!=='string'||!/^(0|[1-9]\d{0,19})$/.test(ctx.seq))return {error:'INVALID_CONTEXT'};
  const {type,seat,payload}=input??{};
  const system=seat==='system';
  if(!state){
    if(!system||type!=='init')return {error:'NOT_STARTED'};
    try{
      const party=createParty({...ctx.config,seed:ctx.seed});
      return {state:{...party,seq:ctx.seq},events:[{type:'locked'}]};
    }catch{return {error:'INVALID_CONFIG'}}
  }
  if(type==='init')return {error:'ALREADY_STARTED'};
  if(BigInt(ctx.seq)<=BigInt(state.seq))return {error:'INVALID_CONTEXT'};
  const next=structuredClone(state),events=[];
  next.seq=ctx.seq;
  if(type==='presence'&&system){
    const m=next.members.find(m=>m.seat===payload?.seat);
    if(!m||typeof payload.online!=='boolean')return {error:'INVALID_INPUT'};
    m.online=payload.online;
  }else if(type==='tick'&&system){
    if(next.world.mode==='won')return {error:'FINISHED'};
    if(!next.members[0].online)return {error:'IDLE'};
    const effects=payload?.effects??[];
    if(!Array.isArray(effects)||effects.length>64)return {error:'INVALID_INPUT'};
    stepParty(next,payload?.intent,effects);
    for(const e of next.world.events)if(e.type==='chest')events.push({type:'coffer',tick:next.world.tick});
  }else if(type==='claim'&&!system){
    // Delivery acknowledges a receipt. The economic change already committed
    // with the chest, including for eligible players temporarily disconnected.
    const m=next.members.find(m=>m.seat===seat),source=payload?.source;
    if(!m?.online||typeof source!=='string'||!Object.hasOwn(m.receipts,source))return {error:'FORBIDDEN'};
    const receipt=m.receipts[source];
    if(!receipt.delivered){
      receipt.delivered=true;
      events.push({type:'delivered',seat,tick:next.world.tick});
    }
  }else return {error:'FORBIDDEN'};
  return {state:next,events,...(next.world.mode==='won'?{winner:'team'}:{})};
}

function view(state,seat){
  const m=state.members.find(m=>m.seat===seat),s=state.world;
  return {seat,size:state.members.length,chapter:s.chapter??1,tick:s.tick,stage:s.phase,
    phase:s.mode==='won'?'finished':'playing',online:state.members.map(m=>m.online),
    ...(m?structuredClone({profile:m.profile,receipts:m.receipts}):{})};
}

export const partyRules={step,view};
