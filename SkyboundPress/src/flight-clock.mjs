// The menus have their own overlay clock. Suspend the world only while it
// cannot be seen. The pause menu still needs world frames once visible again.
export function watchFlightClock(clock,canvas,scope,interrupt) {
  // A scope's portable signal is not a browser AbortSignal.
  const controller=new AbortController(),{signal}=controller;
  scope.use({dispose:()=>controller.abort()});
  let lost=false,owned=false;
  function sync() {
    if(lost||document.hidden) {
      if(clock.state==='paused')return;
      interrupt();
      clock.pause();
      owned=true;
    } else if(owned) {
      owned=false;
      clock.resume();
    }
  }
  document.addEventListener('visibilitychange',sync,{signal});
  canvas.addEventListener('webglcontextlost',()=>{lost=true;sync();},{signal});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;sync();},{signal});
  sync();
}
