// One native atlas for every toy / charm in the deck, inventory and results.
// The key order belongs to the art, independent of the data table's order.
import { Bitmap } from '@egret/engine';
const keys = ('lobber ripple flail bowler yoyo rocket bubble chomper box popper top hose '+
  'mochi tea pepper key balloon hourglass shoes magnet glasses jelly clover band '+
  'heal bonus candy lamp settings help medal crown').split(' ');
export function stickerFrame(key) {
  const i = keys.indexOf(key);
  if (i < 0) return null;
  return {x:i%8*72+1,y:Math.floor(i/8)*72+1,width:70,height:70};
}
export function addSticker(scope,surface,atlas,{key,x,y,size}) {
  const frame=stickerFrame(key);
  if(!atlas||!frame)return;
  const icon=scope.use(new Bitmap(atlas));
  icon.sourceRect=frame;
  icon.scaleX=icon.scaleY=size/frame.width;
  icon.x=x;icon.y=y;
  return surface.addChild(icon);
}
