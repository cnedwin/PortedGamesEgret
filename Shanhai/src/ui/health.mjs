// Store a single recent edge in presentation time. Never use wall time:
// menus, hidden pages and slow loads leave the campaign clock stopped.
export function recentDamage(){
  let actor=null,last=0,edge=0,at=0;
  return (target,now,reduced=false)=>{
    const value=target.hp/target.maxHp;
    if(reduced||actor!==target||value>last||now<at){
      actor=target;edge=last=value;at=now;
      return value;
    }
    const tail=last+(edge-last)*Math.max(0,Math.min(1,(at+.40-now)/.24));
    if(value<last){edge=tail;at=now;last=value}
    return tail;
  };
}
