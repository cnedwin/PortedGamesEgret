// Keep the painted controls and the touch axes in the same safe rectangle.
// On a landscape phone the notch alone can be wider than the entire stick.
export const padX=.14,padY=.84;
export const padRadius=tall=>tall?45:61;
export function padPosition(screen,box){
 const {width,height,safe}=screen;
 const sx=box.width/width,sy=box.height/height;
 return {x:box.left+(safe.x+safe.width*padX)*sx,y:box.top+(safe.y+safe.height*padY)*sy,
  radius:padRadius(safe.height>safe.width)*Math.min(sx,sy)};
}
export function readStick(pad,x,y){
 const axis=v=>Math.abs(v)>.15?Math.sign(v)*(Math.min(1,Math.abs(v))-.15)/.85:0;
 return {side:axis((x-pad.x)/pad.radius),forward:axis((pad.y-y)/pad.radius)};
}
