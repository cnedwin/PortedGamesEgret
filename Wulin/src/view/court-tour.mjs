// A scenic look is temporary. It never advances the campaign or overwrites
// the command camera. Pointer gestures take over even in the middle of a cut.
import { LANDMARK_AT } from '../core/seat-layout.mjs';
export const looks=[null,17.95,20.65,6.45];
const viewOf=o=>({target:[...o.target],distance:o.distance,yaw:o.yaw,pitch:o.pitch});
const mix=(a,b,k)=>k===1?b:a+(b-a)*k;
// Each landmark has its own skyline. Look down on the horizontal taiji,
// leave more sky for spires and keep both outlying pagodas in view.
function gardenView(id,aspect){
  const [y,pitch,range]=({
    wudang:[.55,1,15.8], shaolin:[3.2,.48,18.5], chongsheng:[3.2,.48,19.5],
    emei:[2.55,.45,18.2], kunlun:[2.55,.45,18.2], huashan:[2.65,.45,18.2],
    caobang:[2.45,.47,17.6], mingjiao:[2.25,.48,18.2]
  })[id]??[1.86,.48,16.5];
  return {target:[LANDMARK_AT.x,y,LANDMARK_AT.z],yaw:-.36,pitch,distance:Math.max(range,Math.min(49,2+16/aspect))};
}
export function createCourtTour(orbit,canvas,school=()=>null,level=()=>1) {
  let saved,frame,flight,focus,version,lastDistance,currentHour=null;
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
    const aspect=canvas?.clientHeight ? Math.max(.32,canvas.clientWidth/canvas.clientHeight) : 1;
    const garden=shot===3 ? gardenView(school(),aspect) : null;
    const tiers=Math.max(0,level()-1);
    const distance=garden?.distance??(Math.max(27,Math.min(62,4.5+21.4/aspect))+tiers*2.45);
    const resized=(shot===1||garden) && version===orbit.gestureVersion && Math.abs(distance-lastDistance)>1;
    if(shot===frame && !resized && (shot!==2 || subject===focus)){
      if(still&&flight)tick(2);
      return;
    }
    lastDistance=distance;
    const crossGarden=frame===3||shot===3;
    frame=shot;
    const actor=shot===2&&subject;
    focus=actor||undefined;
    version=orbit.gestureVersion;
    // Offset the viewing line from the central incense burner.
    const end=actor?.span ? {target:[actor.x,1.45,actor.z],yaw:actor.yaw,pitch:.19,distance:Math.max(6.6,1.65*actor.span/aspect)}
      : actor ? {target:[actor.x,1.5,actor.z],yaw:actor.x<0?-.29:.29,pitch:.145,distance:5.55}
      : garden ? garden
      : shot ? {target:[0,4.1+.45*tiers,-17.6],yaw:aspect<.95 ? .045 : .11,pitch:aspect<.95 ? .375 : .28,distance}
      : {...saved,target:[...saved.target]};
    const start=viewOf(orbit);
    end.yaw=start.yaw+Math.atan2(Math.sin(end.yaw-start.yaw),Math.cos(end.yaw-start.yaw));
    flight={start,end,t:0,crossGarden};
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
    flight.t=Math.min(1,flight.t+dt/(flight.crossGarden?1.04:.87));
    const {t,start,end}=flight,k=t*t*(3-2*t);
    for(let i=0;i<3;i++)orbit.target[i]=mix(start.target[i],end.target[i],k);
    orbit.yaw=mix(start.yaw,end.yaw,k);
    orbit.pitch=mix(start.pitch,end.pitch,k);
    orbit.distance=mix(start.distance,end.distance,k);
    if(flight.crossGarden && t<1){
      const lift=4*k*(1-k);
      orbit.target[1]+=4.8*lift;
      orbit.pitch+=.22*lift;
      orbit.distance+=7*lift;
    }
    if(t===1)flight=null;
  }
  // Cull only intervening bodies inside the tight portrait corridor.
  // Their animation keeps running. A manual gesture releases the camera.
  function obstructs(actor){
    if(!focus||actor===focus||focus.actors?.includes(actor)||version!==orbit.gestureVersion||!focus.span&&orbit.distance>9)return false;
    const dx=actor.x-focus.x,dz=actor.z-focus.z,s=Math.sin(orbit.yaw),c=Math.cos(orbit.yaw);
    const along=dx*s+dz*c;
    return along>(focus.span?-1:0) && along<orbit.distance*Math.cos(orbit.pitch)+.45 && Math.abs(dx*c-dz*s)<(focus.span?focus.span*.55:.89);
  }
  return { set,tick,leave,obstructs, get hour(){return currentHour;} };
}
