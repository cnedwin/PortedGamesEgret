import { SERIF } from '../engine/ui.mjs';
import { champagne, pearl, mist } from '../art/journal.mjs';

// A compact, reflowing page over the current scene. Each choice occupies
// one row or half a row. Long copies wrap independently of the action area.
export function letter(game,{title,caption,body,hint,rows,back='back',focus,tag='AFTER HOURS'}) {
  const {ui,stage}=game;
  return new Promise(resolve=>{
    const panel=ui.panel({modal:true,layout:({w,h})=>({w,h,x:0,y:0}),res:1.6,title});
    const end=id=>{panel.close();resolve(id);};
    panel.dismiss=()=>end(back);
    panel.paint(p=>{
      const {w,h}=panel,tall=stage.layout.portrait;
      const small=!tall&&stage.canvasElement.clientHeight<514;
      const bw=tall?w-20:small?880:600;
      const x=tall?10:w-bw-(small?18:44), gap=tall?7:10;
      const rh=tall?52:small?104:61;
      const bh=Math.min(h-20,(rh+gap)*rows.length+(tall?206:small?260:298));
      const y=tall?h-bh-10:(h-bh)/2, pad=tall?17:30, l=x+pad, inner=bw-pad*2;
      p.card(x,y,bw,bh,{r:24,stroke:'#dfb780',fill:'#141c36f5',shadow:.25});
      const type=(t,a,b,z,c,extra={})=>p.text(t,a,b,{size:z,color:c,weight:620,maxW:inner,...extra});
      const first=y+bh-rows.length*(rh+gap)-(tall?9:14);
      type(tag,l,y+(tall?14:20),tall?12:small?21:16,champagne);
      const fit=(text,max,weight,family)=>Math.min(max,Math.floor(max*inner/Math.max(1,p.measure(text,max,weight,family))));
      type(title,l,y+(tall?35:54),fit(title,tall?23:small?34:36,800,SERIF),pearl,{family:SERIF,weight:800});
      const line=y+(tall?72:small?103:112);
      type(caption,l,line,fit(caption,tall?15:small?24:19,620),champagne);
      const top=line+(tall?30:small?38:44);
      const hintH=hint?(tall?31:small?40:47):0;
      let z=tall?17:small?27:24;
      function fits(){
        let width=0,count=1;
        for(const c of body){
          const n=p.measure(c,z,620);
          if(c==='\n'||width+n>inner-6){width=0;count++;}
          if(c!=='\n')width+=n;
        }
        return count*z*1.35<=first-top-hintH;
      }
      while(z>(tall?14:small?21:17)&&!fits())z--;
      type(body,l,top,z,pearl,{lineH:z*1.35});
      if(hint)type(hint,l,first-hintH,fit(hint,tall?14:small?22:18,620),mist);
      rows.forEach((row,i)=>{
        const cell=(inner-(row.length-1)*gap)/row.length;
        row.forEach(([id,label,kind='dark',disabled=false],j)=>{
          const size=Math.min(tall?17:small?28:21,Math.floor((cell-18)/Math.max(1,p.measure(label,20,700))*20));
          p.button(l+j*(cell+gap),first+i*(rh+gap),cell,rh,label,()=>end(id),{size,kind,disabled,accessibleName:label});
        });
      });
    });
    const target=focus??panel.controlBoxes.find(box=>!box.disabled)?.name;
    if(target)panel.view.focus(target);
  });
}
