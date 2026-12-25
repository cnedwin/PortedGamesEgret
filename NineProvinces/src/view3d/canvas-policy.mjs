/** Mobile Apple WebKit can retain a blank composited canvas after backing-size changes. */
export function useFixedWorldResolution({userAgent='',maxTouchPoints=0}={}) {
  if(!userAgent.includes('AppleWebKit/'))return false;
  if(/\b(?:iPhone|iPad|iPod)\b/.test(userAgent))return true;
  return userAgent.includes('Macintosh')&&maxTouchPoints>1;
}

/** Keep map rendering affordable on a processor without reducing the native UI density.
 * An explicit quality choice always retains the usual engine resolution range. */
export function automaticWorldResolution({software=false,automatic=false,fixed=false}={}) {
  if(fixed)return null;
  return software&&automatic?{min:.34,max:.50,step:.08,lowFps:45,highFps:57,downAfter:.65,upAfter:6}:{};
}

/** Software rasterization benefits from finer native instance culling; on GPU
 * paths extra draw calls can cost more than the saved triangles. Keep the
 * original hardware batches by default (including mobile and WebGPU). */
export function useSpatialFlora({softwareRenderer=false,backend,requested}={}) {
  return typeof requested==='boolean'?requested:backend==='webgl2'&&softwareRenderer===true;
}

/** A stopped campaign map is often read while the player compares orders.
 * Let a settled camera recover detail within a pixel budget. Keep the normal
 * Egret controller active so a drag or battle returns to its current scale.
 * No extra render target and no timer outside the World3D clock. */
export function createMapReadingScale(software) {
  let x, z, distance, still=0;
  return (view,dt,scale,density,canvas)=>{
    if (!view || x!==view.x || z!==view.z || distance!==view.d) {
      still=0;
      x=view?.x;
      z=view?.z;
      distance=view?.d;
      return scale;
    }
    still+=Math.min(dt,.1);
    if (still<.8) return scale;
    const pixels=canvas.clientWidth*canvas.clientHeight;
    if (!pixels) return scale;
    const ratio=Math.min(software ? .8 : 1.25, Math.sqrt((software ? 420000 : 1600000)/pixels));
    return Math.max(scale,Math.min(1,ratio/density));
  };
}
