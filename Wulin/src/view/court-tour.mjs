// A scenic look is temporary. It never advances the campaign or overwrites
// the command camera. Pointer gestures take over even in the middle of a cut.
export const looks=[null,17.95,20.65,6.45];
const viewOf=o=>({target:[...o.target],distance:o.distance,yaw:o.yaw,pitch:o.pitch});
const mix=(a,b,k)=>k===1?b:a+(b-a)*k;
export function createCourtTour(orbit,canvas) {
  let saved,frame,flight,focus,version,hallDistance,currentHour=null;
  function leave(){
    if(saved)orbit.set(saved);
    flight=saved=frame=focus=undefined;
    currentHour=null;
  }
  function set(active,shot,sky,still,subject) {
    if(!active){leave();return;}
    currentHour=looks[sky]??null;
    if(!saved){
      saved={...viewOf(orbit),minDistance:orbit.minDistance,minPitch:orbit.minPitch};
      orbit.minDistance=4.3;
      orbit.minPitch=.09;
      frame=0;
    }
    // Fit both roof tips in the narrow axis. Keep a manual move intact on
    // subsequent UI refreshes, even if the browser chrome changes height.
    const aspect=shot===1 && canvas?.clientHeight ? canvas.clientWidth/canvas.clientHeight : 1;
    const distance=Math.max(27, Math.min(62, 4.5+21.4/Math.max(.32,aspect)));
    const resized=shot===1 && version===orbit.gestureVersion && Math.abs(distance-hallDistance)>1;
    if(shot===frame && !resized && (shot!==2 || subject===focus)){
      if(still&&flight)tick(2);
      return;
    }
    hallDistance=distance;
    frame=shot;
    const actor=shot===2&&subject;
    focus=actor||undefined;
    version=orbit.gestureVersion;
    // Offset the viewing line from the central incense burner.
    const end=actor ? {target:[actor.x,1.5,actor.z],yaw:actor.x<0?-.29:.29,pitch:.145,distance:5.55}
      : shot ? {target:[0,3.2,-17.6],yaw:distance>27 ? .045 : .28,pitch:distance>27 ? .375 : .265,distance}
      : {...saved,target:[...saved.target]};
    const start=viewOf(orbit);
    end.yaw=start.yaw+Math.atan2(Math.sin(end.yaw-start.yaw),Math.cos(end.yaw-start.yaw));
    flight={start,end,t:0};
    if(still)tick(2);
  }
  function tick(dt){
    if(orbit.gestureVersion!==version){flight=null;return;}
    if(focus){
      const target=flight?flight.end.target:orbit.target;
      target[0]=focus.x;
      target[2]=focus.z;
    }
    if(!flight)return;
    flight.t=Math.min(1,flight.t+dt/.87);
    const {t,start,end}=flight,k=t*t*(3-2*t);
    for(let i=0;i<3;i++)orbit.target[i]=mix(start.target[i],end.target[i],k);
    orbit.yaw=mix(start.yaw,end.yaw,k);
    orbit.pitch=mix(start.pitch,end.pitch,k);
    orbit.distance=mix(start.distance,end.distance,k);
    if(t===1)flight=null;
  }
  // Cull only intervening bodies inside the tight portrait corridor.
  // Their animation keeps running. A manual gesture releases the camera.
  function obstructs(actor){
    if(!focus||actor===focus||version!==orbit.gestureVersion||orbit.distance>9)return false;
    const dx=actor.x-focus.x,dz=actor.z-focus.z,s=Math.sin(orbit.yaw),c=Math.cos(orbit.yaw);
    const along=dx*s+dz*c;
    return along>0 && along<orbit.distance*Math.cos(orbit.pitch)+.45 && Math.abs(dx*c-dz*s)<.89;
  }
  return { set,tick,leave,obstructs, get hour(){return currentHour;} };
}
