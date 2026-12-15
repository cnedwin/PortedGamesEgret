import { Brush, mix, tint, clamp, randomSource } from './mesh.mjs';

// One continuous strip per range. Near the skyline, narrow bands hold the
// golden edge and the crevices. The lower washes span a whole valley.
const drops=[0,.024,.087,.19,.36,.64,1];
export function ridgelines(chapter,{far,haze,mist}) {
  const cliffs=new Brush(), roll=randomSource(23943+chapter);
  for(let layer=0;layer<3;layer++) {
    const depth=151+layer*39, offset=layer*1.892, count=512;
    const wave=(a,n)=>Math.sin(a*n+offset);
    const profile=a=>{
      const peak=.55*wave(a,13.27)+.39*wave(a,24.66)+.19*wave(a,48.3)+.075*wave(a,87.62);
      // The valley opens below the low sun. Stagger the next two passes
      // so the peaks recede diagonally beyond the paper road.
      const valley=Math.exp(-((a+.31)**2)*24);
      const pass=Math.exp(-((a-.023)**2)*83);
      return -4+layer*7+peak*15+wave(a,9)*3-21*valley-(12-layer*3)*pass;
    };
    const ink=mix(far,mist,[0,.16,.34][layer]);
    const line=mix(ink,haze,[0,.018,.142][layer]);
    const base=mix(mist,haze,.045+layer*.13);
    const ridge=Array.from({length:count+1},(_,i)=>{
      const a=(i/count-.5)*3.5;
      const slope=Math.tanh((profile(a+.014)-profile(a-.014))*.31);
      const lit=clamp(.28+slope*.72+.19*wave(a,127));
      const canyon=1.3*wave(a,35)+wave(a,88);
      return {a,top:profile(a)+1.54*roll(),lit,canyon,grain:roll()};
    });
    cliffs.sheet(count,drops.length-1,(u,v,i,j)=>{
      const {a,top,lit,canyon,grain}=ridge[i], fall=drops[j];
      const sun=Math.exp(-((a+.31)**2)*8);
      const x=a+.046*fall*Math.sin(a*13+offset);
      const d=depth+canyon-12*fall;
      const y=top-(top+70)*fall+.84*fall*canyon;
      const fog=clamp((fall-.024)*3.4+.038*canyon+.022*wave(a,74));
      const stroke=.75+.23*grain+.39*lit+.18*roll();
      const bank=mix(tint(line,stroke),base,fog);
      const rim=(j===0?.28:j===1?.064:.009)*lit;
      const distance=(.015+layer*.039)*sun;
      return [[Math.sin(x)*d,y,-Math.cos(x)*d],mix(bank,haze,rim+distance)];
    });
    // Thin ink pines cling to the first ledges. Individual twigs are
    // grouped into broad curved canopies so they survive depth of field.
    if(layer===0) for(let i=3;i<count-3;i++) {
      const {a,top,canyon}=ridge[i];
      if(Math.abs(a)>1.06 || ridge[i-1].top>top || ridge[i+1].top>top || roll()<.53) continue;
      const d=depth+canyon-1, z=-Math.cos(a)*d, x=Math.sin(a)*d;
      const h=1.23+roll()*1.9, c=tint(line,.86);
      cliffs.quad([x-.23,top-1,z],[x+.18,top-1,z],[x+.4,top+h,z],[x+.24,top+h,z],c);
      for(let j=0;j<3;j++) {
        const w=h*(.8-.13*j), y=top+h*(.55+.24*j);
        const q=x+(j%2?-1:1)*w*.44;
        cliffs.quad([q-w,y,z],[q,y-.26,z],[q+w,y,z],[q+.2,y+.65,z],c,line);
      }
    }
  }
  return cliffs.finish();
}
