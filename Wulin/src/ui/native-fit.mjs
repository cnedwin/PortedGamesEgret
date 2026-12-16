// Compact labels are Play text, not paragraphs. Size them against the same
// safe rectangles as game.show, preserving the complete native action label.
import {planView} from '@egret/engine/ui/view';
import {wrapPlayWords} from '@egret/engine/play';

function ems(value){
  let width=0;
  for(const ch of value){
    if(/[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/u.test(ch))width+=1;
    else if(/[ .,:;!|ilIj’']/u.test(ch))width+=.31;
    else if(/[MWmw]/u.test(ch))width+=.93;
    else width+=/[A-Z]/u.test(ch)?.74:.59;
  }
  return width;
}

export function fitLabel(value,width,height,size){
  const units=ems(value);
  if(units*size<=width)return {value,size};
  const base=Math.min(size,12);
  const single=Math.floor(width/units);
  if(single>=Math.max(size-2,base))return {value,size:single};
  for(let px=size;px>=base;px--){
    if(units*px<=width)return {value,size:px};
    if(height<px*2.5)continue;
    const lines=wrapPlayWords(value,width/(px*1.09));
    if(lines.length*px*1.25<=height&&lines.every(line=>ems(line)*px<=width))
      return {value:lines.join('\n'),size:px};
  }
  // Long unbroken custom names still retain their full semantic text.
  const limit=width/base;
  let prefix='';
  for(const char of value){
    if(ems(prefix+char)+1>limit)break;
    prefix+=char;
  }
  return {value:prefix+'…',size:base};
}

export function fitNativeLabels(root,live,viewport){
  const box={x:0,y:0,...viewport};
  const plan=planView({root},{safe:box,screen:box,orientation:box.width>box.height?'landscape':'portrait'});
  for(const {part,rect} of plan.parts){
    const button=part.type==='button';
    if((!button&&part.type!=='text')||part.paragraph||rect.width<12)continue;
    const rec=live[part.name],value=rec?.text;
    if(!value||!part.size||value.length*part.size<=rect.width-6)continue;
    const fit=fitLabel(value,rect.width-(button?6:1),rect.height,part.size);
    part.size=fit.size;
    rec.text=fit.value;
  }
}

// A new place or a fresh order needs its own scroll origin. Updates to the
// clock, resources and labels leave the current reading position alone.
export function commandSection({ui,world}){
  if(ui.commandCollapsed)return null;
  if(ui.page==='seat')return [ui.place,ui.seatTab,ui.seatTab==='build'?ui.building:''].join('/');
  if(ui.page==='world')return [ui.mapPlace,ui.journeyOpen,world?.journey?.marks?.length].join('/');
  return null;
}
