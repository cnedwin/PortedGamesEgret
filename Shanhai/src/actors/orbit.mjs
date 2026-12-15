// All three origins share the existing bounded filament and water batches.
// Events carry contact positions, so presentation never picks a new target.
const verdigris=[.08,1.39,.91],gold=[1.78,1.19,.32],ivory=[1.76,1.95,1.49];
const blue=[.23,.61,1.76],frost=[.59,1.68,1.98],flame=[1.78,.33,.055];
const plum=[1.37,.19,.82],jade=[.21,1.47,1.15];

export function originSignals({rays,wash,lightning,low,reduced}){
  function line(last,next,tint,width,life,delay=0,alpha=.82,glide=0){
    rays.push({last,next,tint,width,life,t:-delay,alpha,glide:reduced?0:glide});
  }
  // The shaft retracts towards the impact. Shorten its head for a
  // point-blank shot so the vanes never extend behind the release hand.
  function arrow(x,z,u,y,v,size,tint){
    const d=Math.hypot(u-x,v-z);
    if(d<.18)return;
    const dx=(u-x)/d,dz=(v-z)/d,reach=Math.min(.44,d*.27);
    const head=[u,y,v],shaft=[x+dx*reach,1.29,z+dz*reach];
    line(shaft,head,tint,.104*size,.152,0,.77,.88);
    if(reduced)return;
    const length=Math.min(.67,d*.38);
    if(!low)line([u-dx*length,y+.01,v-dz*length],head,ivory,.058*size,.105,0,.76,.79);
    for(const sign of [-1,1]){
      const w=.31*sign*size*length;
      line([u-dx*length+dz*w,y+.08,v-dz*length-dx*w],head,gold,.076*size,.119,.009,.79,.69);
    }
  }
  function soul(e,u,y,v){
    const {fromX:x,fromZ:z}=e,n=reduced?2:low?4:7;
    const d=Math.hypot(x-u,z-v),turn=e.combo===2?-1:1;
    if(d<.08)return;
    let last=[u,y,v];
    for(let i=1;i<=n;i++){
      const f=i/n,arc=Math.sin(f*Math.PI),k=arc*turn*Math.min(.27,.65/d);
      const point=[u+(x-u)*f+(z-v)*k,y+f*(1.17-y)+arc*Math.min(.92,d*.36),v+(z-v)*f-(x-u)*k];
      line(last,point,i===n?gold:f<.53?plum:jade,(.126-.052*f)*e.r,.19,reduced?0:(i-1)*.083/n,.86);
      last=point;
    }
  }
  function connect(e,x,y,z){
    if(e.kind==='shot')arrow(e.fromX,e.fromZ,x,y,z,e.r,verdigris);
    else if(e.kind==='arc'){
      const top=e.x===e.fromX&&e.z===e.fromZ?2.7:1.27;
      const a=[e.fromX,top,e.fromZ],b=[x,y,z];
      if(reduced)line(a,b,frost,.11,.14);
      else lightning(a,b,.13*e.r,.154,e.beat===1?frost:blue,false,.79);
    }else if(e.kind==='spirit')soul(e,x,y,z);
  }
  function pulse(e){
    const {x,z,origin,beat=1,r,job}=e;
    const cold=job===5?frost:job===4?flame:blue;
    const tint=origin===1?verdigris:origin===2?cold:beat===2?jade:plum;
    wash(x,z,Math.min(9,r),tint,.39,.23);
    if(origin===2){
      line([x,4.4,z],[x,.14,z],ivory,.19,.173);
      if(!reduced)lightning([x,5,z],[x,.34,z],.19,.21,tint,false,.81);
    }
    if(reduced)return;
    // Small tilted leaves instead of spokes through the caster. Each
    // family sweeps in its own direction and stays clear of the boundary.
    const radius=Math.min(r*.65,3.7),n=low?4:6;
    for(let i=0;i<n;i++){
      const a=6.283*i/n+beat*.57,b=a+(origin===3?.42:origin===1?-.3:.16);
      const inner=radius*(.84+.06*Math.sin(5*a));
      const lift=origin===3?.72:origin===2?.13:.44;
      const root=[x+Math.sin(a)*inner,origin===2?.95:.18,z+Math.cos(a)*inner];
      const tip=[x+Math.sin(b)*radius,lift+.17*(i%2),z+Math.cos(b)*radius];
      rays.push({last:root,next:tip,tint:i%3?tint:gold,width:.29,life:.264,
        t:-i*.006,alpha:.9,glide:.77,leaf:true});
    }
  }
  function emit(e){
    if(!e.origin)return false;
    if(e.type==='orbit'){
      if(e.kind==='pulse')pulse(e);
      return true;
    }
    if(e.type==='skill'&&e.origin===1){
      // The open fan describes the cast. Only confirmed targets receive
      // a solid arrowhead and contact, even when the skill hits nobody.
      const n=reduced?1:low?2:3;
      for(let i=-n;i<=n;i++){
        const a=e.angle+i/n*1.02,dx=Math.sin(a),dz=Math.cos(a);
        const length=e.r*(.73+.13*(1-Math.abs(i)/n));
        const tip=[e.x+dx*length,.85,e.z+dz*length];
        const shaft=[e.x+dx*.58,1.19,e.z+dz*.58];
        line(shaft,tip,verdigris,.092,.16,0,.47,.94);
        if(!reduced)line([e.x+dx*length*.79,.94,e.z+dz*length*.79],tip,gold,.069,.14,.01,.69,.81);
      }
    }
    if(e.type==='ultimate'){
      if(e.origin===1&&e.job===5){
        arrow(e.x,e.z,e.x+Math.sin(e.angle)*e.r,1.1,e.z+Math.cos(e.angle)*e.r,2.6,gold);
      }else wash(e.x,e.z,2.8,gold,.42,.28);
    }
    return e.type==='skill'||e.type==='ultimate';
  }
  return {emit,connect};
}
