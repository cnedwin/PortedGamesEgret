import {ellipse,rrect} from './draw.mjs';
export function stopwatch(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r/20,r/20);
  g.fillStyle='#ffc67e';g.fillRect(-5,-27,10,9);g.fillRect(12,-20,7,8);
  g.fillStyle='#222841';g.fill(ellipse(0,0,21,21));
  g.fillStyle='#fff9dc';g.fill(ellipse(0,0,17,17));
  g.strokeStyle='#283350';g.lineWidth=1.6;
  for(let i=0;i<12;i++){
    g.beginPath();g.moveTo(0,-15);g.lineTo(0,-12);g.stroke();g.rotate(Math.PI/6);
  }
  g.strokeStyle='#b63640';g.lineWidth=2.7;g.beginPath();g.moveTo(-4,-4);g.lineTo(0,0);g.lineTo(12,5);g.stroke();
  g.fillStyle='#242440';g.fill(ellipse(0,0,2.4,2.4));g.restore();
}
export function lapPhoto(g,image,x,y,w,h){
  g.save();g.translate(x,y);
  const frame=rrect(0,0,w,h,11);
  g.fillStyle='#ffad7c';g.fill(frame);g.clip(frame);
  if(image){
    const crop=Math.min(image.naturalHeight,image.naturalWidth*h/w);
    g.drawImage(image,0,(image.naturalHeight-crop)*.6,image.naturalWidth,crop,0,0,w,h);
  }
  const tint=g.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#ec876bb0');tint.addColorStop(.57,'#ffa32430');tint.addColorStop(1,'#30182bd9');
  g.fillStyle=tint;g.fillRect(0,0,w,h);
  stopwatch(g,w*.77,h*.53,h*.33);
  g.fillStyle='#fff6d1';g.font='bold 17px monospace';g.textBaseline='alphabetic';g.fillText('01:19',13,h-9);
  g.strokeStyle='#ffe5b9';g.lineWidth=3;g.stroke(frame);g.restore();
}
