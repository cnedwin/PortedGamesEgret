import { THEME, SERIF } from '../engine/ui.mjs';
import { NAVY, GOLD } from '../art/campus-ui.mjs';
import { line, dot } from './wardrobe-portrait.mjs';
import { tones, studs, signature } from '../art/avatar-finishes.mjs';
import { studArt } from '../art/avatar-cosmetics.mjs';

function swatch(g, tone, id, x, y, scale) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  if (id === 'bare' || id === 'none') {
    dot(g,0,0,12,'#fff9ef');
    g.strokeStyle = '#775766';
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-8,8); g.lineTo(8,-8); g.stroke();
  } else if (tone) {
    const [,blush,spark,liner] = tones[id];
    const fill = g.createLinearGradient(-14,0,13,5);
    fill.addColorStop(0,spark); fill.addColorStop(.48,blush); fill.addColorStop(1,liner);
    g.fillStyle = fill;
    g.beginPath(); g.arc(0,0,13,0,2*Math.PI); g.fill();
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 1.7;
    g.beginPath(); g.arc(0,0,10,Math.PI*.99,Math.PI*1.52); g.stroke();
    dot(g,10,7,4.3,liner);
  } else studArt(g,id,0,-11,1.02);
  g.restore();
}

export function studioDrawer(p,{ L, portrait, who, finish, palette, choose, suggest, back }) {
  const { w, h } = p.panel;
  const [tone, stud, quote] = signature[who];
  const favourite = finish?.tone === tone && finish?.stud === stud;
  const pad = portrait ? 10 : 28;
  const floor = h - (portrait ? 61 : 84), start = portrait ? 127 : 211;
  const row = (floor-start)/2;
  const step = (w - 2*pad)/5;
  const size = portrait ? 16 : 20;
  line(p,L(['鏡前小語','At the mirror']),pad+5,portrait?65:100,w-2*pad,
    { size:portrait?15:20,weight:750,color:palette });
  line(p,L(quote),pad+5,portrait?89:136,w-2*pad-8,
    { size:portrait?17:25,weight:700,color:NAVY,family:SERIF });
  if (!portrait) p.text(L(['眼妝、頰彩與唇色一起變換，耳飾單獨挑選。','Eyes, cheeks and lips share a palette. Choose jewellery separately.']),
    pad+5,176,{size:17,color:THEME.soft});
  for (const [index,group] of ['tone','stud'].entries()) {
    const tint = group === 'tone';
    const y = start + index*row;
    const current = finish?.[group] ?? (tint ? 'bare' : 'none');
    const title = L(tint ? ['妝色','Makeup'] : ['耳飾','Earrings']);
    const list = Object.keys(tint ? tones : studs);
    const chosen = L(tint ? tones[current][0] : studs[current]);
    const top = y + (portrait ? 24 : 38);
    const height = y + row - top - (portrait ? 5 : 13);
    line(p,title+'   ·   '+chosen,pad+5,y-(portrait?4:0),w-2*pad,
      {size,weight:700,color:THEME.ink});
    list.forEach((key,i)=>{
      const active = current === key;
      const label = L(tint ? tones[key][0] : studs[key]);
      const x=pad+i*step+3, width=step-6, mid=x+width/2;
      p.card(x,top,width,height,{r:13,fill:active?NAVY:'#fffaf1',stroke:active?GOLD:'#d8c4b4',shadow:.04,lineW:active?2:1});
      swatch(p.g,tint,key,mid,top+height*.36,portrait?1:1.98);
      if (key===(tint?tone:stud)) p.heart(x+width-10,top+10,5,active?GOLD:THEME.rose);
      line(p,label,mid,top+height*.68-(portrait?4:5),width-6,
        {size:portrait?15:20,align:'center',weight:700,color:active?'#fff7e8':THEME.ink});
      p.hit(x,top,width,height,()=>choose(group,key),{label:title+' · '+label,selected:active});
    });
  }
  const bw=(w-2*pad-14)/2;
  p.button(pad,floor,bw,portrait?52:60,L(favourite?['已套用偏好','Favourite applied']:['套用個人偏好','Use favourite']),suggest,
    {kind:'primary',size,disabled:favourite});
  p.button(pad+bw+14,floor,bw,portrait?52:60,L(['回衣櫥','Back to closet']),back,{kind:'dark',size});
}
