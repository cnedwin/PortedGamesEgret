// The HUD and gamepad share the same intent boundary. Simulation never reads a renderer clock.
export function localSession(state,step) {
  const once=['attackPressed','dodge','dodgeX','dodgeZ','skill','ultimate','interact','potion','choice','depth'];
  let remainder=0,buffer={},held=false;
  return {
    state,
    reset(){remainder=0;buffer={};held=false},
    advance(dt,intent,after) {
      for(const k of once) if(intent[k] || intent[k]===0) buffer[k]=intent[k];
      // A short press can begin and end between two 60 Hz simulation ticks.
      // Preserve its direction without extending movement or repeating an edge.
      if(intent.dodge){
        const aimed=intent.dodgeX!=null||intent.dodgeZ!=null;
        buffer.dodgeX=(aimed?intent.dodgeX:intent.x)??0;
        buffer.dodgeZ=(aimed?intent.dodgeZ:intent.z)??0;
      }
      // Carry only a fresh press across a sub-tick frame. Replaying a sampled
      // hold after release can start an unwanted combo at the recovery boundary.
      const pressed=intent.attackPressed??(intent.attack&&!held);
      held=!!intent.attack;
      if(pressed){
        buffer.attack=true;
        buffer.attackPressed=true;
        delete buffer.aimX;delete buffer.aimZ;
        if(intent.aimX!=null||intent.aimZ!=null){
          buffer.aimX=intent.aimX??0;buffer.aimZ=intent.aimZ??0;
        }
      }
      remainder+=Math.max(0,Math.min(dt,.15))*60;
      let count=0;
      while(remainder>=1-1e-8){
        const input={...intent,...buffer};
        if(count)for(const k of once)delete input[k];
        buffer={};
        const before=state.mode;
        step(state,input);
        count++;
        remainder--;
        after?.(state.events||[],input);
        if(state.mode!==before){remainder=0;break}
      }
      return count;
    }
  };
}

// Optional EGS v1 adapter. Pass a joined GameRoom, RoomEvent and a projection consumer.
// No SDK, network or authority is added to the offline game. An EGS action schema for
// Shanhai is still needed before this adapter can back real combat.
export function bindEgs(room,events,receive,connection=()=>{}){
  let epoch=-1n,seq=-1n,disposed=false;
  const matchId=room.snapshot.matchId;
  function deliver(s) {
    if(disposed||s.matchId!==matchId)return;
    const next=BigInt(s.epoch),row=BigInt(s.seq);
    if(next<epoch || (next===epoch && row<=seq))return;
    epoch=next;seq=row;
    receive(s.view,{matchId,seat:s.seat,epoch:s.epoch,seq:s.seq});
  }
  deliver(room.snapshot);
  const unsubscribe=room.on(events.CHANGE,e=>deliver(e.payload));
  const status=room.on(events.STATE_CHANGE,e=>connection(e.payload));
  return {
    send(action,args,commandId){return room.sendCommand(action,args,{commandId})},
    reconnect(){return room.reconnect()},
    // Explicit recovery only for uncertain economic receipts. Never replay dodge or movement.
    retryClaim(id){return room.retryCommand(id)},
    dispose(){if(disposed)return;disposed=true;unsubscribe();status();room.dispose()}
  };
}
