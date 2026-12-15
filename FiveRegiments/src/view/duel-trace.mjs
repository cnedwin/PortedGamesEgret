// Debug-only: input dispatch and pose submission timestamps are not physical display latency.
export function createDuelTrace(now=()=>performance.now()) {
  const ring = new Array(512);
  let index=0, count=0, lastAction=null, lastGuard=false;
  function mark(kind, at, data={}) {
    ring[index]={kind,sim:Math.round(at*1000),ms:+now().toFixed(2),...data};
    index=(index+1)%ring.length;
    count=Math.min(count+1,ring.length);
  }
  return {
    mark,
    sample(game,input,events) {
      const h=game.hero, a=h.act;
      if(input?.meleeDown||input?.meleeUp||input?.meleeCancel||input?.guard !== lastGuard) {
        const phase = h.stun>0?'stun':h.queuedSwing?'queued':a?.awaitingRelease?'preparing':
          a?.struck?'recovery':a?.kind??(h.guard?'guard':'free');
        mark('sample',game.time,{down:input.meleeDown,up:input.meleeUp,cancel:input.meleeCancel,
          direction:input.meleeDirection??input.guardDirection??input.line,guard:input.guard,phase});
        lastGuard=input.guard;
      }
      for(const e of events) if (e.who===h.id||e.by===h.id)
        mark(e.type,game.time,{who:e.who,by:e.by,action:e.actionId,point:e.point,line:e.direction??e.line});
      if(lastAction && !a)mark(h.stun>0?'interrupted':'free',game.time);
      lastAction=a;
    },
    dump(){return Array.from({length:count},(_,i)=>ring[(index-count+i+ring.length)%ring.length])}
  };
}
