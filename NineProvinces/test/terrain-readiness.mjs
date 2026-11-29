/** A screenshot represents the complete requested terrain, not a momentary gap
 * between bounded stream admissions. The public tile size, viewer reach and
 * tileAt lookup are sufficient to check that footprint without private jobs. */
export function completeTerrainFootprint(stream,{x,z}) {
  const size=stream.tileSize,reach=stream.viewDistance;
  if(stream.pendingCount||!Number.isFinite(size)||size<=0||!Number.isFinite(reach)||reach<=0)return false;
  for(let tz=Math.floor((z-reach)/size);tz<=Math.floor((z+reach)/size);tz++)for(let tx=Math.floor((x-reach)/size);tx<=Math.floor((x+reach)/size);tx++){
    const distance=Math.hypot(Math.max(tx*size-x,0,x-(tx+1)*size),Math.max(tz*size-z,0,z-(tz+1)*size));
    if(distance<=reach&&!stream.tileAt((tx+.5)*size,(tz+.5)*size))return false;
  }
  return true;
}

/** Poll an awaited page evaluation. Playwright's waitForFunction tests the
 * returned Promise object for truth before it settles, so an async predicate
 * returning false is not a reliable admission gate. */
export async function waitForCompleteTerrain(page,{timeoutMs=30000,visibleMarker=false}={}) {
  const deadline=Date.now()+timeoutMs;
  do {
    const settled=await page.evaluate(async visibleMarker=>{
      const {completeTerrainFootprint}=await import('./test/terrain-readiness.mjs');
      const {land:{stream},app:{renderer},rig,mapMarkers}=window.egretGame.app.map;
      const count=stream.tiles.length,frame=renderer.info.frame;
      if(!count||!completeTerrainFootprint(stream,rig.view)||(visibleMarker&&mapMarkers.snapshot().visible===0))return false;
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
      return stream.tiles.length===count&&completeTerrainFootprint(stream,rig.view)&&renderer.info.frame>=frame+2;
    },visibleMarker);
    if(settled===true)return;
    await page.waitForTimeout(100);
  }while(Date.now()<deadline);
  throw Error('The requested terrain footprint did not settle before the screenshot');
}
