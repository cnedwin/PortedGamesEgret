// Original pressure curves for 九州烽烟. Run with Playwright installed in the
// repository. Only the transparent, pre-rendered signature ships on first view.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage();
  const url=await page.evaluate(()=>{
    const out=document.createElement('canvas');
    out.width=896;out.height=238;
    const g=out.getContext('2d');
    let state=572;
    const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    g.scale(2,2);
    const gold=g.createLinearGradient(0,4,18,115);
    [['#ffecb9',0],['#fff2cc',.32],['#ffdb8c',.65],['#daa259',1]].forEach(([c,n])=>gold.addColorStop(n,c));
    function brush(...knots){
      // Catmull-Rom through (x,y,pressure), with small independent brush hairs.
      const path=[];
      for(let i=1;i<knots.length;i++){
        const a=knots[i-2]||knots[0],b=knots[i-1],c=knots[i],d=knots[i+1]||c;
        const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*.65)+5;
        for(let j=0;j<n;j++){
          const t=j/n;
          path.push(a.map((v,k)=>b[k]+.5*t*(c[k]-v+t*(2*v-5*b[k]+4*c[k]-d[k]+t*(-v+3*b[k]-3*c[k]+d[k])))));
        }
      }
      path.push(knots.at(-1));
      const points=path.map(([x,y,w],i)=>{
        const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
        const u=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;
        return [x,y,Math.cos(u)*w,Math.sin(u)*w];
      });
      for(let h=0;h<36;h++){
        const r=h===0?0:rand()*1.16-.58;
        g.globalAlpha=h===0 ? .99:.28+rand()*.68;
        g.beginPath();
        for(let side=-1;side<=1;side+=2){
          const w=h===0 ? .422:rand()*.056;
          for(let i=0;i<points.length;i++){
            const [x,y,a,b]=points[side===1?i:points.length-i-1];
            const p=r+side*w+(rand()-.5)*.058;
            g.lineTo(x+a*p,y+b*p);
          }
        }
        g.closePath();g.fillStyle=gold;g.fill();
      }
      g.globalAlpha=1;
    }
    // 九
    g.translate(4,4);
    brush([42,7,.5],[53,12,13],[49,31,12],[38,64,10],[21,87,6],[1,101,.3]);
    brush([9,47,.1],[19,50,9],[47,43,7],[76,33,10],[81,37,14],[74,51,11],[64,80,12],[70,88,13],[94,85,12],[103,78,9],[106,60,.15]);
    // 州
    g.translate(109,-2);
    brush([16,37,.1],[12,54,9],[5,62,5],[5,56,.1]);
    brush([27,17,.4],[34,23,13],[30,50,10],[20,80,7],[5,99,.2]);
    brush([40,39,.3],[49,51,8],[48,59,3],[42,54,.1]);
    brush([56,14,.1],[63,19,11],[60,35,9],[56,77,7],[58,87,.2]);
    brush([68,31,.4],[78,44,9],[77,51,4],[70,46,.1]);
    brush([85,5,.4],[96,12,14],[91,33,12],[86,79,12],[81,101,5],[79,106,.1]);
    // 烽
    g.translate(103,1);
    brush([8,36,.1],[8,48,8],[11,57,5],[14,50,.1]);
    brush([25,13,.2],[32,18,11],[27,43,10],[21,72,8],[11,90,4],[-2,103,.1]);
    brush([46,28,.2],[47,34,7],[28,49,.1]);
    brush([24,62,.2],[36,72,9],[38,81,2]);
    brush([62,4,.3],[68,9,10],[55,26,6],[44,35,.2]);
    brush([57,20,.2],[66,20,6],[88,13,7],[91,15,9],[71,32,6],[50,47,4],[31,54,.2]);
    brush([51,26,.1],[76,36,7],[98,44,11],[112,44,.2]);
    brush([46,57,.1],[58,57,6],[84,51,5],[91,52,.1]);
    brush([43,68,.1],[52,68,5],[86,62,6],[91,63,.1]);
    brush([31,83,.1],[44,82,8],[95,71,7],[106,73,.1]);
    brush([67,42,.1],[72,46,10],[68,75,9],[64,103,5],[62,110,.2]);
    // 烟
    g.translate(108,2);
    brush([5,35,.1],[4,49,7],[8,55,3],[10,51,.1]);
    brush([21,12,.1],[28,18,11],[22,42,10],[15,74,7],[0,96,.2]);
    brush([41,30,.2],[41,36,7],[24,49,.2]);
    brush([19,58,.3],[30,69,9],[30,78,.1]);
    brush([43,23,.1],[48,28,10],[41,59,9],[36,88,11],[34,96,.4]);
    brush([43,24,.2],[57,22,8],[97,12,9],[106,16,14],[100,36,10],[91,83,12],[84,97,11],[73,84,.2]);
    brush([45,51,.1],[55,51,6],[80,44,6],[90,44,.2]);
    brush([69,25,.5],[74,32,9],[67,51,7],[60,64,5],[46,75,.1]);
    brush([67,51,.1],[77,60,7],[80,70,4],[75,67,.1]);
    brush([34,86,.1],[46,85,8],[77,80,8],[86,81,.2]);
    g.resetTransform();
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<8000;i++){g.globalAlpha=rand()*.5;g.fillRect(rand()*out.width,rand()*out.height,rand()*2,rand()*2);}
    return out.toDataURL('image/webp',.94);
  });
  await writeFile(new URL('../assets/inscription.webp',import.meta.url),Buffer.from(url.split(',')[1],'base64'));
}finally{await browser.close()}
