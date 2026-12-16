// Wind the hair towards a small knot, then bind it in the school's colours.
// These locks are continuations of the same skin, with no separate hair pass.
import { shade, mix } from './shapes.mjs';

export function coiffure(cloth,head,style,low){
  if(style.shaved)return;
  const {female,school,hair,trim,outer,hairStyle,rank}=style;
  const share=[[head,1]];
  const edge=hairStyle==='loose';
  const half=low?8:13;
  const cap=[];
  // Scalp profile changes from a receding hairline at the temples
  // to a rounded occipital curve and a close nape at the back.
  const crown=[
    [.34,.12,.0],[1,0,0],[1.05,.123,.002],[1.045,.39,.003],
    [.92,.70,-.003],[.63,.91,-.012],[.035,1,-.021]
  ];
  for(const [radius,f,hint] of crown){
    const ring=[];
    for(let i=-half;i<=half;i++) {
      const a=i*Math.PI/half;
      const s=Math.sin(a),c=Math.cos(a);
      const fringe=(female ? .151:.155)+.008*Math.sin(6*Math.abs(a));
      const side=.109+.007*Math.sin(a*3);
      const nape=.029;
      const lowEdge=c>0 ? side+(fringe-side)*c**2 : side+(side-nape)*c;
      const nap=1-.40*Math.max(0,-c)*Math.max(0,1-f*5);
      const w=radius*(female ? .085:.090)*(i%2 ? 1.014 : .99);
      const z=c*(c>0 ? .103:.119)*radius*nap-.009+hint;
      const tone=shade(hair,(.78+.41*f+.14*Math.sin(f*Math.PI))*((i%2)?1.14:.91));
      ring.push([[s*w,1.52+lowEdge+(.239-lowEdge)*f,z],tone,share]);
    }
    cap.push(ring);
  }
  cloth.panel(cap,[1]);
  const pin=rank>=4 || female;
  const loose=female || edge;
  const knot=hairStyle==='crown' ? .273:female ? .254:.246;
  // The two asymmetric side locks sit immediately in front of the ears.
  for(const s of [-1,1]){
    const line=[[loose ? .044+s*.014:.086,.069,.047,.001,.001],
      [.105,.077,.041,.006,.007],[.140,.072,.050,.011,.011],
      [.169,.054,.071,.015,.008],[.186,.017,.077,.009,.007]];
    cloth.tube(line.map(([h,x,z,rx,rz],i)=>[s*x,1.52+h,z,rx,rz,
      a=>shade(hair,.94+.11*i+.26*Math.sin(a*2)),share]),low?5:6,false);
    // A swept ridge accentuates the turn of the hair beside the temple.
    if(!low||pin){
      const ridges=[[.081,.117,.028],[.076,.155,.053],[.054,.186,.071],[.029,.206,.064],[.016,.221,.043]];
      cloth.panel(ridges.map(([x,h,z],i)=>[0,.5,1].map(t=>[
        [s*x+(t-.5)*.022,1.52+h+(s*t-.5)*.005,z+.009*Math.sin(t*Math.PI)],
        shade(hair,t===.5?1.77:.97),share])),[1]);
    }
  }
  // A knotted chignon with a flattened ornament band and a wrapped top.
  const braidTint=pin?trim:shade(outer,1.25);
  const streaks=(a)=>shade(hair,1.14+.31*Math.cos(4*a));
  cloth.tube([
    [0,1.731,-.048,.039,.031,hair,share],
    [0,1.751,-.046,.041,.033,braidTint,share],
    [0,1.759,-.044,.043,.034,braidTint,share],
    [0,1.52+knot+.011,-.044,.045,.042,streaks,share],
    [.005,1.52+knot+.032,-.044,.031,.033,streaks,share],
    [.007,1.52+knot+.038,-.045,.009,.009,hair,share],
  ],low?7:9,false);
  if(pin){
    const jade=school==='emei'?0x76beab:school==='tangmen'?0xc7749a:school==='kunlun'?0x77afc4:0x79a08e;
    const y=1.52+knot+.011;
    const gleam=mix(trim,0xffdb98,.66);
    // A thin pin passing through the knot with a pierced floral finial.
    cloth.panel([[[-.066,y-.017,-.032],[.077,y+.018,-.032]],[[-.066,y-.014,-.032],[.077,y+.025,-.032]]]
      .map(row=>row.map(p=>[p,gleam,share])),[1,-1]);
    if(female) {
      const petals=school==='tangmen'?4:5;
      for(let i=0;i<petals;i++){
        const a=i*Math.PI*2/petals;
        const tip=(r,v,z,c)=>[[.076+r*Math.cos(a)-v*Math.sin(a),y+.021+r*Math.sin(a)+v*Math.cos(a),-.027+z],c,share];
        cloth.panel([[tip(.002,-.002,.003,trim),tip(.002,.002,.003,trim)],
          [tip(.016,-.008,.005,jade),tip(.016,.008,.005,jade)],
          [tip(.024,-.002,0,gleam),tip(.024,.002,0,gleam)]]);
      }
      const tassel=(x,h,z,w,c)=>[-1,1].map(o=>[[x+o*w,y+h,z],c,share]);
      cloth.panel([tassel(.105,-.081,.019,.002,gleam),tassel(.102,-.067,.017,.007,jade),
        tassel(.098,-.049,.003,.002,gleam),tassel(.089,.009,-.023,.002,trim)]);
    }else{
      cloth.tube([[.075,y+.013,-.032,.005,.005,trim,share],
        [.075,y+.022,-.032,.010,.009,gleam,share],
        [.075,y+.03,-.032,.004,.004,jade,share]],5);
    }
  }
  if(hairStyle==='braid'||edge){
    const fall=[
      [-.215,.087,-.149,.004],[-.165,.087,-.151,.016],[-.109,.094,-.163,.026],
      [-.011,.082,-.145,.032],[.053,.043,-.117,.033],
      [.109,.006,-.108,.033],[.148,.005,-.102,.026],[.172,.003,-.09,.007]
    ];
    const size=edge?2:1;
    cloth.tube(fall.map(([y,x,z,r],i)=>[edge?-x*.42:x,y+1.52,z,r*size,r,
      a=>i===1&&!edge?braidTint:shade(hair,1+.09*i+.25*Math.sin(3*a+i)),share]),low?6:9,false);
    // A ribbed back follows the taper without exposing the root of a tube.
    cloth.panel(fall.map(([y,x,z,r],i)=>[-.84,-.48,-.22,.08,.39,.72].map((q,j)=>{
      const fold=(i+j)%2;
      const dx=q*r*size;
      const center=edge?-x*.42:x;
      return [[center+dx,1.52+y+.009*fold,z-r*Math.sqrt(1-q*q)-.003],
        hair,share,shade(hair,fold?1.68:.87)];
    })),[-1]);
  }
}
